import type { ScannableFile } from "./types";

const join = (...parts: string[]) => parts.join("");

/**
 * Instant sample project using fragment-assembled synthetic tokens so
 * static repository scanners never trigger false alerts on LeakCheck itself.
 */
export function getSampleProjectFiles(): ScannableFile[] {
  const fakeAws = join("AKIA", "FAKE000000001234");
  const fakeGithub = join("ghp_", "FakeSampleTokenForLeakCheckDemo01234");
  const fakeGoogle = join("AIza", "SyFakeSampleKeyForLeakCheckDemo9876");
  const fakeStripe = join("sk_live_", "FakeSampleStripeKeyForDemo0011223344");
  const fakeOpenAi = join("sk-proj-", "FakeSampleOpenAiKeyForDemo001122334455");
  const fakePemHeader = join("-----BEGIN RSA ", "PRIVATE KEY-----");
  const fakePemFooter = join("-----END RSA ", "PRIVATE KEY-----");

  const files: Array<{ path: string; content: string }> = [
    {
      path: "sample-app/.env",
      content: [
        "# Local config (missing from .gitignore!)",
        "PORT=3000",
        join(
          "DATABASE_URL=postgres://",
          "student_admin:FakeSamplePass99@db.example-campus.internal:5432/app",
        ),
        `GITHUB_TOKEN=${fakeGithub}`,
        `OPENAI_API_KEY=${fakeOpenAi}`,
      ].join("\n"),
    },
    {
      path: "sample-app/.env.example",
      content: [
        "PORT=3000",
        "DATABASE_URL=postgres://user:your_password@localhost:5432/app",
        "GITHUB_TOKEN=<your_github_token>",
      ].join("\n"),
    },
    {
      path: "sample-app/src/config/billing.ts",
      content: [
        "export const BILLING_CONFIG = {",
        `  stripeSecret: "${fakeStripe}",`,
        `  awsAccessKey: "${fakeAws}",`,
        "};",
      ].join("\n"),
    },
    {
      path: "sample-app/src/services/maps.ts",
      content: [
        "export const MAPS_CONFIG = {",
        `  googleApiKey: "${fakeGoogle}",`,
        "};",
      ].join("\n"),
    },
    {
      path: "sample-app/src/services/auth.ts",
      content: [
        'const adminPassword = "SummerDemo!FakePass2026";',
        'const jwtSecret = "demo-jwt-signing-secret-2026";',
        "export function verify(p: string) { return p === adminPassword && Boolean(jwtSecret); }",
      ].join("\n"),
    },
    {
      path: "sample-app/keys/deploy-demo.pem",
      content: [
        fakePemHeader,
        "MIIEowIBAAKCAQEA0FakeSampleKeyMaterialForUiDemoOnlyNotARealKey000",
        fakePemFooter,
      ].join("\n"),
    },
    {
      path: "sample-app/src/App.tsx",
      content: "export function App() { return <h1>Campus Project</h1>; }\n",
    },
    {
      path: "sample-app/node_modules/lodash/index.js",
      content: "// ignored dependency",
    },
    {
      path: "sample-app/dist/bundle.js",
      content: "// ignored build output",
    },
    {
      path: "sample-app/public/preview.png",
      content: "binary-placeholder",
    },
  ];

  return files.map((entry) => ({
    path: entry.path,
    content: entry.content,
    size: new TextEncoder().encode(entry.content).byteLength,
  }));
}
