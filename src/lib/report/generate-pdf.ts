import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ScanResult } from "../types";

const LEFT = 14;
const RIGHT_MARGIN = 14;
const LINE_HEIGHT = 5;
const BOTTOM_MARGIN = 20;

function contentWidth(doc: jsPDF): number {
  return doc.internal.pageSize.getWidth() - LEFT - RIGHT_MARGIN;
}

function addSectionTitle(doc: jsPDF, title: string, y: number): number {
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(title, LEFT, y);
  return y + 8;
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - BOTTOM_MARGIN) {
    doc.addPage();
    return 20;
  }
  return y;
}

/** Draw wrapped text and return the next Y position. */
function writeWrapped(
  doc: jsPDF,
  text: string,
  y: number,
  options?: { fontStyle?: "normal" | "bold"; fontSize?: number; x?: number },
): number {
  const x = options?.x ?? LEFT;
  const maxWidth = doc.internal.pageSize.getWidth() - x - RIGHT_MARGIN;
  const fontSize = options?.fontSize ?? 10;
  const fontStyle = options?.fontStyle ?? "normal";

  doc.setFontSize(fontSize);
  doc.setFont("helvetica", fontStyle);

  const lines: string[] = doc.splitTextToSize(text || "", maxWidth);
  const pageHeight = doc.internal.pageSize.getHeight();

  for (const line of lines) {
    if (y + LINE_HEIGHT > pageHeight - BOTTOM_MARGIN) {
      doc.addPage();
      y = 20;
      doc.setFontSize(fontSize);
      doc.setFont("helvetica", fontStyle);
    }
    doc.text(line, x, y);
    y += LINE_HEIGHT;
  }

  return y;
}

export function generatePdfReport(result: ScanResult): Uint8Array {
  const doc = new jsPDF();
  const width = contentWidth(doc);
  let y = 20;

  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("UI Test Generator Report", LEFT, y);
  y += 12;

  y = writeWrapped(doc, `URL: ${result.url}`, y, { fontSize: 11 });
  y += 1;
  y = writeWrapped(doc, `Page title: ${result.pageTitle}`, y, { fontSize: 11 });
  y += 1;
  y = writeWrapped(
    doc,
    `Scanned: ${new Date(result.scannedAt).toLocaleString()}`,
    y,
    { fontSize: 11 },
  );
  y += 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Summary", LEFT, y);
  y += 6;
  y = writeWrapped(doc, `Total issues: ${result.summary.totalIssues}`, y, {
    fontSize: 11,
  });
  y += 1;
  y = writeWrapped(
    doc,
    `Critical: ${result.summary.bySeverity.critical} | Serious: ${result.summary.bySeverity.serious} | Moderate: ${result.summary.bySeverity.moderate} | Minor: ${result.summary.bySeverity.minor}`,
    y,
    { fontSize: 11 },
  );
  y += 6;

  y = addSectionTitle(doc, "Performance", y);
  y = writeWrapped(
    doc,
    `DOMContentLoaded: ${result.loadTime.domContentLoaded} ms`,
    y,
    { fontSize: 11 },
  );
  y += 1;
  y = writeWrapped(doc, `Full load: ${result.loadTime.load} ms`, y, {
    fontSize: 11,
  });
  y += 6;

  if (result.issues.accessibility.length > 0) {
    y = ensureSpace(doc, y, 40);
    y = addSectionTitle(doc, "Accessibility Violations", y);
    autoTable(doc, {
      startY: y,
      head: [["Rule", "Severity", "Description", "Selector"]],
      body: result.issues.accessibility.map((issue) => [
        issue.rule,
        issue.severity,
        issue.description,
        issue.selector ?? "",
      ]),
      styles: { fontSize: 8, overflow: "linebreak", cellWidth: "wrap" },
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 22 },
        2: { cellWidth: "auto" },
        3: { cellWidth: 40 },
      },
      headStyles: { fillColor: [30, 30, 30] },
      margin: { left: LEFT, right: RIGHT_MARGIN },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  if (result.issues.usability.length > 0) {
    y = ensureSpace(doc, y, 40);
    y = addSectionTitle(doc, "Usability Issues", y);
    autoTable(doc, {
      startY: y,
      head: [["Rule", "Severity", "Description", "Selector"]],
      body: result.issues.usability.map((issue) => [
        issue.rule,
        issue.severity,
        issue.description,
        issue.selector ?? "",
      ]),
      styles: { fontSize: 8, overflow: "linebreak", cellWidth: "wrap" },
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 22 },
        2: { cellWidth: "auto" },
        3: { cellWidth: 40 },
      },
      headStyles: { fillColor: [30, 30, 30] },
      margin: { left: LEFT, right: RIGHT_MARGIN },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  if (result.issues.brokenLinks.length > 0) {
    y = ensureSpace(doc, y, 40);
    y = addSectionTitle(doc, "Broken Links", y);
    autoTable(doc, {
      startY: y,
      head: [["URL", "Reason"]],
      body: result.issues.brokenLinks.map((issue) => [issue.url, issue.brokenReason]),
      styles: { fontSize: 8, overflow: "linebreak", cellWidth: "wrap" },
      columnStyles: {
        0: { cellWidth: width * 0.7 },
        1: { cellWidth: width * 0.3 },
      },
      headStyles: { fillColor: [30, 30, 30] },
      margin: { left: LEFT, right: RIGHT_MARGIN },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  if (result.gemini?.explanations.length) {
    y = ensureSpace(doc, y, 30);
    y = addSectionTitle(doc, "Plain-English Explanations", y);

    for (const explanation of result.gemini.explanations) {
      y = ensureSpace(doc, y, 20);
      y = writeWrapped(doc, `Issue ${explanation.issueId}`, y, {
        fontStyle: "bold",
        fontSize: 10,
      });
      y += 1;
      y = writeWrapped(doc, explanation.plainEnglish, y, { fontSize: 10 });
      y += 1;
      y = writeWrapped(doc, `Impact: ${explanation.userImpact}`, y, {
        fontSize: 10,
      });
      y += 1;
      y = writeWrapped(doc, `Fix: ${explanation.suggestedFix}`, y, {
        fontSize: 10,
      });
      y += 6;
    }
  }

  if (result.gemini?.testScenarios.length) {
    y = ensureSpace(doc, y, 30);
    y = addSectionTitle(doc, "Generated Test Scenarios", y);

    result.gemini.testScenarios.forEach((scenario, index) => {
      y = ensureSpace(doc, y, 20);
      y = writeWrapped(
        doc,
        `${index + 1}. ${scenario.title} (${scenario.priority})`,
        y,
        { fontStyle: "bold", fontSize: 10 },
      );
      y += 1;

      scenario.steps.forEach((step, stepIndex) => {
        y = writeWrapped(doc, `${stepIndex + 1}. ${step}`, y, {
          fontSize: 10,
          x: 18,
        });
        y += 1;
      });

      y = writeWrapped(doc, `Expected: ${scenario.expectedResult}`, y, {
        fontSize: 10,
        x: 18,
      });
      y += 6;
    });
  }

  return new Uint8Array(doc.output("arraybuffer"));
}
