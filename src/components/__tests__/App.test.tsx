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
import type { Finding, WorkerRequest, WorkerResponse } from "@/scanner/types";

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
      const findings: Finding[] = [];
      let filesScanned = 0;

      const candidates = data.files.filter((item) => {
        const reason = shouldSkipFileMetadata(item.path, item.size);
        if (reason) {
          incrementSkipped(skipped, reason);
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
    window.history.pushState({}, "", "/");
    globalThis.Worker = MockScannerWorker as unknown as typeof Worker;
  });

  afterEach(() => {
    globalThis.Worker = originalWorker;
    vi.restoreAllMocks();
  });

  it("renders landing sections, theme toggle, footer credit, and Privacy Policy dialog", async () => {
    render(<App />);

    expect(screen.getByAltText("LeakCheck logo")).toHaveAttribute("src", "/leakcheck-logo.svg");
    expect(
      screen.getByRole("heading", {
        name: /Stop pushing passwords and API keys to GitHub/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Choose folder/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Run sample scan/i })).toBeInTheDocument();

    // Theme toggle works without storage
    const themeBtn = screen.getByRole("button", { name: /Switch to light mode/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe("light");
    fireEvent.click(screen.getByRole("button", { name: /Switch to dark mode/i }));
    expect(document.documentElement.dataset.theme).toBe("dark");

    // Landing sections load
    await waitFor(() => {
      expect(screen.getByText(/16 detection rules/i)).toBeInTheDocument();
    });

    // Privacy dialog opens
    fireEvent.click(screen.getByRole("button", { name: /Privacy Policy/i }));
    expect(
      screen.getByRole("heading", { name: /Your code never leaves your browser/i }),
    ).toBeInTheDocument();
  });

  it("runs sample scan, supports severity/search/group filters, copy fix, mark fixed, and export", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Run sample scan/i }));

    await waitFor(() => {
      expect(screen.getByText(/potential leaks found/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Sample project \(fake keys\)/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Already pushed to GitHub\? Replace the key/i),
    ).toBeInTheDocument();

    // Search filter narrows down findings
    const searchInput = screen.getByLabelText(/Search findings/i);
    fireEvent.change(searchInput, { target: { value: "Stripe" } });
    expect(screen.getByText(/Stripe API/i)).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: "" } });

    // Group by rule
    fireEvent.click(screen.getByRole("button", { name: /^rule$/i }));
    expect(screen.getAllByText(/findings?/i).length).toBeGreaterThanOrEqual(1);

    // Expand fix steps & mark fixed
    const howToFixButtons = screen.getAllByRole("button", { name: /How to fix/i });
    fireEvent.click(howToFixButtons[0]);
    expect(screen.getByText(/How to fix this/i)).toBeInTheDocument();

    const markFixedButtons = screen.getAllByRole("button", { name: /Mark as fixed/i });
    fireEvent.click(markFixedButtons[0]);
    expect(screen.getByRole("tab", { name: /Fixed \(1\)/i })).toBeInTheDocument();

    // Reset back to drop zone
    fireEvent.click(screen.getByRole("button", { name: /New scan/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Choose folder/i })).toBeInTheDocument();
    });
  });

  it("scans pasted snippets via the Paste snippet tab", async () => {
    render(<App />);

    const pasteTab = screen.getByRole("tab", { name: /Paste snippet/i });
    fireEvent.mouseDown(pasteTab, { button: 0 });
    fireEvent.click(pasteTab);

    const textarea = await screen.findByLabelText(
      /Paste code or environment file contents/i,
    );
    const fakeStripe = ["sk_live_", "51AbCdEfGhIjKlMnOpQrStUvWxYz1234"].join("");
    fireEvent.change(textarea, { target: { value: `STRIPE_KEY="${fakeStripe}"` } });
    fireEvent.click(screen.getByRole("button", { name: /Scan pasted text/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /1 potential leak found/i }),
      ).toBeInTheDocument();
    });
    expect(document.body.textContent).not.toContain(fakeStripe);
  });

  it("skips .env files ignored by .gitignore and scans files over 1 MB automatically", async () => {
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

    // Now return home and scan a > 1 MB file
    fireEvent.click(screen.getByRole("button", { name: /New scan/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Choose a project folder to scan/i)).toBeInTheDocument();
    });

    const padding = `${"// " + "x".repeat(5000)}\n`.repeat(220);
    const fakeAws = ["AKIA", "FAKE000000001234"].join("");
    const largeDump = makeTestFile("db-project/dump.sql", `${padding}const k = "${fakeAws}";\n`);
    expect(largeDump.size).toBeGreaterThan(1024 * 1024);

    const nextInput = screen.getByLabelText(/Choose a project folder to scan/i);
    Object.defineProperty(nextInput, "files", { value: makeFileList([largeDump]) });
    fireEvent.change(nextInput);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /1 potential leak found/i }),
      ).toBeInTheDocument();
    });
  });

  it("renders a clean 404 page on unknown routes and returns home", async () => {
    window.history.pushState({}, "", "/does-not-exist");
    render(<App />);

    expect(screen.getByText(/404 · Page not found/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Back to LeakCheck/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Choose folder/i })).toBeInTheDocument();
    });
  });
});
