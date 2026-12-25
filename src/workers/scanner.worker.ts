import {
  BINARY_PEEK_THRESHOLD_BYTES,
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
  WorkerRequest,
  WorkerResponse,
} from "../scanner/types";

const CHUNK_SIZE_BYTES = 512 * 1024; // 512 KB streamed slices for large text files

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

async function scanLargeFileInChunks(
  filePath: string,
  file: File,
  findings: Finding[],
): Promise<boolean> {
  // Peek first 8 KB before streaming so non-extension binaries are skipped cleanly
  const headBytes = new Uint8Array(await file.slice(0, 8192).arrayBuffer());
  if (isBinaryContent(headBytes)) {
    return false;
  }

  const streamDecoder = new TextDecoder("utf-8", { fatal: false });
  let remainder = "";
  let lineOffset = 0;

  for (let offset = 0; offset < file.size; offset += CHUNK_SIZE_BYTES) {
    if (cancelled) {
      return true;
    }

    const slice = file.slice(offset, Math.min(offset + CHUNK_SIZE_BYTES, file.size));
    const bytes = new Uint8Array(await slice.arrayBuffer());
    const isLast = offset + CHUNK_SIZE_BYTES >= file.size;
    const chunkText = streamDecoder.decode(bytes, { stream: !isLast });
    const combined = remainder + chunkText;

    if (isLast) {
      if (combined.length > 0) {
        findings.push(...scanFileContent(filePath, combined, lineOffset));
      }
      remainder = "";
    } else {
      const lastNewline = combined.lastIndexOf("\n");
      if (lastNewline === -1) {
        remainder = combined;
      } else {
        const completeBlock = combined.slice(0, lastNewline);
        remainder = combined.slice(lastNewline + 1);
        if (completeBlock.length > 0) {
          findings.push(...scanFileContent(filePath, completeBlock, lineOffset));
          lineOffset += completeBlock.split(/\r?\n/).length;
        }
      }
    }
  }

  return true;
}

async function runScan(payload: Extract<WorkerRequest, { type: "start" }>): Promise<void> {
  const startTime = performance.now();
  const skipped = { ...createEmptySkipped(), ...payload.initialSkipped };
  const findings: Finding[] = [];

  const toScan: typeof payload.files = [];
  for (const item of payload.files) {
    const reason = shouldSkipFileMetadata(item.path, item.size);
    if (reason) {
      incrementSkipped(skipped, reason);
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
      } else if (item.file && item.size <= BINARY_PEEK_THRESHOLD_BYTES) {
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

      if (typeof item.content === "string") {
        const fileFindings = scanFileContent(item.path, item.content);
        if (fileFindings.length > 0) {
          findings.push(...fileFindings);
        }
        filesScanned++;
      } else if (item.file) {
        try {
          if (item.size > BINARY_PEEK_THRESHOLD_BYTES) {
            const wasText = await scanLargeFileInChunks(item.path, item.file, findings);
            if (!wasText) {
              incrementSkipped(skipped, "binary");
            } else {
              filesScanned++;
            }
          } else {
            const buffer = await item.file.arrayBuffer();
            const bytes = new Uint8Array(buffer);
            if (isBinaryContent(bytes)) {
              incrementSkipped(skipped, "binary");
            } else {
              const text = decoder.decode(bytes);
              const fileFindings = scanFileContent(item.path, text);
              if (fileFindings.length > 0) {
                findings.push(...fileFindings);
              }
              filesScanned++;
            }
          }
        } catch {
          incrementSkipped(skipped, "unreadable");
        }
      }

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
