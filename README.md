<p align="center">
  <img src="public/leakcheck-logo.svg" alt="LeakCheck logo" width="64" height="64" />
</p>

<h1 align="center">LeakCheck</h1>

<p align="center">
  <strong>Catch leaked passwords, API keys, and credentials locally in your browser before pushing to GitHub.</strong>
</p>

<p align="center">
  100% Client-Side Web Worker · Zero Uploads · No Analytics · Built for Students &amp; Developers
</p>

---

## Problem Statement

Every day, students and early-career developers accidentally run `git add . && git push` with an un-ignored `.env` file, a hardcoded API key, a database connection string, or a private key still sitting inside their project.

1. **Bots scan public GitHub commits within seconds.** An exposed AWS, OpenAI, Stripe, Google, or GitHub credential can lead to unauthorized usage, unexpected cloud bills, or compromised repositories almost immediately.
2. **Deleting the key later is not enough.** Because Git preserves commit history, removing a secret in a follow-up commit still leaves it exposed in earlier commits unless the key is revoked and replaced.
3. **Existing tools add friction for beginners.** Many secret scanners require CLI installation, CI pipeline setup, or granting repository access to third-party servers—leaving students without a simple, private pre-push sanity check.

**LeakCheck** solves this by putting a fast, zero-setup secret scanner directly in the browser: drop a folder, upload a `.zip` archive, or paste a snippet, inspect masked findings in milliseconds, follow plain-English fix steps, and export a masked report before you run `git push`.

---

## Screenshots

> _Preview screenshots placeholder — capture after running `npm run dev` locally:_
>
> - **Landing & Drop Zone:** `docs/screenshots/landing-dropzone.png`
> - **Scanning Progress Beam:** `docs/screenshots/scanning-worker.png`
> - **Results & Fix Guidance:** `docs/screenshots/results-findings.png`

---

## Key Features

- **100% Local Web Worker Scanning** — Files are read strictly in browser memory inside an isolated Web Worker (`src/workers/scanner.worker.ts`). Nothing is uploaded, logged, or stored in cookies, `localStorage`, or `IndexedDB`.
- **Multiple Input Modes** — Drag & drop a folder, pick a folder (`webkitdirectory`), select files or a `.zip` archive (`fflate` with zip-bomb limits), paste a snippet directly, or run an instant sample scan.
- **Chunked Large-File Streaming** — Reads files over 1 MB in 512 KB slices with line-boundary tracking and a 50 MB per-file browser safety limit, supporting instant cancel.
- **`.gitignore`-Aware `.env` Handling** — Reads your `.gitignore` files automatically. Safely ignored `.env` files are skipped and reported; un-ignored `.env` files are flagged before they hit GitHub.
- **Smart Noise Filtering** — Automatically skips `node_modules`, `.git`, common build folders (`dist`, `build`, `.next`, `.venv`, etc.), and binary files (by extension and 8 KB byte inspection), with an exact skipped-files breakdown.
- **Rich Results UX** — Summary metrics, severity filter tabs (`Critical`, `High`, `Medium`, `Fixed`), search, grouping (`None`, `File`, `Rule`), expandable plain-English fix steps, copyable fix commands, red-to-green status transitions, and masked **JSON / Markdown / PDF** report exports.
- **Honest Scope & Rotation Warning** — Explicitly reminds users that already-pushed keys must be revoked and replaced, and states clearly that no automated scanner catches everything.

---

## Supported Detection Rules

| Rule ID | Secret Type | Severity | False-Positive Safeguards |
| :--- | :--- | :--- | :--- |
| `aws-access-key` | AWS Access Key IDs & Secret Keys | Critical | Rejects repeated characters & embedded substrings |
| `github-token` | GitHub PATs (`ghp_`, `gho_`, `github_pat_`, etc.) | Critical | Length & repeated-char checks |
| `google-api-key` | Google / Gemini API Keys (`AIza...`) | High | Exact length & repeated-char checks |
| `stripe-key` | Stripe Secret, Restricted & Webhook Keys | Critical / High / Medium | Ignores publishable `pk_` keys |
| `ai-provider-key` | OpenAI, Anthropic & Groq API Keys | Critical | Prefix & entropy validation |
| `slack-token` | Slack Bot/User Tokens & Webhook URLs | Critical / High | Prefix & URL structure matching |
| `discord-token` | Discord Bot Tokens & Webhook URLs | Critical / High | 3-segment token & webhook matching |
| `twilio-key` | Twilio Key SIDs & Auth Tokens | Critical / High | Requires Twilio context for `SK` hex SIDs |
| `email-provider-key` | SendGrid & Mailgun API Keys | Critical / High | Prefix & placeholder filtering |
| `firebase-config` | Firebase Service Account / Admin Keys | Critical | Ignores harmless client project IDs |
| `supabase-key` | Supabase `service_role` / `sb_secret_` Keys | Critical | Ignores public `anon` keys |
| `private-key` | PEM, OpenSSH & PuTTY Private Keys | Critical | Ignores public keys & certificates |
| `database-url` | Database URLs with Embedded Passwords | Critical | Ignores empty passwords, templates & placeholders |
| `jwt-secret` | Hardcoded JWT / Session Signing Secrets | High | Ignores `process.env` lookups & placeholders |
| `hardcoded-password` | Hardcoded Password Assignments | High | Ignores UI labels, validation errors, TS types & placeholders |
| `generic-high-entropy` | High-Entropy Secret Assignments | Medium | Shannon entropy `>= 3.5`, skips UUIDs, URLs & test files |

---

## Privacy Architecture

| Layer | Guarantee |
| :--- | :--- |
| **Execution** | Runs inside a browser Web Worker (`type: "module"`). |
| **Network** | Zero backend, database, AI API, or analytics. Deployed with `connect-src 'none'` in `vercel.json`. |
| **Fonts & Assets** | Self-hosted `Lora`, `Source Sans 3`, and `JetBrains Mono` via `@fontsource`—zero external requests. |
| **Storage** | Zero persistence (`localStorage`, `sessionStorage`, `IndexedDB`, and cookies are untouched). |

---

## Local Development

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev

# Run unit & UI tests
npm test

# Lint and typecheck
npm run lint
npm run typecheck

# Build for production
npm run build
```

---

## Deployment (Vercel)

LeakCheck is a pure static site with no environment variables or serverless functions required:

1. Import this repository into [Vercel](https://vercel.com/).
2. Keep the default **Vite** framework preset (`npm run build` → `dist/`).
3. Deploy—[vercel.json](vercel.json) configures SPA rewrites and strict CSP/security headers automatically.

---

<p align="center">
  Built with ♥ &amp; lots of coffee by <a href="https://kunj-dev.vercel.app/">Kunj Sampat</a> · <a href="LICENSE">MIT License</a>
</p>
