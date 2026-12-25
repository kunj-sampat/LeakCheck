import { Lock, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavbarProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onNavigateHome: () => void;
  showSectionLinks: boolean;
}

const NAV_LINKS = [
  { href: "#scanner", label: "Scanner" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#detections", label: "Detections" },
  { href: "#privacy", label: "Privacy" },
  { href: "#faq", label: "FAQ" },
];

export function Navbar({
  theme,
  onToggleTheme,
  onNavigateHome,
  showSectionLinks,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--lc-border)] bg-[var(--lc-bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2.5 rounded-md text-left cursor-pointer"
        >
          <img
            src="/leakcheck-logo.svg"
            alt="LeakCheck logo"
            className="h-7 w-7 rounded-md"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-[var(--lc-ink)]">
            LeakCheck
          </span>
        </button>

        {showSectionLinks && (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 text-sm text-[var(--lc-muted)]"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition-colors duration-150 hover:text-[var(--lc-ink)]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[var(--lc-border)] bg-[var(--lc-surface)] px-2.5 py-1 text-xs text-[var(--lc-muted)]">
            <Lock className="h-3.5 w-3.5 text-[var(--lc-safe)]" aria-hidden="true" />
            Local Web Worker
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="h-8 w-8 px-0"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
