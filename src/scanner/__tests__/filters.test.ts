import { describe, expect, it } from "vitest";
import {
  MAX_FILE_SIZE_BYTES,
  hasIgnoredDirectory,
  isBinaryContent,
  isBinaryExtension,
  shouldSkipFileMetadata,
} from "../filters";

describe("scanner filters", () => {
  it("skips node_modules, .git, and common build folders", () => {
    expect(hasIgnoredDirectory("project/node_modules/react/index.js")).toBe(true);
    expect(hasIgnoredDirectory("project/.git/config")).toBe(true);
    expect(hasIgnoredDirectory("project/dist/assets/app.js")).toBe(true);
    expect(hasIgnoredDirectory("project/build/index.html")).toBe(true);
    expect(hasIgnoredDirectory("project/.next/server/app.js")).toBe(true);
    expect(hasIgnoredDirectory("project/.venv/lib/site.py")).toBe(true);
    expect(hasIgnoredDirectory("project/src/components/Button.tsx")).toBe(false);
  });

  it("identifies binary extensions while allowing text/code files", () => {
    expect(isBinaryExtension("assets/logo.png")).toBe(true);
    expect(isBinaryExtension("fonts/inter.woff2")).toBe(true);
    expect(isBinaryExtension("archive/backup.zip")).toBe(true);
    expect(isBinaryExtension("public/leakcheck-logo.svg")).toBe(false);
    expect(isBinaryExtension("src/App.tsx")).toBe(false);
    expect(isBinaryExtension(".env")).toBe(false);
  });

  it("detects binary content via null bytes and control characters", () => {
    const textBytes = new TextEncoder().encode("const key = 'hello world';\n");
    const binaryBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00, 0x0d, 0x0a]);
    expect(isBinaryContent(textBytes)).toBe(false);
    expect(isBinaryContent(binaryBytes)).toBe(true);
  });

  it("skips files larger than 1 MB unless includeLargeFiles is enabled", () => {
    expect(shouldSkipFileMetadata("src/large.json", MAX_FILE_SIZE_BYTES + 1)).toBe("tooLarge");
    expect(shouldSkipFileMetadata("src/large.json", MAX_FILE_SIZE_BYTES + 1, true)).toBeNull();
    expect(shouldSkipFileMetadata("src/exact.json", MAX_FILE_SIZE_BYTES)).toBeNull();
    expect(shouldSkipFileMetadata("node_modules/pkg/index.js", MAX_FILE_SIZE_BYTES + 1, true)).toBe("ignoredDir");
    expect(shouldSkipFileMetadata("assets/banner.jpg", MAX_FILE_SIZE_BYTES + 1, true)).toBe("binary");
  });
});
