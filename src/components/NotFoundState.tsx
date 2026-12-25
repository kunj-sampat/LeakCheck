import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

interface NotFoundStateProps {
  pathname: string;
  onGoHome: () => void;
}

export function NotFoundState({ pathname, onGoHome }: NotFoundStateProps) {
  return (
    <Card className="border-[var(--lc-border)]">
      <CardHeader className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--lc-border)] bg-[var(--lc-surface-inset)]">
            <Compass className="h-5 w-5 text-[var(--lc-safe)]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-xs text-[var(--lc-subtle)]">404 · Page not found</p>
            <CardTitle>We couldn&apos;t find {pathname}</CardTitle>
          </div>
        </div>
        <p className="text-sm text-[var(--lc-muted)]">
          LeakCheck is a single-page browser scanner. Return to the main scanner to check your
          project files locally.
        </p>
        <div>
          <Button type="button" onClick={onGoHome}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to LeakCheck
          </Button>
        </div>
      </CardHeader>
    </Card>
  );
}
