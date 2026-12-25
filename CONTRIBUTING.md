# Contributing to LeakCheck

Thank you for helping keep beginner developers' repositories safe!

## Core Principles

1. **100% Client-Side Privacy:** Never add analytics, telemetry, external API calls, external font CDNs, or persistence (`localStorage`/`sessionStorage`/`IndexedDB`) of user files or findings.
2. **Never Expose Raw Secrets:** Every UI view and report exporter must display masked snippets only.
3. **Avoid Static Scanner False Alerts:** In tests and sample fixtures, always assemble synthetic test tokens from string fragments (`["AKIA", "FAKE..."].join("")`) so GitHub Secret Scanning does not trigger false positives on this repository.

## Adding a Detection Rule

1. Add the `RuleId` in `src/scanner/types.ts`.
2. Add plain-English explanation, fix steps, and copyable command in `src/scanner/guidance.ts`.
3. Add masking behavior in `src/scanner/mask.ts`.
4. Implement the rule and false-positive safeguards in `src/scanner/rules.ts`.
5. Add unit tests for **both true positives and false positives** in `src/scanner/__tests__/rules.test.ts`.

## Verification Before Opening a PR

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
