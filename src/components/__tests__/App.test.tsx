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

  terminate() { }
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

  it("renders the tool-first landing screen with logo, privacy line, and drop zone", () => {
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
    expect(screen.getByRole("button", { name: /Try with sample project/i })).toBeInTheDocument();
    expect(screen.getByText(/No scanner catches everything/i)).toBeInTheDocument();
  });

  it("scans the sample project, masks secrets, expands fix steps, and marks findings fixed", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Try with sample project/i }));

    await waitFor(() => {
      expect(screen.getByText(/6 potential leaks found/i)).toBeInTheDocument();
    });

    // Verifies skipped reporting (node_modules, dist, preview.png = 3 skipped)
    expect(screen.getByText(/2 ignored folder\/file, 1 binary/i)).toBeInTheDocument();

    // Verifies GitHub history warning is visible
    expect(
      screen.getByText(/Already pushed to GitHub\? Replace the key/i),
    ).toBeInTheDocument();

    // Verifies raw fake secrets are NEVER exposed unmasked in the DOM
    expect(document.body.textContent).not.toContain(["AKIA", "FAKE000000001234"].join(""));
    expect(document.body.textContent).not.toContain("FakeSamplePass99");
    expect(document.body.textContent).not.toContain("SummerDemo!FakePass2026");

    // Expand first card to see plain-English fix steps
    const howToFixButtons = screen.getAllByRole("button", { name: /How to fix/i });
    fireEvent.click(howToFixButtons[0]);
    expect(screen.getByText(/How to fix this/i)).toBeInTheDocument();

    // Mark first finding as fixed and verify count updates
    const markFixedButtons = screen.getAllByRole("button", { name: /Mark as fixed/i });
    fireEvent.click(markFixedButtons[0]);
    expect(screen.getByText(/5 potential leaks found/i)).toBeInTheDocument();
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
    const cleanFile = new File(["export const hello = 'world';\n"], "index.ts", {
      type: "text/plain",
    });
    Object.defineProperty(cleanFile, "webkitRelativePath", {
      value: "my-clean-app/src/index.ts",
    });
    // Ensure arrayBuffer works in jsdom if needed; our MockScannerWorker checks typeof item.content === "string"
    // so let's verify real worker message flow or empty folder error!
    Object.defineProperty(input, "files", {
      value: {
        0: cleanFile,
        length: 1,
        item: (i: number) => (i === 0 ? cleanFile : null),
        [Symbol.iterator]: function* () {
          yield cleanFile;
        },
      },
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/No common secrets detected/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText(/No scanner catches everything/i).length).toBeGreaterThanOrEqual(1);
  });

  it("skips .env files that are safely ignored by .gitignore", async () => {
    render(<App />);

    const input = screen.getByLabelText(/Choose a project folder to scan/i);
    const gitignoreFile = new File(["node_modules/\n.env\n"], ".gitignore", {
      type: "text/plain",
    });
    Object.defineProperty(gitignoreFile, "webkitRelativePath", {
      value: "safe-app/.gitignore",
    });

    const envFile = new File(
      [["GITHUB_TOKEN=ghp_", "FakeSampleTokenForLeakCheckDemo01234\n"].join("")],
      ".env",
      { type: "text/plain" },
    );
    Object.defineProperty(envFile, "webkitRelativePath", {
      value: "safe-app/.env",
    });

    Object.defineProperty(input, "files", {
      value: {
        0: gitignoreFile,
        1: envFile,
        length: 2,
        item: (i: number) => (i === 0 ? gitignoreFile : i === 1 ? envFile : null),
        [Symbol.iterator]: function* () {
          yield gitignoreFile;
          yield envFile;
        },
      },
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText(/No common secrets detected/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/1 gitignored \.env/i)).toBeInTheDocument();
  });
});
