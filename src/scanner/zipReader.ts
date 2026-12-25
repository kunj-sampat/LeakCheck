import { unzipSync } from "fflate";
import {
  SAFE_MAX_FILE_BYTES,
  createEmptySkipped,
  incrementSkipped,
  isBinaryContent,
  normalizePath,
  shouldSkipFileMetadata,
} from "./filters";
import type { ScannableFile, SkippedBreakdown } from "./types";

const MAX_ZIP_ARCHIVE_BYTES = 100 * 1024 * 1024; // 100 MB compressed archive guard
const MAX_ZIP_UNCOMPRESSED_BYTES = 150 * 1024 * 1024; // 150 MB total uncompressed guard
const MAX_ZIP_ENTRIES = 15_000;

export interface ZipExtractResult {
  files: ScannableFile[];
  skipped: SkippedBreakdown;
  projectName: string;
}

export async function extractScannableFilesFromZip(
  zipFile: File,
): Promise<ZipExtractResult> {
  if (zipFile.size > MAX_ZIP_ARCHIVE_BYTES) {
    throw new Error(
      "That ZIP archive exceeds the 100 MB browser safety limit. Unzip it locally and select the folder instead.",
    );
  }

  const buffer = await zipFile.arrayBuffer();
  const archiveBytes = new Uint8Array(buffer);
  const skipped = createEmptySkipped();
  let entryCount = 0;
  let totalUncompressed = 0;

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(archiveBytes, {
      filter(file) {
        if (file.name.endsWith("/")) {
          return false;
        }
        entryCount += 1;
        if (entryCount > MAX_ZIP_ENTRIES) {
          throw new Error("ZIP archive contains too many entries (over 15,000).");
        }

        const cleanPath = normalizePath(file.name);
        const reason = shouldSkipFileMetadata(cleanPath, file.originalSize);
        if (reason) {
          incrementSkipped(skipped, reason);
          return false;
        }

        totalUncompressed += file.originalSize;
        if (totalUncompressed > MAX_ZIP_UNCOMPRESSED_BYTES) {
          throw new Error(
            "ZIP uncompressed contents exceed the 150 MB browser safety limit.",
          );
        }

        return true;
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("browser safety limit")) {
      throw error;
    }
    if (error instanceof Error && error.message.includes("too many entries")) {
      throw error;
    }
    throw new Error(
      "Could not read that ZIP file. Make sure it is a valid, unencrypted .zip archive.",
      { cause: error },
    );
  }

  const decoder = new TextDecoder("utf-8", { fatal: false });
  const files: ScannableFile[] = [];

  for (const [entryPath, bytes] of Object.entries(entries)) {
    const cleanPath = normalizePath(entryPath);
    if (bytes.byteLength > SAFE_MAX_FILE_BYTES) {
      incrementSkipped(skipped, "tooLarge");
      continue;
    }
    if (isBinaryContent(bytes)) {
      incrementSkipped(skipped, "binary");
      continue;
    }
    files.push({
      path: cleanPath,
      content: decoder.decode(bytes),
      size: bytes.byteLength,
    });
  }

  return {
    files,
    skipped,
    projectName: zipFile.name,
  };
}
