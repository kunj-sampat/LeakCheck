<p align="center">
  <img src="public/leakcheck-logo.svg" alt="LeakCheck logo" width="64" height="64" />
</p>

<h1 align="center">LeakCheck</h1>

<p align="center">
  <strong>Catch leaked passwords, API keys, and credentials locally in your browser before pushing to GitHub.</strong>
</p>

<p align="center">
  100% Client-Side Web Worker · Zero Uploads · No Analytics · Built for Students &amp; Beginner Developers
</p>

---

## Problem Statement

Every day, students and early-career developers accidentally run `git add . && git push` with an un-ignored `.env` file, a hardcoded API key, a database connection string, or a private key still sitting inside their project.

1. **Bots scan public GitHub commits within seconds.** An exposed AWS, Google, or GitHub credential can lead to unauthorized usage, unexpected cloud bills, or compromised repositories almost immediately.
2. **Deleting the key later is not enough.** Because Git preserves commit history, removing a secret in a follow-up commit still leaves it exposed in earlier commits unless the key is revoked and replaced.
3. **Existing tools add friction for beginners.** Many secret scanners require CLI installation, CI pipeline setup, or granting repository access to third-party servers—leaving students without a simple, private pre-push sanity check.

**LeakCheck** solves this by putting a fast, zero-setup secret scanner directly in the browser: drop your project folder, inspect masked findings in milliseconds, follow plain-English fix steps, and confirm everything is clean before you run `git push`.

---

## Key Features

- **100% Local Web Worker Scanning** — Files are read strictly in browser memory inside an isolated Web Worker (`src/workers/scanner.worker.ts`). Nothing is uploaded, logged, or stored in cookies, `localStorage`, or `IndexedDB`.
- **`.gitignore`-Aware `.env` Handling** — Reads your `.gitignore` files automatically. Safely ignored `.env` files are skipped and reported; un-ignored `.env` files are scanned and flagged before they hit GitHub.
- **Smart Noise Filtering** — Automatically skips `node_modules`, `.git`, common build folders (`dist`, `build`, `.next`, `.venv`, etc.), gitignored `.env` files, and binary files (by extension and byte inspection)—every non-binary text file is scanned regardless of file size, with an exact skipped-files breakdown reported.
- **Six Focused Detection Rules** (with false-positive filtering for placeholders, UI labels, TypeScript types, and `process.env` references):
  - **AWS Access Keys** (`AKIA` / `ASIA` / `ABIA` / `ACCA` IDs and `AWS_SECRET_ACCESS_KEY` assignments)
  - **GitHub Tokens** (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`)
  - **Google API Keys** (`AIza...`)
  - **PEM Private Keys** (`RSA`, `EC`, `DSA`, `OPENSSH`, `PGP`, `ENCRYPTED`, `PRIVATE KEY`)
  - **Database URLs with Passwords** (`postgres://`, `mysql://`, `mongodb+srv://`, `redis://`, `amqp://`, etc.)
  - **Hardcoded Passwords & Secrets** across `.env`, JS/TS, JSON, Python, and config files
- **Plain-English Fixes & Safe Masking** — Every finding displays its file path, line number, severity, a masked snippet, expandable step-by-step fix instructions, and a red-to-green **Mark as fixed** toggle.
- **Rotation Warning & Honest Scope** — Explicitly reminds users that already-pushed keys must be revoked and replaced, and states clearly that no automated scanner catches everything.

---

## Privacy Architecture

| Layer | Guarantee |
| :--- | :--- |
| **Execution** | Runs entirely inside a browser Web Worker (`type: "module"`). |
| **Network** | Zero backend, database, AI API, or analytics. Deployed with `connect-src 'none'` in `vercel.json`. |
| **Fonts & Assets** | Self-hosted `Lora`, `Source Sans 3`, and `JetBrains Mono` via `@fontsource`—zero external font requests. |
| **Storage** | Zero persistence (`localStorage`, `sessionStorage`, `IndexedDB`, and cookies are untouched). |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (Radix UI primitives), Lucide Icons
- **Motion:** Motion (`reducedMotion="user"` respected throughout)
- **Typography:** Self-hosted `Lora`, `Source Sans 3`, and `JetBrains Mono`
- **Testing:** Vitest & Testing Library (`jsdom`)

---

## Project Structure

```text
├── public/
│   └── leakcheck-logo.svg        # App logo & favicon
├── src/
│   ├── components/
│   │   ├── ui/                   # Radix-backed shadcn/ui primitives
│   │   ├── DropZone.tsx          # Drag-and-drop & folder picker
│   │   ├── ScanningState.tsx     # Real-time progress & scan beam UI
│   │   ├── ResultsView.tsx       # Metrics summary, filter tabs & warning banner
│   │   ├── FindingCard.tsx       # Masked preview, fix steps & red-to-green toggle
│   │   ├── CleanState.tsx        # Zero-findings view & honest disclaimer
│   │   ├── ErrorState.tsx        # Empty/error recovery view
│   │   └── PrivacyPolicyDialog.tsx
│   ├── scanner/
│   │   ├── fileCollector.ts      # DataTransfer & webkitdirectory traversal
│   │   ├── filters.ts            # Ignored dirs & binary file filters
│   │   ├── gitignore.ts          # .gitignore parsing & .env matching
│   │   ├── rules.ts              # Detection rules & false-positive filters
│   │   ├── mask.ts               # Secret & line-preview masking
│   │   ├── guidance.ts           # Plain-English explanations & fix steps
│   │   └── __tests__/            # Unit tests for rules, filters & .gitignore
│   ├── workers/
│   │   └── scanner.worker.ts     # Web Worker orchestrator
│   ├── App.tsx                   # Application state & layout
│   └── index.css                 # Theme tokens & self-hosted fonts
├── vercel.json                   # Vite config & strict CSP headers
└── vite.config.ts                # Vite & Vitest configuration
```

---

## Local Development

### Prerequisites

- Node.js 20+ and npm

### Setup & Commands

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev

# Run unit & UI tests
npm test

# Typecheck and build for production
npm run build
```

---

## Deployment (Vercel)

LeakCheck is a pure static site with no environment variables or server functions required:

1. Import this repository into [Vercel](https://vercel.com/).
2. Keep the default **Vite** framework preset (`npm run build` → `dist/`).
3. Deploy—[vercel.json](vercel.json) automatically applies the strict Content Security Policy and security headers.

---

<p align="center">
  Built with ♥ &amp; lots of coffee by <a href="https://kunj-dev.vercel.app/">Kunj Sampat</a>
</p>
