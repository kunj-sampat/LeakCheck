import { FileSearch } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/scanner/filters";
import type { LargeFileInfo } from "@/scanner/types";

interface LargeFilesBannerProps {
  skippedLargeFiles: LargeFileInfo[];
  onRescanWithLargeFiles: () => void;
}

export function LargeFilesBanner({
  skippedLargeFiles,
  onRescanWithLargeFiles,
}: LargeFilesBannerProps) {
  if (skippedLargeFiles.length === 0) {
    return null;
  }

  const visibleFiles = skippedLargeFiles.slice(0, 3);
  const remainingCount = skippedLargeFiles.length - visibleFiles.length;

  return (
    <Alert variant="default" className="bg-[#16263C]">
      <FileSearch className="h-4 w-4 text-[#FFC857]" aria-hidden="true" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <AlertTitle>
            {skippedLargeFiles.length}{" "}
            {skippedLargeFiles.length === 1 ? "file" : "files"} over 1 MB skipped
          </AlertTitle>
          <AlertDescription className="mt-1">
            Skipped for speed:{" "}
            {visibleFiles.map((file, idx) => (
              <span key={file.path}>
                {idx > 0 && ", "}
                <code className="font-mono text-xs text-[#EEF4FA]">{file.path}</code>{" "}
                <span className="text-xs text-[#7B95B0]">
                  ({formatFileSize(file.size)})
                </span>
              </span>
            ))}
            {remainingCount > 0 && ` and ${remainingCount} more`}.
          </AlertDescription>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRescanWithLargeFiles}
        >
          Scan files over 1 MB too
        </Button>
      </div>
    </Alert>
  );
}
