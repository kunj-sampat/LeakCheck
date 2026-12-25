import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  buildJsonReport,
  buildMarkdownReport,
  buildPdfReportBytes,
} from "../exportReport";
import { scanFileContent } from "../rules";
import { createEmptySkipped } from "../filters";
import { extractScannableFilesFromZip } from "../zipReader";

const join = (...parts: string[]) => parts.join("");

describe("ZIP archive extraction", () => {
  it("extracts text files while skipping node_modules and binaries", async () => {
    const fakeKey = join("AKIA", "FAKE000000001234");
    const zipBytes = zipSync({
      "my-app/src/index.ts": strToU8(`export const k = "${fakeKey}";\n`),
      "my-app/node_modules/pkg/index.js": strToU8("// ignored\n"),
      "my-app/assets/logo.png": new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00]),
    });

    const zipFile = new File([new Uint8Array(zipBytes)], "my-app.zip", {
      type: "application/zip",
    });
    // Polyfill arrayBuffer in jsdom if missing
    if (typeof zipFile.arrayBuffer !== "function") {
      Object.defineProperty(zipFile, "arrayBuffer", {
        value: async () => zipBytes.buffer.slice(zipBytes.byteOffset, zipBytes.byteOffset + zipBytes.byteLength),
      });
    }

    const extracted = await extractScannableFilesFromZip(zipFile);
    expect(extracted.projectName).toBe("my-app.zip");
    expect(extracted.files).toHaveLength(1);
    expect(extracted.files[0].path).toBe("my-app/src/index.ts");
    expect(extracted.skipped.ignoredDir).toBe(1);
    expect(extracted.skipped.binary).toBe(1);
  });

  it("throws a friendly error on corrupted ZIP data", async () => {
    const badBytes = new Uint8Array([1, 2, 3, 4, 5]);
    const badFile = new File([badBytes], "broken.zip", { type: "application/zip" });
    if (typeof badFile.arrayBuffer !== "function") {
      Object.defineProperty(badFile, "arrayBuffer", {
        value: async () => badBytes.buffer,
      });
    }

    await expect(extractScannableFilesFromZip(badFile)).rejects.toThrow(
      /valid, unencrypted \.zip archive/i,
    );
  });
});

describe("Masked report exporters (JSON, Markdown, PDF)", () => {
  it("generates JSON, Markdown, and valid PDF reports with only masked secrets", () => {
    const rawSecret = join("AKIA", "FAKE000000001234");
    const findings = scanFileContent("src/aws.ts", `const key = "${rawSecret}";`);
    const stats = {
      filesScanned: 5,
      totalCandidates: 10,
      skipped: { ...createEmptySkipped(), ignoredDir: 5, total: 5 },
      durationMs: 12,
    };
    const payload = {
      projectName: "demo-repo",
      findings,
      stats,
      fixedIds: new Set([findings[0].id]),
      generatedAt: "2026-12-25T12:00:00.000Z",
    };

    const json = buildJsonReport(payload);
    expect(json).toContain("AKIA••••••1234");
    expect(json).not.toContain(rawSecret);

    const md = buildMarkdownReport(payload);
    expect(md).toContain("[x] AWS Access Key");
    expect(md).not.toContain(rawSecret);

    const pdfBytes = buildPdfReportBytes(payload);
    const pdfText = new TextDecoder().decode(pdfBytes);
    expect(pdfText.startsWith("%PDF-1.4")).toBe(true);
    expect(pdfText).toContain("%%EOF");
    expect(pdfText).toContain("LeakCheck Security Report");
    expect(pdfText).not.toContain(rawSecret);
  });
});
