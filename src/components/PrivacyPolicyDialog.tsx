import { EyeOff, HardDrive, Lock, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

const PRIVACY_POINTS = [
  {
    icon: HardDrive,
    title: "No access to your computer or files",
    body: "LeakCheck only reads the specific folder, ZIP archive, or pasted text you provide, strictly inside your browser's temporary memory using a local Web Worker. There is no backend server or database.",
  },
  {
    icon: EyeOff,
    title: "Zero uploads, storage, or logging",
    body: "Your source code, file paths, and findings are never uploaded over the internet, logged, or saved in cookies, localStorage, or IndexedDB. Closing or refreshing the tab clears everything.",
  },
  {
    icon: Lock,
    title: "No analytics or external network requests",
    body: "LeakCheck includes no tracking scripts, ads, or third-party APIs. Fonts are self-hosted inside the app bundle, and a strict Content Security Policy (connect-src 'none') blocks outbound connections.",
  },
];

export function PrivacyPolicyDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="font-medium text-[var(--lc-muted)] underline decoration-[var(--lc-border)] underline-offset-4 transition-colors duration-150 hover:text-[var(--lc-safe)] hover:decoration-[var(--lc-safe)] cursor-pointer"
        >
          Privacy Policy
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="mb-1 inline-flex items-center gap-2 text-xs font-medium text-[var(--lc-safe)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            100% Client-Side Privacy Policy
          </div>
          <DialogTitle>Your code never leaves your browser.</DialogTitle>
          <DialogDescription>
            LeakCheck is built as a static browser tool with zero servers, zero accounts, and zero
            data collection.
          </DialogDescription>
        </DialogHeader>

        <Separator className="my-4" />

        <div className="space-y-4">
          {PRIVACY_POINTS.map((point) => {
            const Icon = point.icon;
            return (
              <div key={point.title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--lc-border)] bg-[var(--lc-surface-inset)]">
                  <Icon className="h-4 w-4 text-[var(--lc-safe)]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[var(--lc-ink)]">
                    {point.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--lc-muted)]">
                    {point.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <Separator className="my-4" />

        <p className="text-xs leading-relaxed text-[var(--lc-subtle)]">
          Note: Automated scanning reduces the risk of leaking common credentials before{" "}
          <code className="font-mono text-[var(--lc-muted)]">git push</code>, though no scanner
          catches every possible secret.
        </p>
      </DialogContent>
    </Dialog>
  );
}
