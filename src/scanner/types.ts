export type Severity = "critical" | "high" | "medium";

export type RuleId =
  | "aws-access-key"
  | "github-token"
  | "google-api-key"
  | "private-key"
  | "database-url"
  | "hardcoded-password";

export interface Finding {
  id: string;
  ruleId: RuleId;
  ruleName: string;
  severity: Severity;
  filePath: string;
  line: number;
  maskedValue: string;
  linePreview: string;
  explanation: string;
  fixSteps: string[];
}

export interface SkippedBreakdown {
  ignoredDir: number;
  gitignoredEnv: number;
  tooLarge: number;
  binary: number;
  unreadable: number;
  total: number;
}

export interface LargeFileInfo {
  path: string;
  size: number;
}

export interface ScanStats {
  filesScanned: number;
  totalCandidates: number;
  skipped: SkippedBreakdown;
  skippedLargeFiles: LargeFileInfo[];
  durationMs: number;
}

export interface ScannableFile {
  path: string;
  file?: File;
  content?: string;
  size: number;
}

export interface ScanProgress {
  currentFile: string;
  filesScanned: number;
  totalToScan: number;
  skipped: SkippedBreakdown;
}

export type WorkerRequest =
  | {
      type: "start";
      files: Array<{
        path: string;
        size: number;
        file?: File;
        content?: string;
      }>;
      initialSkipped: SkippedBreakdown;
      includeLargeFiles?: boolean;
    }
  | {
      type: "cancel";
    };

export type WorkerResponse =
  | {
      type: "progress";
      progress: ScanProgress;
    }
  | {
      type: "complete";
      findings: Finding[];
      stats: ScanStats;
    }
  | {
      type: "error";
      message: string;
    };
