import {
  ChevronDown,
  Cpu,
  Database,
  EyeOff,
  FileCheck2,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    step: "01",
    title: "Drop a folder, ZIP, or snippet",
    body: "Choose your project directory, upload a .zip archive, or paste a config snippet. No sign-up, CLI install, or GitHub OAuth needed.",
  },
  {
    step: "02",
    title: "Inspect locally in a Web Worker",
    body: "LeakCheck reads text files in a background browser thread, skips noisy build/dependency folders and gitignored .env files, and streams large files in 512 KB chunks.",
  },
  {
    step: "03",
    title: "Fix, rotate, and export safely",
    body: "Review masked previews, follow plain-English fix steps, mark items resolved, or export a masked JSON, Markdown, or PDF report.",
  },
];

const DETECTION_GROUPS = [
  {
    title: "Cloud & Infrastructure",
    items: [
      "AWS Access Keys (AKIA / ASIA) & Secret Keys",
      "Google Cloud & Gemini API Keys",
      "Firebase Service Account Private Keys",
      "Supabase Service Role / Secret Keys",
    ],
  },
  {
    title: "AI, Payments & Messaging",
    items: [
      "OpenAI, Anthropic & Groq API Keys",
      "Stripe Secret, Restricted & Webhook Keys",
      "Slack Bot/User Tokens & Webhook URLs",
      "Discord Bot Tokens & Webhook URLs",
    ],
  },
  {
    title: "Developer Tools & Comms",
    items: [
      "GitHub Personal Access Tokens & Fine-Grained PATs",
      "Twilio API Key SIDs & Auth Tokens",
      "SendGrid & Mailgun API Keys",
      "Database URLs with Passwords (Postgres, MySQL, Mongo, Redis)",
    ],
  },
  {
    title: "Auth, Keys & Heuristics",
    items: [
      "PEM & OpenSSH / PuTTY Private Keys",
      "Hardcoded JWT & Session Signing Secrets",
      "Hardcoded Passwords (with UI/type false-positive filters)",
      "Generic High-Entropy Secret Assignments",
    ],
  },
];

const PRIVACY_PILLARS = [
  {
    icon: Cpu,
    title: "Isolated Web Worker",
    body: "All file parsing and regex matching execute on a dedicated worker thread inside your browser.",
  },
  {
    icon: Lock,
    title: "Strict CSP (connect-src 'none')",
    body: "Deployment headers instruct your browser to block outbound network connections from LeakCheck.",
  },
  {
    icon: EyeOff,
    title: "Zero Persistence",
    body: "No cookies, no localStorage/IndexedDB caching of code, and zero analytics scripts.",
  },
  {
    icon: FileCheck2,
    title: "Self-Hosted Fonts",
    body: "Lora, Source Sans 3, and JetBrains Mono are bundled locally—no external font CDNs.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Why does LeakCheck skip .env files when they're in .gitignore?",
    a: "Local credentials belong in .env. If .env is properly listed in your .gitignore, Git won't push it to GitHub—so LeakCheck skips it to avoid false alarms. If .gitignore is missing or doesn't cover .env, LeakCheck flags it immediately.",
  },
  {
    q: "What if I already pushed a secret to GitHub by mistake?",
    a: "Deleting the line in a new commit is NOT enough because Git keeps your commit history and bots scrape public pushes within seconds. Always revoke and regenerate the key at its provider (AWS, GitHub, Stripe, OpenAI, etc.) right away.",
  },
  {
    q: "Can LeakCheck freeze on huge files or node_modules?",
    a: "LeakCheck skips node_modules, .git, build folders, and binaries before reading contents, and streams large text files in 512 KB chunks inside a Web Worker with a 50 MB per-file safety cap and instant Cancel support.",
  },
  {
    q: "Does LeakCheck guarantee 100% of secrets are caught?",
    a: "No scanner catches everything. LeakCheck detects common key formats and high-entropy assignments, but custom internal tokens, encrypted blobs, or secrets committed earlier in Git history still require manual review.",
  },
];

export function ProductSections() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="mt-16 space-y-16 border-t border-[var(--lc-border)] pt-14">
      {/* How It Works */}
      <motion.section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        className="scroll-mt-20 space-y-6"
      >
        <div className="max-w-2xl space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--lc-safe)]">
            Workflow
          </p>
          <h2
            id="how-it-works-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--lc-ink)]"
          >
            Pre-push sanity check in three steps
          </h2>
          <p className="text-sm sm:text-base text-[var(--lc-muted)]">
            Designed so students and developers catch accidental leaks before running{" "}
            <code className="font-mono text-xs text-[var(--lc-ink)]">git push</code>.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((item) => (
            <Card key={item.step} className="h-full">
              <CardHeader className="space-y-2.5">
                <span className="font-mono text-xs font-semibold text-[var(--lc-safe)]">
                  {item.step}
                </span>
                <CardTitle className="text-lg">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-[var(--lc-muted)]">
                  {item.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </motion.section>

      {/* What We Detect */}
      <motion.section
        id="detections"
        aria-labelledby="detections-heading"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        className="scroll-mt-20 space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-wider text-[var(--lc-safe)]">
              Coverage
            </p>
            <h2
              id="detections-heading"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--lc-ink)]"
            >
              16 detection rules with false-positive filtering
            </h2>
            <p className="text-sm sm:text-base text-[var(--lc-muted)]">
              Automatically ignores placeholders, <code className="font-mono text-xs">process.env</code> lookups,
              TypeScript type annotations, and UI form labels.
            </p>
          </div>

          <Badge variant="neutral" className="py-1">
            <KeyRound className="h-3.5 w-3.5 text-[var(--lc-warning)]" aria-hidden="true" />
            Masked previews only
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {DETECTION_GROUPS.map((group) => (
            <Card key={group.title}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Database className="h-4 w-4 text-[var(--lc-safe)]" aria-hidden="true" />
                  {group.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-[var(--lc-muted)]">
                  {group.items.map((entry) => (
                    <li key={entry} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lc-safe)]"
                      />
                      <span>{entry}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </motion.section>

      {/* Privacy Architecture */}
      <motion.section
        id="privacy"
        aria-labelledby="privacy-heading"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        className="scroll-mt-20 space-y-6"
      >
        <div className="max-w-2xl space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--lc-safe)]">
            Privacy Architecture
          </p>
          <h2
            id="privacy-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--lc-ink)]"
          >
            Verifiably offline after page load
          </h2>
          <p className="text-sm sm:text-base text-[var(--lc-muted)]">
            Security tools shouldn&apos;t ask you to upload your private codebase to an unknown server.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRIVACY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title}>
                <CardHeader className="space-y-2.5 pb-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--lc-border)] bg-[var(--lc-surface-inset)]">
                    <Icon className="h-4 w-4 text-[var(--lc-safe)]" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{pillar.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-[var(--lc-muted)]">
                    {pillar.body}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="border-[var(--lc-safe)]/30 bg-[var(--lc-surface)]/70">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--lc-safe)]" aria-hidden="true" />
              <p className="text-sm text-[var(--lc-muted)]">
                <strong className="text-[var(--lc-ink)]">Honest scope:</strong> No automated
                scanner catches 100% of secrets. Always inspect{" "}
                <code className="font-mono text-xs text-[var(--lc-ink)]">git status</code> and{" "}
                <code className="font-mono text-xs text-[var(--lc-ink)]">.gitignore</code> before
                pushing.
              </p>
            </div>
            <Badge variant="safe">
              <Shield className="h-3 w-3" aria-hidden="true" />
              Zero Telemetry
            </Badge>
          </CardContent>
        </Card>
      </motion.section>

      {/* FAQ */}
      <motion.section
        id="faq"
        aria-labelledby="faq-heading"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        className="scroll-mt-20 space-y-5"
      >
        <div className="max-w-2xl space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--lc-safe)]">
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--lc-ink)]"
          >
            Common questions
          </h2>
        </div>

        <div className="space-y-2.5">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <Collapsible
                  open={isOpen}
                  onOpenChange={(open) => setOpenFaq(open ? idx : null)}
                >
                  <CollapsibleTrigger asChild>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm sm:text-base font-semibold text-[var(--lc-ink)] transition-colors duration-150 hover:bg-[var(--lc-surface-elevated)]/40 cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-[var(--lc-muted)] transition-transform duration-200",
                          isOpen && "rotate-180",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </CollapsibleTrigger>

                  <CollapsibleContent forceMount>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-[var(--lc-border)] px-5 py-4 text-sm leading-relaxed text-[var(--lc-muted)]">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
