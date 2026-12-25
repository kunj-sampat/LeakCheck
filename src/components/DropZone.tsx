import {
  FileArchive,
  FileCode2,
  FolderInput,
  FolderOpen,
  FolderSearch,
  Play,
  Shield,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface DropZoneProps {
  onDropDataTransfer: (dataTransfer: DataTransfer) => void;
  onSelectFolderFiles: (files: FileList) => void;
  onSelectIndividualFiles: (files: FileList) => void;
  onScanPastedText: (filename: string, content: string) => void;
  onTrySample: () => void;
  isBusy?: boolean;
}

export function DropZone({
  onDropDataTransfer,
  onSelectFolderFiles,
  onSelectIndividualFiles,
  onScanPastedText,
  onTrySample,
  isBusy = false,
}: DropZoneProps) {
  const [mode, setMode] = useState<"files" | "paste">("files");
  const [isDragOver, setIsDragOver] = useState(false);
  const [pasteFilename, setPasteFilename] = useState(".env");
  const [pasteContent, setPasteContent] = useState("");
  const dragDepthRef = useRef(0);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const openFolderPicker = () => {
    if (isBusy) return;
    folderInputRef.current?.click();
  };

  const openFilePicker = () => {
    if (isBusy) return;
    fileInputRef.current?.click();
  };

  const handleZoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFolderPicker();
    }
  };

  const handlePasteSubmit = () => {
    if (isBusy || !pasteContent.trim()) return;
    onScanPastedText(pasteFilename.trim() || "pasted-snippet.txt", pasteContent);
  };

  return (
    <Card className="overflow-hidden border-[var(--lc-border)]">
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

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="sr-only"
        aria-label="Choose files or a ZIP archive to scan"
        onChange={(event) => {
          const files = event.target.files;
          if (files && files.length > 0) {
            onSelectIndividualFiles(files);
          }
          event.target.value = "";
        }}
      />

      <Tabs value={mode} onValueChange={(v) => setMode(v as "files" | "paste")}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lc-border)] px-4 py-3 sm:px-5">
          <TabsList aria-label="Scanner input mode">
            <TabsTrigger value="files">
              {mode === "files" && (
                <motion.span
                  layoutId="dropzone-mode-pill"
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute inset-0 rounded-md bg-[#3DDC97]"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Folder / ZIP
              </span>
            </TabsTrigger>
            <TabsTrigger value="paste">
              {mode === "paste" && (
                <motion.span
                  layoutId="dropzone-mode-pill"
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute inset-0 rounded-md bg-[#3DDC97]"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                Paste snippet
              </span>
            </TabsTrigger>
          </TabsList>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onTrySample}
            disabled={isBusy}
          >
            <Play className="h-3.5 w-3.5 text-[var(--lc-safe)]" aria-hidden="true" />
            Run sample scan
          </Button>
        </div>

        <CardContent className="p-3 sm:p-4">
          <TabsContent value="files" className="mt-0">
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
                borderColor: isDragOver ? "var(--lc-safe)" : "var(--lc-border)",
                scale: isDragOver ? 1.006 : 1,
              }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-lg border border-dashed bg-[var(--lc-surface-inset)]/70 px-6 py-11 sm:py-14 text-center transition-shadow duration-200",
                isDragOver &&
                  "shadow-[inset_0_0_0_1px_rgba(61,220,151,0.35),0_12px_36px_-16px_rgba(61,220,151,0.35)]",
              )}
            >
              <motion.div
                animate={{
                  y: isDragOver ? -4 : 0,
                  scale: isDragOver ? 1.06 : 1,
                }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={cn(
                  "mb-4 flex h-12 w-12 items-center justify-center rounded-xl border bg-[var(--lc-surface)] transition-colors duration-200",
                  isDragOver
                    ? "border-[var(--lc-safe)] text-[var(--lc-safe)]"
                    : "border-[var(--lc-border)] text-[var(--lc-safe)]",
                )}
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
                      <FolderInput className="h-5 w-5" aria-hidden="true" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="idle-icon"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.15 }}
                    >
                      <FolderSearch className="h-5 w-5" aria-hidden="true" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>

              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--lc-ink)]">
                {isDragOver
                  ? "Release to start scanning"
                  : "Drop a project folder or .zip archive"}
              </h2>

              <p className="mt-2 max-w-lg text-sm text-[var(--lc-muted)]">
                Skips <code className="font-mono text-xs text-[var(--lc-ink)]">node_modules</code>,{" "}
                <code className="font-mono text-xs text-[var(--lc-ink)]">.git</code>, build
                folders, gitignored{" "}
                <code className="font-mono text-xs text-[var(--lc-ink)]">.env</code> files, and
                binaries. Streams large text files in chunks inside your browser.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={openFolderPicker}
                  disabled={isBusy}
                >
                  <FolderOpen className="h-4 w-4" aria-hidden="true" />
                  Choose folder
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={openFilePicker}
                  disabled={isBusy}
                >
                  <FileArchive className="h-4 w-4 text-[var(--lc-muted)]" aria-hidden="true" />
                  Select files / .zip
                </Button>
              </div>
            </motion.div>
          </TabsContent>

          <TabsContent value="paste" className="mt-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="paste-filename"
                className="text-xs font-medium text-[var(--lc-muted)]"
              >
                Filename context (optional)
              </label>
              <input
                id="paste-filename"
                type="text"
                value={pasteFilename}
                onChange={(e) => setPasteFilename(e.target.value)}
                placeholder=".env or src/config.ts"
                className="h-8 w-52 rounded-md border border-[var(--lc-border)] bg-[var(--lc-surface-inset)] px-2.5 font-mono text-xs text-[var(--lc-ink)] placeholder:text-[var(--lc-subtle)]"
              />
            </div>

            <textarea
              aria-label="Paste code or environment file contents to scan"
              value={pasteContent}
              onChange={(e) => setPasteContent(e.target.value)}
              rows={7}
              placeholder={"Paste .env lines, config files, or code snippets here...\nEverything stays strictly in browser memory."}
              className="w-full rounded-lg border border-[var(--lc-border)] bg-[var(--lc-surface-inset)] p-3.5 font-mono text-xs leading-relaxed text-[var(--lc-ink)] placeholder:text-[var(--lc-subtle)]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[var(--lc-subtle)]">
                Scanned inside the same isolated Web Worker—zero network requests.
              </span>

              <div className="flex items-center gap-2">
                {pasteContent && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPasteContent("")}
                    disabled={isBusy}
                  >
                    Clear
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={handlePasteSubmit}
                  disabled={isBusy || !pasteContent.trim()}
                >
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  Scan pasted text
                </Button>
              </div>
            </div>
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  );
}
