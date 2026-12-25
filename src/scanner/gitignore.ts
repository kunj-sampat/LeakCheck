import { normalizePath } from "./filters";

export interface GitignoreRuleSet {
  baseDir: string;
  patterns: Array<{
    negated: boolean;
    anchored: boolean;
    regex: RegExp;
  }>;
}

const EXAMPLE_ENV_FILES = new Set([
  ".env.example",
  ".env.sample",
  ".env.template",
  ".env.dist",
]);

export function isSecretEnvFile(filePath: string): boolean {
  const normalized = normalizePath(filePath);
  const baseName = normalized.split("/").pop()?.toLowerCase() ?? "";
  if (EXAMPLE_ENV_FILES.has(baseName)) {
    return false;
  }
  return baseName === ".env" || baseName.startsWith(".env.");
}

export function isGitignoreFile(filePath: string): boolean {
  const normalized = normalizePath(filePath);
  const baseName = normalized.split("/").pop()?.toLowerCase() ?? "";
  return baseName === ".gitignore";
}

function getParentDir(filePath: string): string {
  const normalized = normalizePath(filePath);
  const lastSlash = normalized.lastIndexOf("/");
  return lastSlash === -1 ? "" : normalized.slice(0, lastSlash);
}

function globToRegex(glob: string): RegExp {
  let regexStr = "^";
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === "*") {
      if (glob[i + 1] === "*") {
        regexStr += ".*";
        i++;
      } else {
        regexStr += "[^/]*";
      }
    } else if (ch === "?") {
      regexStr += "[^/]";
    } else if ("\\^$.|+()[]{}".includes(ch)) {
      regexStr += `\\${ch}`;
    } else {
      regexStr += ch;
    }
  }
  regexStr += "$";
  return new RegExp(regexStr);
}

export function parseGitignore(gitignorePath: string, content: string): GitignoreRuleSet {
  const baseDir = getParentDir(gitignorePath);
  const patterns: GitignoreRuleSet["patterns"] = [];

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const negated = line.startsWith("!");
    let pattern = negated ? line.slice(1).trim() : line;
    if (!pattern) continue;

    // Strip trailing slash for directory/file matching simplicity
    if (pattern.endsWith("/")) {
      pattern = pattern.slice(0, -1);
    }

    const anchored = pattern.startsWith("/") || pattern.includes("/");
    if (pattern.startsWith("/")) {
      pattern = pattern.slice(1);
    }

    patterns.push({
      negated,
      anchored,
      regex: globToRegex(pattern),
    });
  }

  return { baseDir, patterns };
}

export function isPathIgnoredByGitignore(
  filePath: string,
  ruleSets: GitignoreRuleSet[],
): boolean {
  const normalized = normalizePath(filePath);
  let ignored = false;

  // Apply rule sets from shallowest parent directory to deepest
  const sortedSets = [...ruleSets].sort(
    (a, b) => a.baseDir.length - b.baseDir.length,
  );

  for (const ruleSet of sortedSets) {
    const prefix = ruleSet.baseDir ? `${ruleSet.baseDir}/` : "";
    if (prefix && !normalized.startsWith(prefix)) {
      continue;
    }

    const relativeToBase = prefix ? normalized.slice(prefix.length) : normalized;
    const baseName = relativeToBase.split("/").pop() ?? relativeToBase;

    for (const rule of ruleSet.patterns) {
      const target = rule.anchored ? relativeToBase : baseName;
      if (rule.regex.test(target)) {
        ignored = !rule.negated;
      }
    }
  }

  return ignored;
}
