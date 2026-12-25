import type { ScannableFile } from "./types";

const join = (...parts: string[]) => parts.join("");

/**
 * Sample student project with clearly synthetic, non-working fake credentials
 * built from fragments so static repo scanners (like GitHub Secret Scanning)
 * do not trigger false alerts on LeakCheck's own source repository.
 */
export function getSampleProjectFiles(): ScannableFile[] {
  const fakeGithubToken = join("ghp_", "FakeSampleTokenForLeakCheckDemo01234");
  const fakeAwsKey = join("AKIA", "FAKE000000001234");
  const fakeGoogleKey = join("AIza", "SyFakeSampleKeyForLeakCheckDemo9876");
  const fakePemHeader = join("-----BEGIN RSA ", "PRIVATE KEY-----");
  const fakePemFooter = join("-----END RSA ", "PRIVATE KEY-----");

  const files: Array<{ path: string; content: string }> = [
    {
      path: "sample-portfolio/.env",
      content: [
        "# Local development config (accidentally not gitignored!)",
        "PORT=3000",
        join(
          "DATABASE_URL=postgres://",
          "student_admin:FakeSamplePass99@db.example-campus.internal:5432/portfolio",
        ),
        `GITHUB_TOKEN=${fakeGithubToken}`,
      ].join("\n"),
    },
    {
      path: "sample-portfolio/.env.example",
      content: [
        "PORT=3000",
        "DATABASE_URL=postgres://user:your_password@localhost:5432/portfolio",
        "GITHUB_TOKEN=<your_github_token>",
      ].join("\n"),
    },
    {
      path: "sample-portfolio/src/config/aws.ts",
      content: [
        "// Uploads student project thumbnails to S3",
        "export const storageConfig = {",
        '  region: "us-east-1",',
        `  accessKeyId: "${fakeAwsKey}",`,
        '  bucket: "campus-portfolio-media",',
        "};",
      ].join("\n"),
    },
    {
      path: "sample-portfolio/src/services/maps.ts",
      content: [
        "export const MAPS_CONFIG = {",
        `  googleApiKey: "${fakeGoogleKey}",`,
        "  zoom: 14,",
        "};",
      ].join("\n"),
    },
    {
      path: "sample-portfolio/src/services/auth.ts",
      content: [
        'const adminPassword = "SummerDemo!FakePass2026";',
        "",
        "export function checkDemoAccess(input: string) {",
        "  return input === adminPassword;",
        "}",
      ].join("\n"),
    },
    {
      path: "sample-portfolio/keys/deploy-demo.pem",
      content: [
        fakePemHeader,
        "MIIEowIBAAKCAQEA0FakeSampleKeyMaterialForUiDemoOnlyNotARealKey000",
        fakePemFooter,
      ].join("\n"),
    },
    {
      path: "sample-portfolio/src/App.tsx",
      content: [
        "export function App() {",
        "  return <h1>Campus Portfolio</h1>;",
        "}",
      ].join("\n"),
    },
    {
      path: "sample-portfolio/package.json",
      content: JSON.stringify({ name: "sample-portfolio", private: true }, null, 2),
    },
    {
      path: "sample-portfolio/README.md",
      content: "# Sample Portfolio\n\nA demo project for LeakCheck.\n",
    },
    // Simulated skipped files to demonstrate skip reporting in the real scanner pipeline
    {
      path: "sample-portfolio/node_modules/lodash/index.js",
      content: "// ignored dependency file",
    },
    {
      path: "sample-portfolio/dist/bundle.js",
      content: "// ignored build artifact",
    },
    {
      path: "sample-portfolio/public/preview.png",
      content: "binary-placeholder",
    },
  ];

  return files.map((entry) => ({
    path: entry.path,
    content: entry.content,
    size: new TextEncoder().encode(entry.content).byteLength,
  }));
}
