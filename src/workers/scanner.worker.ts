import {
  MAX_FILE_SIZE_BYTES,
  createEmptySkipped,
  incrementSkipped,
  isBinaryContent,
  shouldSkipFileMetadata,
} from "../scanner/filters";
import {
  isGitignoreFile,
  isPathIgnoredByGitignore,
  isSecretEnvFile,
  parseGitignore,
  type GitignoreRuleSet,
} from "../scanner/gitignore";
import { scanFileContent } from "../scanner/rules";
import type {
  Finding,
  LargeFileInfo,
  WorkerRequest,
  WorkerResponse,
} from "../scanner/types";

interface WorkerScope {
  postMessage: (message: WorkerResponse) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<WorkerRequest>) => void,
  ) => void;
}

const workerScope = self as unknown as WorkerScope;

let cancelled = false;

workerScope.addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  const payload = event.data;
  if (payload.type === "cancel") {
    cancelled = true;
    return;
  }

  if (payload.type === "start") {
    cancelled = false;
    void runScan(payload);
  }
});

async function runScan(payload: Extract<WorkerRequest, { type: "start" }>): Promise<void> {
  const startTime = performance.now();
  const skipped = { ...createEmptySkipped(), ...payload.initialSkipped };
  const skippedLargeFiles: LargeFileInfo[] = [];
  const findings: Finding[] = [];
  const includeLargeFiles = Boolean(payload.includeLargeFiles);

  const toScan: typeof payload.files = [];
  for (const item of payload.files) {
    const reason = shouldSkipFileMetadata(item.path, item.size, includeLargeFiles);
    if (reason) {
      incrementSkipped(skipped, reason);
      if (reason === "tooLarge") {
        skippedLargeFiles.push({ path: item.path, size: item.size });
      }
    } else {
      toScan.push(item);
    }
  }

  let filesScanned = 0;
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const gitignoreRuleSets: GitignoreRuleSet[] = [];

  try {
    // Load .gitignore files first so safely gitignored .env files are skipped
    for (const item of toScan) {
      if (cancelled) return;
      if (!isGitignoreFile(item.path)) continue;

      if (typeof item.content === "string") {
        gitignoreRuleSets.push(parseGitignore(item.path, item.content));
      } else if (item.file) {
        try {
          const text = decoder.decode(await item.file.arrayBuffer());
          gitignoreRuleSets.push(parseGitignore(item.path, text));
        } catch {
          // Ignore unreadable .gitignore
        }
      }
    }

    const activeFiles: typeof payload.files = [];
    for (const item of toScan) {
      if (
        isSecretEnvFile(item.path) &&
        isPathIgnoredByGitignore(item.path, gitignoreRuleSets)
      ) {
        incrementSkipped(skipped, "gitignoredEnv");
      } else {
        activeFiles.push(item);
      }
    }

    const activeTotal = activeFiles.length;

    for (let index = 0; index < activeFiles.length; index++) {
      if (cancelled) {
        return;
      }

      const item = activeFiles[index];
      workerScope.postMessage({
        type: "progress",
        progress: {
          currentFile: item.path,
          filesScanned,
          totalToScan: activeTotal,
          skipped: { ...skipped },
        },
      });

      let text: string | null = null;
      if (typeof item.content === "string") {
        text = item.content;
      } else if (item.file) {
        try {
          if (item.size > MAX_FILE_SIZE_BYTES) {
            const headBuffer = await item.file.slice(0, 8192).arrayBuffer();
            if (isBinaryContent(new Uint8Array(headBuffer))) {
              incrementSkipped(skipped, "binary");
              continue;
            }
          }
          const buffer = await item.file.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          if (isBinaryContent(bytes)) {
            incrementSkipped(skipped, "binary");
          } else {
            text = decoder.decode(bytes);
          }
        } catch {
          incrementSkipped(skipped, "unreadable");
        }
      }

      if (text !== null) {
        const fileFindings = scanFileContent(item.path, text);
        if (fileFindings.length > 0) {
          findings.push(...fileFindings);
        }
        filesScanned++;
      }

      // Emit progress periodically or on the final item so UI stays smooth without overhead
      if (index === activeFiles.length - 1 || index % 5 === 0) {
        workerScope.postMessage({
          type: "progress",
          progress: {
            currentFile: item.path,
            filesScanned,
            totalToScan: activeTotal,
            skipped: { ...skipped },
          },
        });
      }
    }

    if (cancelled) {
      return;
    }

    const severityRank = { critical: 0, high: 1, medium: 2 } as const;
    findings.sort((a, b) => {
      const rankDiff = severityRank[a.severity] - severityRank[b.severity];
      if (rankDiff !== 0) return rankDiff;
      const pathDiff = a.filePath.localeCompare(b.filePath);
      if (pathDiff !== 0) return pathDiff;
      return a.line - b.line;
    });

    workerScope.postMessage({
      type: "complete",
      findings,
      stats: {
        filesScanned,
        totalCandidates: payload.files.length + payload.initialSkipped.total,
        skipped,
        skippedLargeFiles,
        durationMs: Math.max(1, Math.round(performance.now() - startTime)),
      },
    });
  } catch (error) {
    workerScope.postMessage({
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "An unexpected error occurred while scanning files.",
    });
  }
}
