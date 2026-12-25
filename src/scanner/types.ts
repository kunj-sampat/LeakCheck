export type Severity = "critical" | "high" | "medium";
export type Confidence = "high" | "medium";

export type RuleId =
  | "aws-access-key"
  | "github-token"
  | "google-api-key"
  | "stripe-key"
  | "ai-provider-key"
  | "slack-token"
  | "discord-token"
  | "twilio-key"
  | "email-provider-key"
  | "firebase-config"
  | "supabase-key"
  | "private-key"
  | "database-url"
  | "jwt-secret"
  | "hardcoded-password"
  | "generic-high-entropy";

export interface Finding {
  id: string;
  ruleId: RuleId;
  ruleName: string;
  severity: Severity;
  confidence: Confidence;
  filePath: string;
  line: number;
  maskedValue: string;
  linePreview: string;
  explanation: string;
  fixSteps: string[];
  copyFixCommand: string;
}

export interface SkippedBreakdown {
  ignoredDir: number;
  gitignoredEnv: number;
  binary: number;
  tooLarge: number;
  unreadable: number;
  total: number;
}

export interface ScanStats {
  filesScanned: number;
  totalCandidates: number;
  skipped: SkippedBreakdown;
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
