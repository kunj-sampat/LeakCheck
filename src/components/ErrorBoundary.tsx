import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--lc-bg)] px-4 text-[var(--lc-ink)]">
          <Card className="max-w-md w-full border-[var(--lc-leak)]/40">
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-2.5 text-[var(--lc-leak)]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                <CardTitle>Something went wrong</CardTitle>
              </div>
              <p className="text-sm text-[var(--lc-muted)]">
                LeakCheck encountered an unexpected display error. Reload to reset the local
                workspace—no data was stored or transmitted.
              </p>
              <div>
                <Button
                  type="button"
                  onClick={() => window.location.assign("/")}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reload LeakCheck
                </Button>
              </div>
            </CardHeader>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
