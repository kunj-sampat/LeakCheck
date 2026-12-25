import { describe, expect, it } from "vitest";
import { scanFileContent } from "../rules";
import { getSampleProjectFiles } from "../sampleProject";

// Build synthetic test tokens from fragments so static repo scanners
// do not trigger false alerts on LeakCheck's own test suite.
const join = (...parts: string[]) => parts.join("");

describe("scanFileContent — AWS access keys", () => {
  it("detects AKIA and ASIA access key IDs and masks them", () => {
    const key1 = join("AKIA", "1234567890ABCDEF");
    const key2 = join("ASIA", "9876543210ZYXWVU");
    const content = [
      `const accessKey = "${key1}";`,
      `const tempKey = "${key2}";`,
    ].join("\n");

    const findings = scanFileContent("src/aws.ts", content);
    expect(findings).toHaveLength(2);
    expect(findings[0].ruleId).toBe("aws-access-key");
    expect(findings[0].severity).toBe("critical");
    expect(findings[0].line).toBe(1);
    expect(findings[0].maskedValue).toBe("AKIA••••••CDEF");
    expect(findings[0].linePreview).not.toContain(key1);
    expect(findings[1].maskedValue).toBe("ASIA••••••XWVU");
  });

  it("detects AWS_SECRET_ACCESS_KEY assignments", () => {
    const fakeSecret = join("wJalrXUtnFEMI/", "K7MDENG/bPxRfiCYEXAMPLEKEY");
    const content = `AWS_SECRET_ACCESS_KEY="${fakeSecret}"`;
    const findings = scanFileContent(".env", content);
    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe("aws-access-key");
  });

  it("ignores repeated characters and embedded substrings", () => {
    const content = [
      `const placeholder = "${join("AKIA", "AAAAAAAAAAAAAAAA")}";`,
      `const hash = "${join("prefixAKIA", "1234567890ABCDEFsuffix")}";`,
      'const normal = "AKIA_SHORT";',
    ].join("\n");

    const findings = scanFileContent("src/safe.ts", content);
    expect(findings).toHaveLength(0);
  });
});

describe("scanFileContent — GitHub tokens", () => {
  it("detects classic and fine-grained GitHub tokens", () => {
    const classic = join("ghp_", "a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8");
    const pat = join("github_pat_", "11ABCDEFG0123456789_abcdefghijklmnop");
    const content = [
      `GITHUB_TOKEN="${classic}"`,
      `GH_PAT="${pat}"`,
    ].join("\n");

    const findings = scanFileContent(".env", content);
    expect(findings).toHaveLength(2);
    expect(findings[0].ruleId).toBe("github-token");
    expect(findings[0].severity).toBe("critical");
    expect(findings[0].maskedValue).toBe("ghp_••••••q7R8");
    expect(findings[1].maskedValue).toBe("github_pat_••••••mnop");
  });

  it("ignores short placeholders and repeated characters", () => {
    const content = [
      `GITHUB_TOKEN="${join("ghp_", "your_token_here")}"`,
      `GITHUB_TOKEN="${join("ghp_", "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx")}"`,
    ].join("\n");

    const findings = scanFileContent(".env.example", content);
    expect(findings).toHaveLength(0);
  });
});

describe("scanFileContent — Google API keys", () => {
  it("detects Google API keys starting with AIza", () => {
    const fakeGoogleKey = join("AIza", "SyD-9xK3mP2qR7sT1vW4yZ8aB6cD0eF2gH4");
    const content = `const apiKey = "${fakeGoogleKey}";`;
    const findings = scanFileContent("src/maps.ts", content);
    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe("google-api-key");
    expect(findings[0].severity).toBe("high");
    expect(findings[0].maskedValue).toBe("AIzaSy••••••2gH4");
  });

  it("ignores malformed or repeated Google API key strings", () => {
    const content = [
      `const shortKey = "${join("AIza", "SyTooShort")}";`,
      `const repeated = "${join("AIza", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")}";`,
    ].join("\n");

    const findings = scanFileContent("src/maps.ts", content);
    expect(findings).toHaveLength(0);
  });
});

describe("scanFileContent — Private keys", () => {
  it("detects PEM private key headers", () => {
    const content = [
      join("-----BEGIN RSA ", "PRIVATE KEY-----"),
      "MIIEpAIBAAKCAQEA...",
      join("-----BEGIN OPENSSH ", "PRIVATE KEY-----"),
      join("-----BEGIN ", "PRIVATE KEY-----"),
    ].join("\n");

    const findings = scanFileContent("keys/id_rsa", content);
    expect(findings).toHaveLength(3);
    expect(findings.every((f) => f.ruleId === "private-key")).toBe(true);
    expect(findings.every((f) => f.severity === "critical")).toBe(true);
  });

  it("ignores public keys and certificates", () => {
    const content = [
      "-----BEGIN PUBLIC KEY-----",
      "-----BEGIN RSA PUBLIC KEY-----",
      "-----BEGIN CERTIFICATE-----",
    ].join("\n");

    const findings = scanFileContent("certs/public.pem", content);
    expect(findings).toHaveLength(0);
  });
});

describe("scanFileContent — Database URLs with passwords", () => {
  it("detects Postgres, MongoDB, MySQL, and Redis URLs with passwords", () => {
    const pgUrl = join("postgres://", "appuser:SuperSecret99@db.prod.example:5432/app");
    const mongoUrl = join("mongodb+srv://", "admin:Passw0rd123@cluster0.example.invalid/shop");
    const redisUrl = join("redis://", ":redisSecret88@cache.internal:6379");

    const content = [
      `DATABASE_URL="${pgUrl}"`,
      `MONGO_URI="${mongoUrl}"`,
      `REDIS_URL="${redisUrl}"`,
    ].join("\n");

    const findings = scanFileContent(".env", content);
    expect(findings).toHaveLength(3);
    expect(findings.every((f) => f.ruleId === "database-url")).toBe(true);
    expect(findings[0].maskedValue).toBe("postgres://appuser:••••••@db.prod.example:5432/app");
    expect(findings[0].linePreview).not.toContain("SuperSecret99");
    expect(findings[2].maskedValue).toBe("redis://:••••••@cache.internal:6379");
  });

  it("ignores database URLs without passwords or with placeholders", () => {
    const content = [
      'LOCAL_DB="postgres://localhost:5432/dev"',
      'USER_ONLY="postgres://student@localhost:5432/dev"',
      'EMPTY_PASS="postgres://student:@localhost:5432/dev"',
      'EXAMPLE_DB="postgres://user:your_password@localhost:5432/dev"',
      'INTERPOLATED="postgres://user:${DB_PASSWORD}@localhost:5432/dev"',
      'TEMPLATE="mysql://user:<password>@localhost:3306/app"',
      'WEB_URL="https://user:info@example.com"',
    ].join("\n");

    const findings = scanFileContent("src/db.ts", content);
    expect(findings).toHaveLength(0);
  });
});

describe("scanFileContent — Hardcoded passwords", () => {
  it("detects hardcoded passwords in JS, TS, Python, JSON, and .env files", () => {
    const content = [
      'const dbPassword = "MyRealDbPassword!42";',
      "ADMIN_PASSWORD=CampusProdPass2026",
      '  "jwt_secret": "signing-secret-948271"',
      "root_pass = 'letmein-prod-88'",
    ].join("\n");

    const findings = scanFileContent("config/secrets.ts", content);
    expect(findings).toHaveLength(4);
    expect(findings.every((f) => f.ruleId === "hardcoded-password")).toBe(true);
    expect(findings[0].maskedValue).toBe("M••••••");
    expect(findings[0].linePreview).not.toContain("MyRealDbPassword!42");
  });

  it("ignores UI labels, validation messages, TypeScript types, env refs, and placeholders", () => {
    const content = [
      'const passwordLabel = "Enter your password";',
      'const passwordPlaceholder = "••••••••";',
      'const passwordError = "Password must be at least 8 characters";',
      "const passwordMinLength = 8;",
      "interface LoginForm { password: string; }",
      "const password = process.env.ADMIN_PASSWORD;",
      'const envRef = "process.env.DB_PASSWORD";',
      'const placeholder1 = { password: "your_password" };',
      'const placeholder2 = { password: "changeme" };',
      'const placeholder3 = { password: "<password>" };',
      'const empty = { password: "" };',
      'const boolFlag = { password: "true" };',
      'const htmlAttr = { type: "password", autocomplete: "current-password" };',
    ].join("\n");

    const findings = scanFileContent("src/LoginForm.tsx", content);
    expect(findings).toHaveLength(0);
  });

  it("does not double-report a database URL assigned to DB_PASSWORD_URL", () => {
    const dbUrl = join("postgres://", "admin:RealPass123@db.internal:5432/app");
    const content = `DB_PASSWORD_URL="${dbUrl}"`;
    const findings = scanFileContent(".env", content);
    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe("database-url");
  });
});

describe("sample project fixture", () => {
  it("detects every sample leak and ignores .env.example placeholders", () => {
    const sampleFiles = getSampleProjectFiles();
    const allFindings = sampleFiles.flatMap((file) =>
      file.content ? scanFileContent(file.path, file.content) : [],
    );

    const ruleIds = new Set(allFindings.map((f) => f.ruleId));
    expect(ruleIds.has("database-url")).toBe(true);
    expect(ruleIds.has("github-token")).toBe(true);
    expect(ruleIds.has("aws-access-key")).toBe(true);
    expect(ruleIds.has("google-api-key")).toBe(true);
    expect(ruleIds.has("hardcoded-password")).toBe(true);
    expect(ruleIds.has("private-key")).toBe(true);

    const exampleFindings = allFindings.filter((f) => f.filePath.endsWith(".env.example"));
    expect(exampleFindings).toHaveLength(0);
  });
});
