import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

interface ErrorStateProps {
  message: string;
  onReset: () => void;
}

export function ErrorState({ message, onReset }: ErrorStateProps) {
  return (
    <Card className="border-[#FF6B6B]/45" role="alert">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#FF6B6B]/40 bg-[#FF6B6B]/12">
            <AlertCircle className="h-5 w-5 text-[#FF6B6B]" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>Could not complete scan</CardTitle>
            <p className="mt-1.5 text-sm leading-relaxed text-[#A6BAD0]">
              {message}
            </p>
          </div>
        </div>

        <Button type="button" variant="secondary" onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try another folder
        </Button>
      </CardHeader>
    </Card>
  );
}
