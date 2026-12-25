import type { SkippedBreakdown } from "./types";

export const BINARY_PEEK_THRESHOLD_BYTES = 1024 * 1024; // 1 MB threshold for chunked/header-peek reading
export const SAFE_MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB memory-safety cap per file in browser

export const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".output",
  "out",
  "coverage",
  ".cache",
  ".turbo",
  ".vercel",
  ".netlify",
  ".parcel-cache",
  ".vite",
  ".svelte-kit",
  ".astro",
  "target",
  "bin",
  "obj",
  "__pycache__",
  ".venv",
  "venv",
  "vendor",
]);

export const BINARY_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "ico",
  "bmp",
  "tiff",
  "tif",
  "avif",
  "heic",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "eot",
  "mp3",
  "wav",
  "ogg",
  "flac",
  "aac",
  "mp4",
  "webm",
  "mov",
  "avi",
  "mkv",
  "pdf",
  "zip",
  "tar",
  "gz",
  "tgz",
  "bz2",
  "xz",
  "7z",
  "rar",
  "exe",
  "dll",
  "so",
  "dylib",
  "wasm",
  "pyc",
  "pyo",
  "class",
  "jar",
  "war",
  "o",
  "a",
  "lib",
  "sqlite",
  "sqlite3",
  "db",
  "bin",
  "dat",
  "lockb",
  "ds_store",
]);

export type SkipReason = "ignoredDir" | "binary" | "tooLarge" | null;

export function createEmptySkipped(): SkippedBreakdown {
  return {
    ignoredDir: 0,
    gitignoredEnv: 0,
    binary: 0,
    tooLarge: 0,
    unreadable: 0,
    total: 0,
  };
}

export function incrementSkipped(
  skipped: SkippedBreakdown,
  reason: keyof Omit<SkippedBreakdown, "total">,
  amount = 1,
): void {
  skipped[reason] += amount;
  skipped.total += amount;
}

export function normalizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\/+/, "");
}

export function isIgnoredDirectoryName(dirName: string): boolean {
  return IGNORED_DIRS.has(dirName.toLowerCase());
}

export function hasIgnoredDirectory(relativePath: string): boolean {
  const normalized = normalizePath(relativePath);
  const segments = normalized.split("/");
  // Check directory segments (all segments except the trailing filename)
  for (let i = 0; i < segments.length - 1; i++) {
    if (isIgnoredDirectoryName(segments[i])) {
      return true;
    }
  }
  return false;
}

export function isBinaryExtension(filePath: string): boolean {
  const normalized = normalizePath(filePath);
  const baseName = normalized.split("/").pop()?.toLowerCase() ?? "";
  if (baseName === ".ds_store") {
    return true;
  }
  const lastDot = baseName.lastIndexOf(".");
  if (lastDot <= 0) {
    return false;
  }
  const ext = baseName.slice(lastDot + 1);
  return BINARY_EXTENSIONS.has(ext);
}

export function isBinaryContent(bytes: Uint8Array): boolean {
  const sampleLength = Math.min(bytes.length, 8192);
  if (sampleLength === 0) {
    return false;
  }

  let controlCount = 0;
  for (let i = 0; i < sampleLength; i++) {
    const byte = bytes[i];
    if (byte === 0) {
      return true;
    }
    // Count unexpected ASCII control chars (excluding \t, \n, \f, \r, ESC)
    if (byte < 32 && byte !== 9 && byte !== 10 && byte !== 12 && byte !== 13 && byte !== 27) {
      controlCount++;
    }
  }

  return controlCount / sampleLength > 0.15;
}

export function shouldSkipFileMetadata(relativePath: string, size = 0): SkipReason {
  if (hasIgnoredDirectory(relativePath)) {
    return "ignoredDir";
  }
  if (isBinaryExtension(relativePath)) {
    return "binary";
  }
  if (size > SAFE_MAX_FILE_BYTES) {
    return "tooLarge";
  }
  return null;
}

export function formatSkippedSummary(skipped: SkippedBreakdown): string {
  const parts: string[] = [];
  if (skipped.ignoredDir > 0) parts.push(`${skipped.ignoredDir} ignored folder/file`);
  if (skipped.gitignoredEnv > 0) parts.push(`${skipped.gitignoredEnv} gitignored .env`);
  if (skipped.binary > 0) parts.push(`${skipped.binary} binary`);
  if (skipped.tooLarge > 0) parts.push(`${skipped.tooLarge} > 50 MB`);
  if (skipped.unreadable > 0) parts.push(`${skipped.unreadable} unreadable`);
  return parts.length > 0 ? parts.join(", ") : "none";
}
