import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { createEmptySkipped, incrementSkipped, shouldSkipFileMetadata } from "@/scanner/filters";
import {
  isGitignoreFile,
  isPathIgnoredByGitignore,
  isSecretEnvFile,
  parseGitignore,
  type GitignoreRuleSet,
} from "@/scanner/gitignore";
import { scanFileContent } from "@/scanner/rules";
import type { Finding, LargeFileInfo, WorkerRequest, WorkerResponse } from "@/scanner/types";

function readFileInTest(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

function makeTestFile(relativePath: string, content: string): File {
  const name = relativePath.split("/").pop() ?? "file.txt";
  const file = new File([content], name, { type: "text/plain" });
  Object.defineProperty(file, "webkitRelativePath", { value: relativePath });
  return file;
}

function makeFileList(files: File[]) {
  const list: Record<number, File> & {
    length: number;
    item: (i: number) => File | null;
    [Symbol.iterator]: () => Generator<File, void, unknown>;
  } = {
    length: files.length,
    item: (i: number) => files[i] ?? null,
    *[Symbol.iterator]() {
      for (const file of files) {
        yield file;
      }
    },
  };
  files.forEach((file, idx) => {
    list[idx] = file;
  });
  return list;
}

class MockScannerWorker {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;

  postMessage(data: WorkerRequest) {
    if (data.type !== "start") return;

    queueMicrotask(async () => {
      const skipped = { ...createEmptySkipped(), ...data.initialSkipped };
      const skippedLargeFiles: LargeFileInfo[] = [];
      const findings: Finding[] = [];
      let filesScanned = 0;

      const candidates = data.files.filter((item) => {
        const reason = shouldSkipFileMetadata(
          item.path,
          item.size,
          Boolean(data.includeLargeFiles),
        );
        if (reason) {
          incrementSkipped(skipped, reason);
          if (reason === "tooLarge") {
            skippedLargeFiles.push({ path: item.path, size: item.size });
          }
          return false;
        }
        return true;
      });

      const gitignoreRules: GitignoreRuleSet[] = [];
      for (const item of candidates) {
        if (!isGitignoreFile(item.path)) continue;
        const text =
          typeof item.content === "string"
            ? item.content
            : item.file
              ? await readFileInTest(item.file)
              : "";
        gitignoreRules.push(parseGitignore(item.path, text));
      }

      for (const item of candidates) {
        if (
          isSecretEnvFile(item.path) &&
          isPathIgnoredByGitignore(item.path, gitignoreRules)
        ) {
          incrementSkipped(skipped, "gitignoredEnv");
          continue;
        }
        const text =
          typeof item.content === "string"
            ? item.content
            : item.file
              ? await readFileInTest(item.file)
              : null;
        if (text !== null) {
          findings.push(...scanFileContent(item.path, text));
          filesScanned++;
        }
      }

      this.onmessage?.({
        data: {
          type: "complete",
          findings,
          stats: {
            filesScanned,
            totalCandidates: data.files.length + data.initialSkipped.total,
            skipped,
            skippedLargeFiles,
            durationMs: 4,
          },
        },
      } as MessageEvent<WorkerResponse>);
    });
  }

  terminate() {}
}

describe("LeakCheck App UI", () => {
  const originalWorker = globalThis.Worker;

  beforeEach(() => {
    globalThis.Worker = MockScannerWorker as unknown as typeof Worker;
  });

  afterEach(() => {
    globalThis.Worker = originalWorker;
    vi.restoreAllMocks();
  });

  it("renders the tool-first landing screen with logo, privacy line, footer credit, and drop zone", () => {
    render(<App />);

    expect(screen.getByAltText("LeakCheck logo")).toHaveAttribute("src", "/leakcheck-logo.svg");
    expect(
      screen.getByRole("heading", {
        name: /Check your project for passwords and API keys before pushing to GitHub/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/never uploaded, logged, or stored/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Choose folder/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Try with sample project/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Kunj Sampat/i })).toHaveAttribute(
      "href",
      "https://kunj-dev.vercel.app/",
    );
    expect(screen.getByRole("button", { name: /Privacy Policy/i })).toBeInTheDocument();
    expect(screen.getByText(/No scanner catches everything/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Privacy Policy/i }));
    expect(
      screen.getByRole("heading", { name: /Your code never leaves your browser/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/No access to your computer or files/i)).toBeInTheDocument();
  });

  it("scans a selected folder with leaks, masks secrets, expands fix steps, and marks findings fixed", async () => {
    render(<App />);

    const fakeAws = ["AKIA", "FAKE000000001234"].join("");
    const fakeToken = ["ghp_", "FakeSampleTokenForLeakCheckDemo01234"].join("");

    const files = [
      makeTestFile("leaky-app/.env", `GITHUB_TOKEN=${fakeToken}\n`),
      makeTestFile("leaky-app/src/aws.ts", `export const key = "${fakeAws}";\n`),
      makeTestFile("leaky-app/node_modules/pkg/index.js", "// skipped\n"),
      makeTestFile("leaky-app/public/logo.png", "binary"),
    ];

    const input = screen.getByLabelText(/Choose a project folder to scan/i);
    Object.defineProperty(input, "files", { value: makeFileList(files) });
    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/2 potential leaks found/i)).toBeInTheDocument();
    });

    // Verifies skipped reporting (node_modules + binary = 2 skipped)
    expect(screen.getByText(/1 ignored folder\/file, 1 binary/i)).toBeInTheDocument();

    // Verifies GitHub history warning is visible
    expect(
      screen.getByText(/Already pushed to GitHub\? Replace the key/i),
    ).toBeInTheDocument();

    // Verifies raw secrets are NEVER exposed unmasked in the DOM
    expect(document.body.textContent).not.toContain(fakeAws);
    expect(document.body.textContent).not.toContain(fakeToken);

    // Expand first card to see plain-English fix steps
    const howToFixButtons = screen.getAllByRole("button", { name: /How to fix/i });
    fireEvent.click(howToFixButtons[0]);
    expect(screen.getByText(/How to fix this/i)).toBeInTheDocument();

    // Mark first finding as fixed and verify count updates
    const markFixedButtons = screen.getAllByRole("button", { name: /Mark as fixed/i });
    fireEvent.click(markFixedButtons[0]);
    expect(screen.getByText(/1 potential leak found/i)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Marked fixed \(1\)/i })).toBeInTheDocument();

    // Reset back to drop zone
    fireEvent.click(screen.getByRole("button", { name: /Scan another folder/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Choose folder/i })).toBeInTheDocument();
    });
  });

  it("shows clean state when a selected folder has no secrets", async () => {
    render(<App />);

    const input = screen.getByLabelText(/Choose a project folder to scan/i);
    const cleanFile = makeTestFile("my-clean-app/src/index.ts", "export const hello = 'world';\n");
    Object.defineProperty(input, "files", { value: makeFileList([cleanFile]) });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/No common secrets detected/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText(/No scanner catches everything/i).length).toBeGreaterThanOrEqual(1);
  });

  it("skips .env files that are safely ignored by .gitignore", async () => {
    render(<App />);

    const input = screen.getByLabelText(/Choose a project folder to scan/i);
    const gitignoreFile = makeTestFile("safe-app/.gitignore", "node_modules/\n.env\n");
    const envFile = makeTestFile(
      "safe-app/.env",
      ["GITHUB_TOKEN=ghp_", "FakeSampleTokenForLeakCheckDemo01234\n"].join(""),
    );

    Object.defineProperty(input, "files", {
      value: makeFileList([gitignoreFile, envFile]),
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/No common secrets detected/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/1 gitignored \.env/i)).toBeInTheDocument();
  });

  it("lets the user rescan files over 1 MB when any were skipped", async () => {
    render(<App />);

    const padding = "x\n".repeat(550_000);
    const fakeAws = ["AKIA", "FAKE000000001234"].join("");
    const largeDump = makeTestFile(
      "db-project/dump.sql",
      `${padding}const key = "${fakeAws}";\n`,
    );
    const normalFile = makeTestFile("db-project/index.ts", "export const ok = true;\n");

    const input = screen.getByLabelText(/Choose a project folder to scan/i);
    Object.defineProperty(input, "files", {
      value: makeFileList([normalFile, largeDump]),
    });
    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/1 file over 1 MB skipped/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/db-project\/dump\.sql/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Scan files over 1 MB too/i }));

    await waitFor(() => {
      expect(screen.getByText(/1 potential leak found/i)).toBeInTheDocument();
    });
  });
});
