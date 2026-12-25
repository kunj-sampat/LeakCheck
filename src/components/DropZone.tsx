import { FolderInput, FolderOpen, FolderSearch, FileCode2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface DropZoneProps {
  onDropDataTransfer: (dataTransfer: DataTransfer) => void;
  onSelectFolderFiles: (files: FileList) => void;
  onTrySample: () => void;
  isBusy?: boolean;
}

export function DropZone({
  onDropDataTransfer,
  onSelectFolderFiles,
  onTrySample,
  isBusy = false,
}: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const dragDepthRef = useRef(0);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    if (isBusy || !event.dataTransfer) return;
    onDropDataTransfer(event.dataTransfer);
  };

  const openPicker = () => {
    if (isBusy) return;
    folderInputRef.current?.click();
  };

  const handleZoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  };

  return (
    <Card className="overflow-hidden border-[#223752]">
      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        className="sr-only"
        aria-label="Choose a project folder to scan"
        onChange={(event) => {
          const files = event.target.files;
          if (files && files.length > 0) {
            onSelectFolderFiles(files);
          }
          event.target.value = "";
        }}
      />

      <CardContent className="p-3 sm:p-4">
        <motion.div
          role="region"
          aria-label="Project folder drop zone"
          tabIndex={0}
          onKeyDown={handleZoneKeyDown}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          animate={{
            borderColor: isDragOver ? "#3DDC97" : "#2B4463",
            backgroundColor: isDragOver
              ? "rgba(14, 26, 43, 0.94)"
              : "rgba(14, 26, 43, 0.55)",
            scale: isDragOver ? 1.006 : 1,
          }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className={cn(
            "relative flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-12 sm:py-16 text-center transition-shadow duration-200",
            isDragOver &&
              "shadow-[inset_0_0_0_1px_rgba(61,220,151,0.35),0_12px_36px_-16px_rgba(61,220,151,0.35)]",
          )}
        >
          <motion.div
            animate={{
              y: isDragOver ? -4 : 0,
              scale: isDragOver ? 1.06 : 1,
              borderColor: isDragOver ? "rgba(61, 220, 151, 0.65)" : "#284160",
              backgroundColor: isDragOver
                ? "rgba(61, 220, 151, 0.14)"
                : "#16263C",
            }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isDragOver ? (
                <motion.span
                  key="drag-icon"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.15 }}
                >
                  <FolderInput className="h-5 w-5 text-[#3DDC97]" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="idle-icon"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.15 }}
                >
                  <FolderSearch className="h-5 w-5 text-[#3DDC97]" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>

          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#EEF4FA]">
            {isDragOver ? "Release to start scanning" : "Drop your project folder here"}
          </h2>

          <p className="mt-2 max-w-md text-sm sm:text-[15px] text-[#A6BAD0]">
            Automatically skips <code className="font-mono text-xs text-[#EEF4FA]">node_modules</code>,{" "}
            <code className="font-mono text-xs text-[#EEF4FA]">.git</code>, gitignored{" "}
            <code className="font-mono text-xs text-[#EEF4FA]">.env</code> files, binaries, and files over 1 MB.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              size="lg"
              onClick={openPicker}
              disabled={isBusy}
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              Choose folder
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={onTrySample}
              disabled={isBusy}
            >
              <FileCode2 className="h-4 w-4 text-[#A6BAD0]" aria-hidden="true" />
              Try with sample project
            </Button>
          </div>

          <p className="mt-4 text-xs text-[#7B95B0]">
            Sample project uses clearly fake keys.
          </p>
        </motion.div>
      </CardContent>
    </Card>
  );
}
