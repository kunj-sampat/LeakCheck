import { RULE_GUIDANCE } from "./guidance";
import { maskLinePreview, maskSecret } from "./mask";
import type { Confidence, Finding, RuleId, Severity } from "./types";

const AWS_ACCESS_KEY_REGEX =
  /(?<![A-Za-z0-9_-])((?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16})(?![A-Za-z0-9_-])/g;

const AWS_SECRET_ASSIGN_REGEX =
  /(?:^|[\s,{])["']?(?:AWS_SECRET_ACCESS_KEY|aws_secret_access_key|awsSecretAccessKey)["']?\s*(?::=|=|:)\s*["']([A-Za-z0-9/+=]{40})["']/g;

const GITHUB_TOKEN_REGEX =
  /(?<![A-Za-z0-9_])((?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{22,255})(?![A-Za-z0-9_])/g;

const GOOGLE_API_KEY_REGEX =
  /(?<![A-Za-z0-9_-])(AIza[0-9A-Za-z_-]{35})(?![A-Za-z0-9_-])/g;

const STRIPE_KEY_REGEX =
  /(?<![A-Za-z0-9_])((?:sk|rk)_(?:live|test)_[0-9a-zA-Z]{20,255}|whsec_[0-9a-zA-Z]{24,255})(?![A-Za-z0-9_])/g;

const AI_PROVIDER_KEY_REGEX =
  /(?<![A-Za-z0-9_-])(sk-(?:proj|svcacct)-[A-Za-z0-9_-]{20,255}|sk-[A-Za-z0-9]{20,}T3BlbkFJ[A-Za-z0-9]{20,}|sk-ant-api03-[A-Za-z0-9_-]{20,255}|gsk_[A-Za-z0-9]{40,255})(?![A-Za-z0-9_-])/g;

const SLACK_TOKEN_REGEX =
  /(?<![A-Za-z0-9_-])(xox(?:b|p|a|r|s)-[0-9]{8,}-[0-9A-Za-z-]{8,}|https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]{6,}\/B[A-Z0-9]{6,}\/[A-Za-z0-9]{16,})(?![A-Za-z0-9_-])/g;

const DISCORD_TOKEN_REGEX =
  /(?<![A-Za-z0-9._-])([MN][A-Za-z0-9_-]{23,28}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,38}|https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d{15,22}\/[A-Za-z0-9_-]{30,})(?![A-Za-z0-9._-])/g;

const TWILIO_SID_REGEX = /(?<![A-Za-z0-9])(SK[0-9a-f]{32})(?![A-Za-z0-9])/g;

const TWILIO_AUTH_ASSIGN_REGEX =
  /(?:^|[\s,{])["']?(?:TWILIO_AUTH_TOKEN|twilio_auth_token|twilioAuthToken)["']?\s*(?::=|=|:)\s*["']?([0-9a-f]{32})["']?/g;

const SENDGRID_KEY_REGEX =
  /(?<![A-Za-z0-9._-])(SG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43})(?![A-Za-z0-9._-])/g;

const MAILGUN_KEY_REGEX =
  /(?<![A-Za-z0-9-])(key-[0-9a-f]{32})(?![A-Za-z0-9-])|(?:^|[\s,{])["']?(?:MAILGUN_API_KEY|mailgun_api_key|mailgunApiKey)["']?\s*(?::=|=|:)\s*["']?([A-Za-z0-9_-]{20,128})["']?/g;

const FIREBASE_SERVICE_ACCOUNT_REGEX =
  /["']private_key_id["']\s*:\s*["']([0-9a-f]{40})["']|(?:^|[\s,{])["']?(?:FIREBASE_PRIVATE_KEY|FIREBASE_ADMIN_KEY|FIREBASE_SECRET)["']?\s*(?::=|=|:)\s*["']([^"'\n]{20,256})["']/g;

const SUPABASE_KEY_REGEX =
  /(?<![A-Za-z0-9_])(sb_secret_[A-Za-z0-9_-]{20,})(?![A-Za-z0-9_])|(?:^|[\s,{])["']?(?:SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SERVICE_KEY|supabase_service_role_key|supabaseServiceRoleKey)["']?\s*(?::=|=|:)\s*["']?(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})["']?/g;

const PRIVATE_KEY_REGEX =
  /(-----BEGIN (?:(?:RSA|EC|DSA|OPENSSH|PGP|ENCRYPTED) )?PRIVATE KEY-----|PuTTY-User-Key-File-[23]:\s*\S+)/g;

const DATABASE_URL_REGEX =
  /\b((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s"'`<>()[\]{}]+)/gi;

const JWT_SECRET_ASSIGN_REGEX =
  /(?:^|[\s,{])["']?(?:JWT_SECRET|AUTH_SECRET|NEXTAUTH_SECRET|SESSION_SECRET|TOKEN_SECRET|ACCESS_TOKEN_SECRET|REFRESH_TOKEN_SECRET|jwt_secret|jwtSecret|authSecret|nextauthSecret|sessionSecret)["']?\s*(?::=|=|:)\s*(?:(["'`])([^\n]{1,256}?)\1|([^\s#"'`,;{}[\]]{8,128}))/g;

const QUOTED_PASSWORD_REGEX =
  /(?:^|[\s,{])["']?([A-Za-z0-9_.-]*(?:password|passwd|pwd|db_pass|admin_pass|root_pass)[A-Za-z0-9_.-]*)["']?\s*(?::=|=|:)\s*(["'`])([^\n]{0,256}?)\2/gi;

const UNQUOTED_PASSWORD_REGEX =
  /^(?:export\s+)?([A-Z0-9_]*(?:PASSWORD|PASSWD|PWD|DB_PASS)[A-Z0-9_]*)\s*=\s*([^\s#"'`][^\n#]{0,256})$/;

const GENERIC_SECRET_ASSIGN_REGEX =
  /(?:^|[\s,{])["']?([A-Za-z0-9_.-]*(?:api_?key|secret_?key|client_?secret|access_?token|auth_?token|private_?token|encryption_?key|bearer_?token|webhook_?secret|signing_?key)[A-Za-z0-9_.-]*)["']?\s*(?::=|=|:)\s*(["'`])([^\s"'`\n]{20,200})\2/gi;

const NON_SECRET_KEY_WORDS = new Set([
  "label",
  "placeholder",
  "error",
  "errors",
  "hint",
  "message",
  "msg",
  "title",
  "type",
  "min",
  "max",
  "length",
  "minlength",
  "maxlength",
  "regex",
  "pattern",
  "field",
  "input",
  "required",
  "visible",
  "show",
  "hide",
  "toggle",
  "validation",
  "validate",
  "rule",
  "rules",
  "schema",
  "icon",
  "class",
  "classname",
  "id",
  "name",
  "env",
  "url",
  "path",
  "header",
  "param",
  "autocomplete",
  "helper",
  "description",
  "help",
  "confirm",
  "forgot",
  "reset",
  "strength",
  "policy",
  "prompt",
  "public",
  "publishable",
]);

const PLACEHOLDER_EXACT = new Set([
  "password",
  "passwd",
  "pass",
  "your_password",
  "your-password",
  "yourpassword",
  "my_password",
  "changeme",
  "change_me",
  "change-me",
  "replace_me",
  "replace-me",
  "replaceme",
  "insert_password",
  "enter_password",
  "your_secret",
  "your-secret",
  "secret",
  "secret_key",
  "todo",
  "tbd",
  "example",
  "none",
  "null",
  "undefined",
  "true",
  "false",
  "string",
  "number",
  "boolean",
  "redact",
  "redacted",
  "masked",
]);

const SENTENCE_INDICATORS = [
  "must be",
  "should be",
  "cannot be",
  "can't be",
  "is required",
  "are required",
  "enter your",
  "please enter",
  "invalid ",
  "incorrect ",
  "at least ",
  "characters",
  "too short",
  "does not match",
  "do not match",
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRepeatedChar(value: string): boolean {
  if (value.length < 4) return false;
  return /^(.)\1+$/.test(value);
}

export function calculateShannonEntropy(value: string): number {
  if (!value) return 0;
  const counts = new Map<string, number>();
  for (const ch of value) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

function isPlaceholderValue(raw: string): boolean {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed || trimmed.length < 4) {
    return true;
  }

  if (PLACEHOLDER_EXACT.has(lower)) {
    return true;
  }

  if (/^[*•xX_.\-?]+$/.test(trimmed)) {
    return true;
  }

  if (
    (trimmed.startsWith("<") && trimmed.endsWith(">")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
    (trimmed.startsWith("{{") && trimmed.endsWith("}}")) ||
    (trimmed.startsWith("${") && trimmed.endsWith("}"))
  ) {
    return true;
  }

  if (/\$\{[^}]+\}|\{\{[^}]+\}\}/.test(trimmed)) {
    return true;
  }

  if (
    lower.startsWith("your_") ||
    lower.startsWith("your-") ||
    lower.startsWith("replace_") ||
    lower.startsWith("insert_") ||
    lower.startsWith("enter_") ||
    lower.includes("placeholder")
  ) {
    return true;
  }

  if (trimmed.includes(" ") && SENTENCE_INDICATORS.some((phrase) => lower.includes(phrase))) {
    return true;
  }

  return false;
}

function isNonSecretKeyName(keyName: string): boolean {
  const normalized = keyName
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase();
  const tokens = normalized.split(/[_\-.]+/).filter(Boolean);
  return tokens.some((token) => NON_SECRET_KEY_WORDS.has(token));
}

function isTestOrExampleFile(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  return (
    lower.includes(".test.") ||
    lower.includes(".spec.") ||
    lower.includes("__tests__/") ||
    lower.includes("/fixtures/") ||
    lower.includes("/mocks/") ||
    lower.endsWith(".example") ||
    lower.endsWith(".sample") ||
    lower.endsWith(".template")
  );
}

function isEnvLookupValue(value: string): boolean {
  return /^(?:process\.env\.|import\.meta\.env\.|os\.environ|os\.getenv|\$[A-Z0-9_]+)/.test(
    value.trim(),
  );
}

function createFinding(
  ruleId: RuleId,
  severity: Severity,
  confidence: Confidence,
  filePath: string,
  lineNumber: number,
  rawLine: string,
  rawSecret: string,
  indexOnLine: number,
): Finding {
  const guidance = RULE_GUIDANCE[ruleId];
  const maskedValue = maskSecret(rawSecret, ruleId);
  const linePreview = maskLinePreview(rawLine, rawSecret, maskedValue);

  return {
    id: `${filePath}:${lineNumber}:${ruleId}:${indexOnLine}`,
    ruleId,
    ruleName: guidance.ruleName,
    severity,
    confidence,
    filePath,
    line: lineNumber,
    maskedValue,
    linePreview,
    explanation: guidance.explanation,
    fixSteps: guidance.fixSteps,
    copyFixCommand: guidance.copyFixCommand,
  };
}

export function scanFileContent(
  filePath: string,
  content: string,
  lineOffset = 0,
): Finding[] {
  const findings: Finding[] = [];
  const lines = content.split(/\r?\n/);
  const inTestOrExample = isTestOrExampleFile(filePath);

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = lineOffset + i + 1;
    const line = lines[i];
    if (!line.trim()) {
      continue;
    }

    const seenOnLine = new Set<string>();
    const matchedSecretsOnLine = new Set<string>();
    let lineMatchCounter = 0;

    const addIfUnique = (
      ruleId: RuleId,
      severity: Severity,
      confidence: Confidence,
      rawSecret: string,
    ) => {
      const dedupeKey = `${ruleId}:${rawSecret}`;
      if (seenOnLine.has(dedupeKey)) {
        return;
      }
      seenOnLine.add(dedupeKey);
      matchedSecretsOnLine.add(rawSecret);
      findings.push(
        createFinding(
          ruleId,
          severity,
          confidence,
          filePath,
          lineNumber,
          line,
          rawSecret,
          lineMatchCounter++,
        ),
      );
    };

    let match: RegExpExecArray | null;

    // 1. AWS Access Keys
    AWS_ACCESS_KEY_REGEX.lastIndex = 0;
    while ((match = AWS_ACCESS_KEY_REGEX.exec(line)) !== null) {
      const token = match[1];
      if (!isRepeatedChar(token.slice(4))) {
        addIfUnique("aws-access-key", "critical", "high", token);
      }
    }

    AWS_SECRET_ASSIGN_REGEX.lastIndex = 0;
    while ((match = AWS_SECRET_ASSIGN_REGEX.exec(line)) !== null) {
      const secret = match[1];
      if (!isPlaceholderValue(secret) && !isRepeatedChar(secret)) {
        addIfUnique("aws-access-key", "critical", "high", secret);
      }
    }

    // 2. GitHub Tokens
    GITHUB_TOKEN_REGEX.lastIndex = 0;
    while ((match = GITHUB_TOKEN_REGEX.exec(line)) !== null) {
      const token = match[1];
      const prefixEnd = token.indexOf("_") + 1;
      const suffix = token.startsWith("github_pat_")
        ? token.slice("github_pat_".length)
        : token.slice(prefixEnd);
      if (!isRepeatedChar(suffix)) {
        addIfUnique("github-token", "critical", "high", token);
      }
    }

    // 3. Google API Keys
    GOOGLE_API_KEY_REGEX.lastIndex = 0;
    while ((match = GOOGLE_API_KEY_REGEX.exec(line)) !== null) {
      const token = match[1];
      if (!isRepeatedChar(token.slice(4))) {
        addIfUnique("google-api-key", "high", "high", token);
      }
    }

    // 4. Stripe Keys
    STRIPE_KEY_REGEX.lastIndex = 0;
    while ((match = STRIPE_KEY_REGEX.exec(line)) !== null) {
      const token = match[1];
      const suffix = token.slice(token.lastIndexOf("_") + 1);
      if (isRepeatedChar(suffix) || isPlaceholderValue(suffix)) {
        continue;
      }
      const severity: Severity = token.startsWith("whsec_")
        ? "high"
        : token.includes("_test_")
          ? "medium"
          : "critical";
      addIfUnique("stripe-key", severity, "high", token);
    }

    // 5. AI Provider Keys (OpenAI / Anthropic / Groq)
    AI_PROVIDER_KEY_REGEX.lastIndex = 0;
    while ((match = AI_PROVIDER_KEY_REGEX.exec(line)) !== null) {
      const token = match[1];
      if (!isRepeatedChar(token.slice(-12))) {
        addIfUnique("ai-provider-key", "critical", "high", token);
      }
    }

    // 6. Slack Tokens & Webhooks
    SLACK_TOKEN_REGEX.lastIndex = 0;
    while ((match = SLACK_TOKEN_REGEX.exec(line)) !== null) {
      const token = match[1];
      const severity: Severity = token.startsWith("https://") ? "high" : "critical";
      addIfUnique("slack-token", severity, "high", token);
    }

    // 7. Discord Bot Tokens & Webhooks
    DISCORD_TOKEN_REGEX.lastIndex = 0;
    while ((match = DISCORD_TOKEN_REGEX.exec(line)) !== null) {
      const token = match[1];
      const severity: Severity = token.startsWith("https://") ? "high" : "critical";
      addIfUnique("discord-token", severity, "high", token);
    }

    // 8. Twilio Keys
    if (/twilio/i.test(line)) {
      TWILIO_SID_REGEX.lastIndex = 0;
      while ((match = TWILIO_SID_REGEX.exec(line)) !== null) {
        addIfUnique("twilio-key", "high", "high", match[1]);
      }
    }
    TWILIO_AUTH_ASSIGN_REGEX.lastIndex = 0;
    while ((match = TWILIO_AUTH_ASSIGN_REGEX.exec(line)) !== null) {
      const token = match[1];
      if (!isRepeatedChar(token)) {
        addIfUnique("twilio-key", "critical", "high", token);
      }
    }

    // 9. SendGrid / Mailgun Keys
    SENDGRID_KEY_REGEX.lastIndex = 0;
    while ((match = SENDGRID_KEY_REGEX.exec(line)) !== null) {
      addIfUnique("email-provider-key", "critical", "high", match[1]);
    }
    MAILGUN_KEY_REGEX.lastIndex = 0;
    while ((match = MAILGUN_KEY_REGEX.exec(line)) !== null) {
      const token = match[1] || match[2];
      if (token && !isPlaceholderValue(token) && !isRepeatedChar(token)) {
        addIfUnique("email-provider-key", "high", "high", token);
      }
    }

    // 10. Firebase Service Account Keys
    FIREBASE_SERVICE_ACCOUNT_REGEX.lastIndex = 0;
    while ((match = FIREBASE_SERVICE_ACCOUNT_REGEX.exec(line)) !== null) {
      const token = match[1] || match[2];
      if (token && !isPlaceholderValue(token) && !isEnvLookupValue(token)) {
        addIfUnique("firebase-config", "critical", "high", token);
      }
    }

    // 11. Supabase Service Keys
    SUPABASE_KEY_REGEX.lastIndex = 0;
    while ((match = SUPABASE_KEY_REGEX.exec(line)) !== null) {
      const token = match[1] || match[2];
      if (token && !isPlaceholderValue(token)) {
        addIfUnique("supabase-key", "critical", "high", token);
      }
    }

    // 12. Private & SSH Keys
    PRIVATE_KEY_REGEX.lastIndex = 0;
    while ((match = PRIVATE_KEY_REGEX.exec(line)) !== null) {
      addIfUnique("private-key", "critical", "high", match[1]);
    }

    // 13. Database URLs with Passwords
    DATABASE_URL_REGEX.lastIndex = 0;
    let matchedDbUrlOnLine = false;
    while ((match = DATABASE_URL_REGEX.exec(line)) !== null) {
      const url = match[1];
      const credMatch = url.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/([^:@\s/]*):([^@\s]+)@([^\s/]+.*)$/);
      if (!credMatch) {
        continue;
      }
      const password = credMatch[2];
      const hostPart = credMatch[3];
      if (!password || !hostPart || isPlaceholderValue(password)) {
        continue;
      }
      matchedDbUrlOnLine = true;
      addIfUnique("database-url", "critical", "high", url);
    }

    // 14. JWT / Session Signing Secrets
    JWT_SECRET_ASSIGN_REGEX.lastIndex = 0;
    while ((match = JWT_SECRET_ASSIGN_REGEX.exec(line)) !== null) {
      const value = (match[2] ?? match[3] ?? "").trim();
      if (
        value.length >= 8 &&
        !isPlaceholderValue(value) &&
        !isEnvLookupValue(value) &&
        !matchedSecretsOnLine.has(value)
      ) {
        addIfUnique("jwt-secret", "high", "high", value);
      }
    }

    // 15. Hardcoded Passwords
    QUOTED_PASSWORD_REGEX.lastIndex = 0;
    let matchedQuotedPassword = false;
    while ((match = QUOTED_PASSWORD_REGEX.exec(line)) !== null) {
      matchedQuotedPassword = true;
      const keyName = match[1];
      const value = match[3];
      if (isNonSecretKeyName(keyName)) {
        continue;
      }
      if (
        matchedDbUrlOnLine &&
        /^(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\//i.test(value)
      ) {
        continue;
      }
      if (isPlaceholderValue(value) || isEnvLookupValue(value)) {
        continue;
      }
      addIfUnique("hardcoded-password", "high", "medium", value);
    }

    if (!matchedQuotedPassword) {
      const unquotedMatch = line.trim().match(UNQUOTED_PASSWORD_REGEX);
      if (unquotedMatch) {
        const keyName = unquotedMatch[1];
        const value = unquotedMatch[2].trim();
        if (
          !isNonSecretKeyName(keyName) &&
          !(
            matchedDbUrlOnLine &&
            /^(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\//i.test(value)
          ) &&
          !isPlaceholderValue(value) &&
          !isEnvLookupValue(value)
        ) {
          addIfUnique("hardcoded-password", "high", "medium", value);
        }
      }
    }

    // 16. Generic High-Entropy Secret Assignments
    if (!inTestOrExample) {
      GENERIC_SECRET_ASSIGN_REGEX.lastIndex = 0;
      while ((match = GENERIC_SECRET_ASSIGN_REGEX.exec(line)) !== null) {
        const keyName = match[1];
        const value = match[3];
        if (
          isNonSecretKeyName(keyName) ||
          matchedSecretsOnLine.has(value) ||
          isPlaceholderValue(value) ||
          isEnvLookupValue(value) ||
          UUID_REGEX.test(value) ||
          /^https?:\/\//i.test(value) ||
          value.startsWith("/") ||
          value.startsWith("./") ||
          isRepeatedChar(value)
        ) {
          continue;
        }
        if (calculateShannonEntropy(value) >= 3.5) {
          addIfUnique("generic-high-entropy", "medium", "medium", value);
        }
      }
    }
  }

  return findings;
}
