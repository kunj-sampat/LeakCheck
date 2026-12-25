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
      if (
        rawValue.startsWith("AKIA") ||
        rawValue.startsWith("ASIA") ||
        rawValue.startsWith("ABIA") ||
        rawValue.startsWith("ACCA")
      ) {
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
    case "stripe-key": {
      if (rawValue.startsWith("whsec_")) {
        return maskMiddle(rawValue, 6, 4);
      }
      return maskMiddle(rawValue, 8, 4);
    }
    case "ai-provider-key": {
      if (rawValue.startsWith("sk-ant-")) {
        return maskMiddle(rawValue, 10, 4);
      }
      if (rawValue.startsWith("sk-proj-") || rawValue.startsWith("sk-svcacct-")) {
        return maskMiddle(rawValue, 8, 4);
      }
      return maskMiddle(rawValue, 4, 4);
    }
    case "slack-token": {
      if (rawValue.startsWith("https://")) {
        return "https://hooks.slack.com/services/••••••";
      }
      return maskMiddle(rawValue, 5, 4);
    }
    case "discord-token": {
      if (rawValue.startsWith("https://")) {
        return "https://discord.com/api/webhooks/••••••";
      }
      return maskMiddle(rawValue, 4, 4);
    }
    case "twilio-key":
      return maskMiddle(rawValue, 4, 4);
    case "email-provider-key":
      return maskMiddle(rawValue, 4, 4);
    case "firebase-config":
      return maskMiddle(rawValue, 4, 4);
    case "supabase-key": {
      if (rawValue.startsWith("sb_secret_")) {
        return maskMiddle(rawValue, 10, 4);
      }
      return maskMiddle(rawValue, 6, 4);
    }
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
    case "jwt-secret":
    case "hardcoded-password": {
      if (rawValue.length <= 4) {
        return "••••••";
      }
      return `${rawValue.slice(0, 1)}••••••`;
    }
    case "generic-high-entropy":
      return maskMiddle(rawValue, 3, 3);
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
