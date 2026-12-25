import type { Finding, ScanStats } from "./types";

export interface ReportPayload {
  projectName: string;
  findings: Finding[];
  stats: ScanStats;
  fixedIds: Set<string>;
  generatedAt?: string;
}

export function buildJsonReport(payload: ReportPayload): string {
  const generatedAt = payload.generatedAt ?? new Date().toISOString();
  const data = {
    tool: "LeakCheck",
    generatedAt,
    project: payload.projectName,
    disclaimer:
      "All secret values are masked. No scanner catches everything; always verify .env and .gitignore before pushing.",
    stats: {
      filesScanned: payload.stats.filesScanned,
      skipped: payload.stats.skipped,
      durationMs: payload.stats.durationMs,
      totalFindings: payload.findings.length,
      markedFixed: payload.findings.filter((f) => payload.fixedIds.has(f.id)).length,
    },
    findings: payload.findings.map((finding) => ({
      id: finding.id,
      ruleId: finding.ruleId,
      ruleName: finding.ruleName,
      severity: finding.severity,
      confidence: finding.confidence,
      filePath: finding.filePath,
      line: finding.line,
      maskedValue: finding.maskedValue,
      linePreview: finding.linePreview,
      fixed: payload.fixedIds.has(finding.id),
      fixSteps: finding.fixSteps,
    })),
  };
  return JSON.stringify(data, null, 2);
}

export function buildMarkdownReport(payload: ReportPayload): string {
  const generatedAt = payload.generatedAt ?? new Date().toISOString();
  const fixedCount = payload.findings.filter((f) => payload.fixedIds.has(f.id)).length;
  const openCount = payload.findings.length - fixedCount;

  const lines: string[] = [
    `# LeakCheck Security Report — \`${payload.projectName}\``,
    "",
    `- **Generated:** ${generatedAt}`,
    `- **Files scanned:** ${payload.stats.filesScanned}`,
    `- **Files skipped:** ${payload.stats.skipped.total} (ignored folders: ${payload.stats.skipped.ignoredDir}, gitignored .env: ${payload.stats.skipped.gitignoredEnv}, binary: ${payload.stats.skipped.binary}, oversized: ${payload.stats.skipped.tooLarge})`,
    `- **Findings:** ${payload.findings.length} total (${openCount} open, ${fixedCount} marked fixed)`,
    "",
    "> **Reminder:** If any secret was already pushed to GitHub, deleting it from the file is not enough—revoke and replace the key at its provider. No scanner catches everything.",
    "",
  ];

  if (payload.findings.length === 0) {
    lines.push("## Result", "", "No common secrets detected.");
    return lines.join("\n");
  }

  lines.push("## Findings", "");
  for (const finding of payload.findings) {
    const check = payload.fixedIds.has(finding.id) ? "x" : " ";
    lines.push(
      `### [${check}] ${finding.ruleName} (\`${finding.severity.toUpperCase()}\`, ${finding.confidence} confidence)`,
      "",
      `- **Location:** \`${finding.filePath}:${finding.line}\``,
      `- **Masked value:** \`${finding.maskedValue}\``,
      `- **Preview:** \`${finding.linePreview}\``,
      "- **Fix steps:**",
      ...finding.fixSteps.map((step, i) => `  ${i + 1}. ${step}`),
      "",
    );
  }

  return lines.join("\n");
}

function escapePdfText(input: string): string {
  // Normalize non-ASCII symbols (like bullet masks) to ASCII-safe equivalents for Type1 Helvetica
  const ascii = input
    .replace(/•/g, "*")
    .replace(/—|–/g, "-")
    .replace(/[^\x20-\x7E]/g, "?");
  return ascii
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      out.push(current);
      current = word;
    }
  }
  if (current) out.push(current);
  return out.length > 0 ? out : [""];
}

/**
 * Pure TypeScript client-side PDF 1.4 generator using built-in Helvetica font.
 * Keeps PDF export 100% offline with zero network calls or heavy dependencies.
 */
export function buildPdfReportBytes(payload: ReportPayload): Uint8Array {
  const generatedAt = payload.generatedAt ?? new Date().toISOString();
  const reportLines: Array<{ text: string; bold?: boolean; size?: number }> = [
    { text: `LeakCheck Security Report - ${payload.projectName}`, bold: true, size: 15 },
    { text: `Generated: ${generatedAt}`, size: 9 },
    {
      text: `Files scanned: ${payload.stats.filesScanned} | Skipped: ${payload.stats.skipped.total} | Findings: ${payload.findings.length}`,
      size: 10,
    },
    {
      text: "Note: Secrets are masked. If any key was already pushed to GitHub, revoke and replace it.",
      size: 9,
    },
    { text: "--------------------------------------------------------------------------------", size: 9 },
  ];

  if (payload.findings.length === 0) {
    reportLines.push({ text: "No common secrets detected. No scanner catches everything.", size: 11 });
  } else {
    for (const finding of payload.findings) {
      const status = payload.fixedIds.has(finding.id) ? "[FIXED]" : "[OPEN]";
      reportLines.push({
        text: `${status} [${finding.severity.toUpperCase()}] ${finding.ruleName} (${finding.confidence} confidence)`,
        bold: true,
        size: 10,
      });
      reportLines.push({
        text: `File: ${finding.filePath}:${finding.line}  |  Masked: ${finding.maskedValue}`,
        size: 9,
      });
      for (const wrapped of wrapText(`Preview: ${finding.linePreview}`, 88)) {
        reportLines.push({ text: wrapped, size: 9 });
      }
      for (let i = 0; i < finding.fixSteps.length; i++) {
        for (const wrapped of wrapText(`  ${i + 1}. ${finding.fixSteps[i]}`, 88)) {
          reportLines.push({ text: wrapped, size: 9 });
        }
      }
      reportLines.push({ text: "", size: 8 });
    }
  }

  // Paginate lines (approx 46 lines per US Letter page)
  const pages: Array<typeof reportLines> = [];
  const linesPerPage = 44;
  for (let i = 0; i < reportLines.length; i += linesPerPage) {
    pages.push(reportLines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) {
    pages.push([]);
  }

  // Build PDF objects:
  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold, then pairs of (Page, ContentStream)
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  for (let p = 0; p < pages.length; p++) {
    const pageObjId = 5 + p * 2;
    const contentObjId = pageObjId + 1;
    pageObjectIds.push(pageObjId);

    const streamLines: string[] = ["BT"];
    let y = 748;
    for (const entry of pages[p]) {
      const font = entry.bold ? "/F2" : "/F1";
      const size = entry.size ?? 10;
      if (entry.text) {
        streamLines.push(`${font} ${size} Tf`);
        streamLines.push(`1 0 0 1 48 ${y} Tm`);
        streamLines.push(`(${escapePdfText(entry.text)}) Tj`);
      }
      y -= size + 5;
    }
    streamLines.push("ET");
    const streamContent = streamLines.join("\n");

    objects[pageObjId] =
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`;
    objects[contentObjId] =
      `${contentObjId} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`;
  }

  objects[1] = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>\nendobj\n`;
  objects[3] = "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";
  objects[4] = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n";

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdf.length;
    pdf += objects[id];
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length}\n`;
  pdf += "0000000000 65535 f \n";
  for (let id = 1; id < objects.length; id++) {
    pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}

export function downloadReport(
  filename: string,
  content: string | Uint8Array,
  mimeType: string,
): void {
  const blobPart: BlobPart =
    typeof content === "string" ? content : new Uint8Array(content);
  const blob = new Blob([blobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
