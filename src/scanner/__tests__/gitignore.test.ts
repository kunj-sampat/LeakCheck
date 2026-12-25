import { describe, expect, it } from "vitest";
import {
  isPathIgnoredByGitignore,
  isSecretEnvFile,
  parseGitignore,
} from "../gitignore";

describe("gitignore-aware .env handling", () => {
  it("identifies secret .env files while leaving .env.example scannable", () => {
    expect(isSecretEnvFile("app/.env")).toBe(true);
    expect(isSecretEnvFile("app/.env.local")).toBe(true);
    expect(isSecretEnvFile("app/.env.production")).toBe(true);
    expect(isSecretEnvFile("app/.env.example")).toBe(false);
    expect(isSecretEnvFile("app/.env.sample")).toBe(false);
    expect(isSecretEnvFile("app/src/config.ts")).toBe(false);
  });

  it("matches .env patterns from root and nested .gitignore files", () => {
    const rootRules = parseGitignore(
      "my-app/.gitignore",
      ["node_modules/", ".env", ".env*.local", "*.env"].join("\n"),
    );

    expect(isPathIgnoredByGitignore("my-app/.env", [rootRules])).toBe(true);
    expect(isPathIgnoredByGitignore("my-app/server/.env", [rootRules])).toBe(true);
    expect(isPathIgnoredByGitignore("my-app/.env.development.local", [rootRules])).toBe(
      true,
    );
    expect(isPathIgnoredByGitignore("my-app/prod.env", [rootRules])).toBe(true);
  });

  it("does not ignore .env when .gitignore lacks .env entries", () => {
    const rules = parseGitignore("my-app/.gitignore", "node_modules/\ndist/\n");
    expect(isPathIgnoredByGitignore("my-app/.env", [rules])).toBe(false);
  });
});
