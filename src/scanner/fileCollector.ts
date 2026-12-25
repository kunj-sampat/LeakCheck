import {
  createEmptySkipped,
  incrementSkipped,
  isIgnoredDirectoryName,
  normalizePath,
} from "./filters";
import type { ScannableFile, SkippedBreakdown } from "./types";
import { extractScannableFilesFromZip } from "./zipReader";

export interface CollectedFilesResult {
  files: ScannableFile[];
  skipped: SkippedBreakdown;
  projectName: string;
}

interface FileSystemEntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
}

interface FileSystemFileEntryLike extends FileSystemEntryLike {
  file: (
    successCallback: (file: File) => void,
    errorCallback?: (error: DOMException) => void,
  ) => void;
}

interface FileSystemDirectoryReaderLike {
  readEntries: (
    successCallback: (entries: FileSystemEntryLike[]) => void,
    errorCallback?: (error: DOMException) => void,
  ) => void;
}

interface FileSystemDirectoryEntryLike extends FileSystemEntryLike {
  createReader: () => FileSystemDirectoryReaderLike;
}

function readAllDirectoryEntries(
  dirEntry: FileSystemDirectoryEntryLike,
): Promise<FileSystemEntryLike[]> {
  return new Promise((resolve, reject) => {
    const reader = dirEntry.createReader();
    const allEntries: FileSystemEntryLike[] = [];

    const readBatch = () => {
      reader.readEntries(
        (batch) => {
          if (batch.length === 0) {
            resolve(allEntries);
            return;
          }
          allEntries.push(...batch);
          readBatch();
        },
        (err) => reject(err),
      );
    };

    readBatch();
  });
}

function getFileFromEntry(fileEntry: FileSystemFileEntryLike): Promise<File> {
  return new Promise((resolve, reject) => {
    fileEntry.file(resolve, reject);
  });
}

async function traverseEntry(
  entry: FileSystemEntryLike,
  prefix: string,
  files: ScannableFile[],
  skipped: SkippedBreakdown,
): Promise<void> {
  const currentPath = prefix ? `${prefix}/${entry.name}` : entry.name;

  if (entry.isDirectory) {
    if (isIgnoredDirectoryName(entry.name)) {
      incrementSkipped(skipped, "ignoredDir");
      return;
    }

    const dirEntry = entry as FileSystemDirectoryEntryLike;
    const children = await readAllDirectoryEntries(dirEntry);
    for (const child of children) {
      await traverseEntry(child, currentPath, files, skipped);
    }
    return;
  }

  if (entry.isFile) {
    try {
      const file = await getFileFromEntry(entry as FileSystemFileEntryLike);
      files.push({
        path: normalizePath(currentPath),
        file,
        size: file.size,
      });
    } catch {
      incrementSkipped(skipped, "unreadable");
    }
  }
}

export async function collectFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<CollectedFilesResult> {
  const droppedFiles = Array.from(dataTransfer.files ?? []);
  if (
    droppedFiles.length === 1 &&
    droppedFiles[0].name.toLowerCase().endsWith(".zip")
  ) {
    return extractScannableFilesFromZip(droppedFiles[0]);
  }

  const files: ScannableFile[] = [];
  const skipped = createEmptySkipped();

  const items = Array.from(dataTransfer.items ?? []);
  const entries = items
    .map((item) => {
      const withEntry = item as unknown as {
        webkitGetAsEntry?: () => FileSystemEntryLike | null;
      };
      return typeof withEntry.webkitGetAsEntry === "function"
        ? withEntry.webkitGetAsEntry()
        : null;
    })
    .filter((entry): entry is FileSystemEntryLike => entry !== null);

  if (entries.length > 0) {
    for (const entry of entries) {
      await traverseEntry(entry, "", files, skipped);
    }
    const projectName =
      entries.length === 1 && entries[0].isDirectory
        ? entries[0].name
        : "Dropped files";
    return { files, skipped, projectName };
  }

  for (const file of droppedFiles) {
    const relative =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    files.push({
      path: normalizePath(relative),
      file,
      size: file.size,
    });
  }

  return {
    files,
    skipped,
    projectName: droppedFiles.length === 1 ? droppedFiles[0].name : "Dropped files",
  };
}

export async function collectFromFileList(
  fileList: FileList,
): Promise<CollectedFilesResult> {
  const list = Array.from(fileList);
  if (list.length === 1 && list[0].name.toLowerCase().endsWith(".zip")) {
    return extractScannableFilesFromZip(list[0]);
  }

  const files: ScannableFile[] = [];
  const skipped = createEmptySkipped();

  let rootFolderName = list.length === 1 ? list[0].name : "Selected files";
  if (list.length > 0) {
    const firstPath =
      (list[0] as File & { webkitRelativePath?: string }).webkitRelativePath || "";
    const topDir = firstPath.split("/")[0];
    if (topDir) {
      rootFolderName = topDir;
    }
  }

  for (const file of list) {
    const relative =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    files.push({
      path: normalizePath(relative),
      file,
      size: file.size,
    });
  }

  return {
    files,
    skipped,
    projectName: rootFolderName,
  };
}
