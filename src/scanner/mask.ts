import type { RuleId } from "./types";

function maskMiddle(value: string, prefixKeep: number, suffixKeep: number): string {
  if (value.length <= prefixKeep + suffixKeep + 2) {
    return "••••••••";
  }
  return `${value.slice(0, prefixKeep)}••••••${value.slice(-suffixKeep)}`;
}

export function maskSecret(rawValue: string, ruleId: RuleId): string {
  switch (ruleId) {
    case "aws-access-key": {
      if (rawValue.startsWith("AKIA") || rawValue.startsWith("ASIA") || rawValue.startsWith("ABIA") || rawValue.startsWith("ACCA")) {
        return maskMiddle(rawValue, 4, 4);
      }
      return maskMiddle(rawValue, 3, 4);
    }
    case "github-token": {
      if (rawValue.startsWith("github_pat_")) {
        return maskMiddle(rawValue, 11, 4);
      }
      return maskMiddle(rawValue, 4, 4);
    }
    case "google-api-key":
      return maskMiddle(rawValue, 6, 4);
    case "private-key":
      return `${rawValue} (redacted)`;
    case "database-url": {
      const match = rawValue.match(/^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)([^:@\s/]*):([^@\s]+)@(.+)$/);
      if (!match) {
        return maskMiddle(rawValue, 10, 4);
      }
      const [, protocol, user, , rest] = match;
      return `${protocol}${user}:••••••@${rest}`;
    }
    case "hardcoded-password": {
      if (rawValue.length <= 4) {
        return "••••••";
      }
      return `${rawValue.slice(0, 1)}••••••`;
    }
  }
}

export function maskLinePreview(line: string, rawMatch: string, maskedValue: string): string {
  const replaced = rawMatch ? line.replace(rawMatch, maskedValue) : line;
  const trimmed = replaced.trim();
  if (trimmed.length <= 130) {
    return trimmed;
  }

  const maskedIndex = trimmed.indexOf(maskedValue);
  if (maskedIndex === -1) {
    return `${trimmed.slice(0, 127)}...`;
  }

  const start = Math.max(0, maskedIndex - 40);
  const end = Math.min(trimmed.length, maskedIndex + maskedValue.length + 50);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < trimmed.length ? "..." : "";
  return `${prefix}${trimmed.slice(start, end)}${suffix}`;
}
