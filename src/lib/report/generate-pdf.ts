import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ScanResult } from "../types";

function addSectionTitle(doc: jsPDF, title: string, y: number): number {
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(title, 14, y);
  return y + 8;
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 20) {
    doc.addPage();
    return 20;
  }
  return y;
}

export function generatePdfReport(result: ScanResult): Uint8Array {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("UI Test Generator Report", 14, y);
  y += 12;

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(`URL: ${result.url}`, 14, y);
  y += 6;
  doc.text(`Page title: ${result.pageTitle}`, 14, y);
  y += 6;
  doc.text(`Scanned: ${new Date(result.scannedAt).toLocaleString()}`, 14, y);
  y += 10;

  doc.setFont("helvetica", "bold");
  doc.text("Summary", 14, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.text(`Total issues: ${result.summary.totalIssues}`, 14, y);
  y += 6;
  doc.text(
    `Critical: ${result.summary.bySeverity.critical} | Serious: ${result.summary.bySeverity.serious} | Moderate: ${result.summary.bySeverity.moderate} | Minor: ${result.summary.bySeverity.minor}`,
    14,
    y,
  );
  y += 10;

  y = addSectionTitle(doc, "Performance", y);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(`DOMContentLoaded: ${result.loadTime.domContentLoaded} ms`, 14, y);
  y += 6;
  doc.text(`Full load: ${result.loadTime.load} ms`, 14, y);
  y += 10;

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
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 30, 30] },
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
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 30, 30] },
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
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 30, 30] },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  if (result.gemini?.explanations.length) {
    y = ensureSpace(doc, y, 30);
    y = addSectionTitle(doc, "Plain-English Explanations", y);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    for (const explanation of result.gemini.explanations) {
      y = ensureSpace(doc, y, 24);
      doc.setFont("helvetica", "bold");
      doc.text(`Issue ${explanation.issueId}`, 14, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      const lines = doc.splitTextToSize(explanation.plainEnglish, 180);
      doc.text(lines, 14, y);
      y += lines.length * 5 + 2;
      doc.text(`Impact: ${explanation.userImpact}`, 14, y);
      y += 5;
      doc.text(`Fix: ${explanation.suggestedFix}`, 14, y);
      y += 8;
    }
  }

  if (result.gemini?.testScenarios.length) {
    y = ensureSpace(doc, y, 30);
    y = addSectionTitle(doc, "Generated Test Scenarios", y);
    doc.setFontSize(10);

    result.gemini.testScenarios.forEach((scenario, index) => {
      y = ensureSpace(doc, y, 30);
      doc.setFont("helvetica", "bold");
      doc.text(`${index + 1}. ${scenario.title} (${scenario.priority})`, 14, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      scenario.steps.forEach((step, stepIndex) => {
        y = ensureSpace(doc, y, 8);
        doc.text(`${stepIndex + 1}. ${step}`, 18, y);
        y += 5;
      });
      y = ensureSpace(doc, y, 8);
      doc.text(`Expected: ${scenario.expectedResult}`, 18, y);
      y += 10;
    });
  }

  return new Uint8Array(doc.output("arraybuffer"));
}
