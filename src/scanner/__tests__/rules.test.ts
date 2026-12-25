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
    expect(findings[0].confidence).toBe("high");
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

    expect(scanFileContent("src/safe.ts", content)).toHaveLength(0);
  });
});

describe("scanFileContent — GitHub tokens", () => {
  it("detects classic and fine-grained GitHub tokens", () => {
    const classic = join("ghp_", "a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8");
    const pat = join("github_pat_", "11ABCDEFG0123456789_abcdefghijklmnop");
    const content = [`GITHUB_TOKEN="${classic}"`, `GH_PAT="${pat}"`].join("\n");

    const findings = scanFileContent(".env", content);
    expect(findings).toHaveLength(2);
    expect(findings[0].ruleId).toBe("github-token");
    expect(findings[0].maskedValue).toBe("ghp_••••••q7R8");
    expect(findings[1].maskedValue).toBe("github_pat_••••••mnop");
  });

  it("ignores short placeholders and repeated characters", () => {
    const content = [
      `GITHUB_TOKEN="${join("ghp_", "your_token_here")}"`,
      `GITHUB_TOKEN="${join("ghp_", "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx")}"`,
    ].join("\n");

    expect(scanFileContent(".env.example", content)).toHaveLength(0);
  });
});

describe("scanFileContent — Google API keys", () => {
  it("detects Google API keys starting with AIza", () => {
    const fakeGoogleKey = join("AIza", "SyD-9xK3mP2qR7sT1vW4yZ8aB6cD0eF2gH4");
    const findings = scanFileContent("src/maps.ts", `const apiKey = "${fakeGoogleKey}";`);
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

    expect(scanFileContent("src/maps.ts", content)).toHaveLength(0);
  });
});

describe("scanFileContent — Stripe, AI Providers, Slack, Discord, Twilio, Email", () => {
  it("detects Stripe secret/webhook keys and ignores publishable pk_ keys", () => {
    const live = join("sk_live_", "51AbCdEfGhIjKlMnOpQrStUvWxYz1234");
    const wh = join("whsec_", "1234567890abcdefABCDEF1234567890");
    const pub = join("pk_live_", "51AbCdEfGhIjKlMnOpQrStUvWxYz1234");
    const content = [
      `STRIPE_KEY="${live}"`,
      `STRIPE_WH="${wh}"`,
      `NEXT_PUBLIC_STRIPE_KEY="${pub}"`,
    ].join("\n");

    const findings = scanFileContent("src/billing.ts", content);
    expect(findings).toHaveLength(2);
    expect(findings[0].ruleId).toBe("stripe-key");
    expect(findings[0].severity).toBe("critical");
    expect(findings[1].severity).toBe("high");
  });

  it("detects OpenAI, Anthropic, and Groq API keys", () => {
    const openai = join("sk-proj-", "aBcDeFgHiJkLmNoPqRsTuVwXyZ123456");
    const anthropic = join("sk-ant-api03-", "aBcDeFgHiJkLmNoPqRsTuVwXyZ123456");
    const groq = join("gsk_", "aBcDeFgHiJkLmNoPqRsTuVwXyZ123456789012345678");
    const content = [
      `OPENAI_API_KEY="${openai}"`,
      `ANTHROPIC_API_KEY="${anthropic}"`,
      `GROQ_API_KEY="${groq}"`,
    ].join("\n");

    const findings = scanFileContent(".env", content);
    expect(findings).toHaveLength(3);
    expect(findings.every((f) => f.ruleId === "ai-provider-key")).toBe(true);
    expect(findings[0].maskedValue).not.toContain("aBcDeFgHiJkLmNoPqRsTuVwXyZ");
  });

  it("detects Slack tokens/webhooks and Discord tokens/webhooks", () => {
    const slackTok = join("xoxb-", "123456789012-1234567890123-aBcDeFgHiJkLmNoP");
    const slackHook = join(
      "https://hooks.slack.com/",
      "services/T00000001/B00000002/abcdefghijklmnopqrstuvwx",
    );
    const discordTok = join(
      "MTE0OTAxMjM0NTY3ODkwMTIzNA",
      ".G1aB2c.",
      "abcdefghijklmnopqrstuvwxyz1234567890",
    );
    const discordHook = join(
      "https://discord.com/api/",
      "webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz1234567890",
    );

    const content = [slackTok, slackHook, discordTok, discordHook].join("\n");
    const findings = scanFileContent("src/notify.ts", content);
    expect(findings).toHaveLength(4);
    expect(findings.filter((f) => f.ruleId === "slack-token")).toHaveLength(2);
    expect(findings.filter((f) => f.ruleId === "discord-token")).toHaveLength(2);
  });

  it("detects Twilio keys only with Twilio context and avoids random hex false positives", () => {
    const sid = join("SK", "0123456789abcdef0123456789abcdef");
    const auth = "0123456789abcdef0123456789abcdef";
    const content = [
      `const twilioKey = "${sid}";`,
      `TWILIO_AUTH_TOKEN="${auth}"`,
      `const unrelatedHash = "${sid}";`,
    ].join("\n");

    const findings = scanFileContent("src/sms.ts", content);
    expect(findings).toHaveLength(2);
    expect(findings.every((f) => f.ruleId === "twilio-key")).toBe(true);
  });

  it("detects SendGrid and Mailgun keys", () => {
    const sg = join("SG.", "1234567890123456789012.", "1234567890123456789012345678901234567890123");
    const mg = join("key-", "0123456789abcdef0123456789abcdef");
    const findings = scanFileContent("src/mail.ts", `SG_KEY="${sg}"\nMG_KEY="${mg}"`);
    expect(findings).toHaveLength(2);
    expect(findings.every((f) => f.ruleId === "email-provider-key")).toBe(true);
  });
});

describe("scanFileContent — Firebase, Supabase, Private Keys, DB URLs, JWT, Passwords, Entropy", () => {
  it("detects Firebase service account and Supabase service keys while ignoring anon keys", () => {
    const sbSecret = join("sb_secret_", "aBcDeFgHiJkLmNoPqRsTuVwXyZ12");
    const sbJwt = join("eyJhbGciOiJIUzI1NiJ9.", "eyJyb2xlIjoic2VydmljZV9yb2xlIn0.", "sig1234567890abc");
    const anonJwt = join("eyJhbGciOiJIUzI1NiJ9.", "eyJyb2xlIjoiYW5vbiJ9.", "sig1234567890abc");

    const content = [
      '"private_key_id": "0123456789abcdef0123456789abcdef01234567"',
      `SUPABASE_SECRET="${sbSecret}"`,
      `SUPABASE_SERVICE_ROLE_KEY="${sbJwt}"`,
      `VITE_SUPABASE_ANON_KEY="${anonJwt}"`,
    ].join("\n");

    const findings = scanFileContent("src/backend.ts", content);
    expect(findings).toHaveLength(3);
    expect(findings[0].ruleId).toBe("firebase-config");
    expect(findings[1].ruleId).toBe("supabase-key");
    expect(findings[2].ruleId).toBe("supabase-key");
  });

  it("detects PEM and PuTTY private keys and ignores public keys", () => {
    const content = [
      join("-----BEGIN RSA ", "PRIVATE KEY-----"),
      "PuTTY-User-Key-File-2: ssh-rsa",
      "-----BEGIN PUBLIC KEY-----",
      "-----BEGIN CERTIFICATE-----",
    ].join("\n");

    const findings = scanFileContent("keys/id_rsa", content);
    expect(findings).toHaveLength(2);
    expect(findings.every((f) => f.ruleId === "private-key")).toBe(true);
  });

  it("detects database URLs with passwords and ignores empty/placeholder URLs", () => {
    const pgUrl = join("postgres://", "appuser:SuperSecret99@db.prod.example:5432/app");
    const mongoUrl = join("mongodb+srv://", "admin:Passw0rd123@cluster0.example.invalid/shop");
    const content = [
      `DATABASE_URL="${pgUrl}"`,
      `MONGO_URI="${mongoUrl}"`,
      'LOCAL_DB="postgres://localhost:5432/dev"',
      'EXAMPLE_DB="postgres://user:your_password@localhost:5432/dev"',
      'INTERPOLATED="postgres://user:${DB_PASSWORD}@localhost:5432/dev"',
    ].join("\n");

    const findings = scanFileContent(".env", content);
    expect(findings).toHaveLength(2);
    expect(findings[0].maskedValue).toBe("postgres://appuser:••••••@db.prod.example:5432/app");
  });

  it("detects JWT secrets and hardcoded passwords while filtering UI/TS/env false positives", () => {
    const content = [
      'JWT_SECRET="prod-jwt-signing-key-99281"',
      'const dbPassword = "MyRealDbPassword!42";',
      'const passwordLabel = "Enter your password";',
      'const passwordError = "Password must be at least 8 characters";',
      "interface LoginForm { password: string; }",
      "const jwtSecret = process.env.JWT_SECRET;",
      'const placeholder = { password: "your_password" };',
    ].join("\n");

    const findings = scanFileContent("src/auth.ts", content);
    expect(findings).toHaveLength(2);
    expect(findings[0].ruleId).toBe("jwt-secret");
    expect(findings[1].ruleId).toBe("hardcoded-password");
  });

  it("detects generic high-entropy secrets in source files while filtering UUIDs, URLs, and test files", () => {
    const highEntropy = "k9P2mX7qR4tV8zB3nL6wY1cF5jH0dS";
    const sourceContent = [
      `const clientSecret = "${highEntropy}";`,
      'const uuid = { apiKey: "550e8400-e29b-41d4-a716-446655440000" };',
      'const endpoint = { apiKey: "https://api.example.com/v1/tokens" };',
    ].join("\n");

    const srcFindings = scanFileContent("src/client.ts", sourceContent);
    expect(srcFindings).toHaveLength(1);
    expect(srcFindings[0].ruleId).toBe("generic-high-entropy");
    expect(srcFindings[0].confidence).toBe("medium");

    // Ignored in test files for heuristic generic high-entropy
    expect(scanFileContent("src/__tests__/client.test.ts", sourceContent)).toHaveLength(0);
  });

  it("respects lineOffset when scanning chunked files", () => {
    const fakeAws = join("AKIA", "1234567890ABCDEF");
    const findings = scanFileContent("dump.sql", `const k = "${fakeAws}";`, 100);
    expect(findings).toHaveLength(1);
    expect(findings[0].line).toBe(101);
  });
});

describe("sample project fixture", () => {
  it("detects sample leaks and ignores .env.example placeholders", () => {
    const sampleFiles = getSampleProjectFiles();
    const allFindings = sampleFiles.flatMap((file) =>
      file.content ? scanFileContent(file.path, file.content) : [],
    );

    const ruleIds = new Set(allFindings.map((f) => f.ruleId));
    expect(ruleIds.has("database-url")).toBe(true);
    expect(ruleIds.has("github-token")).toBe(true);
    expect(ruleIds.has("aws-access-key")).toBe(true);
    expect(ruleIds.has("google-api-key")).toBe(true);
    expect(ruleIds.has("stripe-key")).toBe(true);
    expect(ruleIds.has("ai-provider-key")).toBe(true);
    expect(ruleIds.has("hardcoded-password")).toBe(true);
    expect(ruleIds.has("private-key")).toBe(true);
    expect(allFindings.filter((f) => f.filePath.endsWith(".env.example"))).toHaveLength(0);
  });
});
