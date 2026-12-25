import { RULE_GUIDANCE } from "./guidance";
import { maskLinePreview, maskSecret } from "./mask";
import type { Finding, RuleId, Severity } from "./types";

const AWS_ACCESS_KEY_REGEX =
  /(?<![A-Za-z0-9_-])((?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16})(?![A-Za-z0-9_-])/g;

const AWS_SECRET_ASSIGN_REGEX =
  /(?:^|[\s,{])["']?(?:AWS_SECRET_ACCESS_KEY|aws_secret_access_key|awsSecretAccessKey)["']?\s*(?::=|=|:)\s*["']([A-Za-z0-9/+=]{40})["']/g;

const GITHUB_TOKEN_REGEX =
  /(?<![A-Za-z0-9_])((?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{22,255})(?![A-Za-z0-9_])/g;

const GOOGLE_API_KEY_REGEX =
  /(?<![A-Za-z0-9_-])(AIza[0-9A-Za-z_-]{35})(?![A-Za-z0-9_-])/g;

const PRIVATE_KEY_REGEX =
  /-----BEGIN (?:(?:RSA|EC|DSA|OPENSSH|PGP|ENCRYPTED) )?PRIVATE KEY-----/g;

const DATABASE_URL_REGEX =
  /\b((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s"'`<>()[\]{}]+)/gi;

const QUOTED_PASSWORD_REGEX =
  /(?:^|[\s,{])["']?([A-Za-z0-9_.-]*(?:password|passwd|pwd|db_pass|admin_pass|root_pass|secret_key|app_secret|jwt_secret)[A-Za-z0-9_.-]*)["']?\s*(?::=|=|:)\s*(["'`])([^\n]{0,256}?)\2/gi;

const UNQUOTED_PASSWORD_REGEX =
  /^(?:export\s+)?([A-Z0-9_]*(?:PASSWORD|PASSWD|PWD|DB_PASS|SECRET_KEY|JWT_SECRET|APP_SECRET)[A-Z0-9_]*)\s*=\s*([^\s#"'`][^\n#]*)$/;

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

function isRepeatedChar(value: string): boolean {
  if (value.length < 4) return false;
  return /^(.)\1+$/.test(value);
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

  // Mask characters like ****, ••••, xxxx, ----, ....
  if (/^[*•xX_.\-?]+$/.test(trimmed)) {
    return true;
  }

  // Bracketed placeholders like <password>, [password], {password}
  if (
    (trimmed.startsWith("<") && trimmed.endsWith(">")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
    (trimmed.startsWith("{{") && trimmed.endsWith("}}")) ||
    (trimmed.startsWith("${") && trimmed.endsWith("}"))
  ) {
    return true;
  }

  // Template / env-var expressions inside strings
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

  // Plain-English UI error/help sentences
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

function createFinding(
  ruleId: RuleId,
  severity: Severity,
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
    filePath,
    line: lineNumber,
    maskedValue,
    linePreview,
    explanation: guidance.explanation,
    fixSteps: guidance.fixSteps,
  };
}

export function scanFileContent(filePath: string, content: string): Finding[] {
  const findings: Finding[] = [];
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const line = lines[i];
    if (!line.trim()) {
      continue;
    }

    const seenOnLine = new Set<string>();
    let lineMatchCounter = 0;

    const addIfUnique = (ruleId: RuleId, severity: Severity, rawSecret: string) => {
      const dedupeKey = `${ruleId}:${rawSecret}`;
      if (seenOnLine.has(dedupeKey)) {
        return;
      }
      seenOnLine.add(dedupeKey);
      findings.push(
        createFinding(
          ruleId,
          severity,
          filePath,
          lineNumber,
          line,
          rawSecret,
          lineMatchCounter++,
        ),
      );
    };

    // 1. AWS Access Keys
    AWS_ACCESS_KEY_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = AWS_ACCESS_KEY_REGEX.exec(line)) !== null) {
      const token = match[1];
      if (!isRepeatedChar(token.slice(4))) {
        addIfUnique("aws-access-key", "critical", token);
      }
    }

    AWS_SECRET_ASSIGN_REGEX.lastIndex = 0;
    while ((match = AWS_SECRET_ASSIGN_REGEX.exec(line)) !== null) {
      const secret = match[1];
      if (!isPlaceholderValue(secret) && !isRepeatedChar(secret)) {
        addIfUnique("aws-access-key", "critical", secret);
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
        addIfUnique("github-token", "critical", token);
      }
    }

    // 3. Google API Keys
    GOOGLE_API_KEY_REGEX.lastIndex = 0;
    while ((match = GOOGLE_API_KEY_REGEX.exec(line)) !== null) {
      const token = match[1];
      if (!isRepeatedChar(token.slice(4))) {
        addIfUnique("google-api-key", "high", token);
      }
    }

    // 4. Private Keys
    PRIVATE_KEY_REGEX.lastIndex = 0;
    while ((match = PRIVATE_KEY_REGEX.exec(line)) !== null) {
      addIfUnique("private-key", "critical", match[0]);
    }

    // 5. Database URLs with Passwords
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
      addIfUnique("database-url", "critical", url);
    }

    // 6. Hardcoded Passwords
    QUOTED_PASSWORD_REGEX.lastIndex = 0;
    let matchedQuotedPassword = false;
    while ((match = QUOTED_PASSWORD_REGEX.exec(line)) !== null) {
      matchedQuotedPassword = true;
      const keyName = match[1];
      const value = match[3];
      if (isNonSecretKeyName(keyName)) {
        continue;
      }
      if (matchedDbUrlOnLine && /^(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\//i.test(value)) {
        continue;
      }
      if (isPlaceholderValue(value)) {
        continue;
      }
      // Avoid flagging regex patterns or env references wrapped in strings if clearly env lookup
      if (/^(?:process\.env\.|import\.meta\.env\.|os\.environ)/.test(value.trim())) {
        continue;
      }
      addIfUnique("hardcoded-password", "high", value);
    }

    if (!matchedQuotedPassword) {
      const unquotedMatch = line.trim().match(UNQUOTED_PASSWORD_REGEX);
      if (unquotedMatch) {
        const keyName = unquotedMatch[1];
        const value = unquotedMatch[2].trim();
        if (
          !isNonSecretKeyName(keyName) &&
          !(matchedDbUrlOnLine && /^(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\//i.test(value)) &&
          !isPlaceholderValue(value) &&
          !/^(?:process\.env\.|import\.meta\.env\.|os\.environ|os\.getenv|\$[A-Z0-9_]+)/.test(value)
        ) {
          addIfUnique("hardcoded-password", "high", value);
        }
      }
    }
  }

  return findings;
}
