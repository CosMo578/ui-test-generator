import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import type { Issue, IssueSeverity } from "../types";

let issueCounter = 0;

function nextId(prefix: string): string {
  issueCounter += 1;
  return `${prefix}-${issueCounter}`;
}

function getSelector($: cheerio.CheerioAPI, el: Element): string {
  const tag = el.tagName?.toLowerCase() ?? "unknown";
  const id = $(el).attr("id");
  if (id) return `${tag}#${id}`;

  const classes = ($(el).attr("class") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join(".");
  if (classes) return `${tag}.${classes}`;

  return tag;
}

function getElementSnippet($: cheerio.CheerioAPI, el: Element): string {
  const html = $.html(el) ?? "";
  return html.length > 120 ? `${html.slice(0, 117)}...` : html;
}

function hasAccessibleLabel(
  $: cheerio.CheerioAPI,
  el: Element,
): boolean {
  const $el = $(el);
  const id = $el.attr("id");

  if ($el.attr("aria-label")?.trim()) return true;
  if ($el.attr("aria-labelledby")?.trim()) return true;
  if ($el.attr("title")?.trim()) return true;

  if (id) {
    const labelFor = $(`label[for="${id}"]`);
    if (labelFor.length > 0 && labelFor.text().trim()) return true;
  }

  const wrappingLabel = $el.closest("label");
  if (wrappingLabel.length > 0 && wrappingLabel.text().trim()) return true;

  return false;
}

function hasButtonText($: cheerio.CheerioAPI, el: Element): boolean {
  const $el = $(el);
  const tag = el.tagName?.toLowerCase();

  if ($el.attr("aria-label")?.trim()) return true;
  if ($el.attr("aria-labelledby")?.trim()) return true;
  if ($el.attr("title")?.trim()) return true;

  if (tag === "input") {
    const type = ($el.attr("type") ?? "submit").toLowerCase();
    if (type === "image") {
      return Boolean($el.attr("alt")?.trim());
    }
    return Boolean($el.attr("value")?.trim());
  }

  return Boolean($el.text().trim());
}

export function runCheerioChecks(html: string): { issues: Issue[]; pageTitle: string } {
  issueCounter = 0;
  const $ = cheerio.load(html);
  const issues: Issue[] = [];
  const pageTitle = $("title").first().text().trim() || "Untitled page";

  $("img").each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") {
      issues.push({
        id: nextId("usability"),
        category: "usability",
        rule: "missing-alt",
        description: "Image is missing alternative text",
        selector: getSelector($, el),
        element: getElementSnippet($, el),
        severity: "serious" satisfies IssueSeverity,
      });
    }
  });

  $("input, select, textarea").each((_, el) => {
    const tag = el.tagName?.toLowerCase();
    const type = ($(el).attr("type") ?? "").toLowerCase();

    if (tag === "input" && ["hidden", "submit", "button", "reset", "image"].includes(type)) {
      return;
    }

    if (!hasAccessibleLabel($, el)) {
      issues.push({
        id: nextId("usability"),
        category: "usability",
        rule: "unlabelled-input",
        description: "Form control has no associated label",
        selector: getSelector($, el),
        element: getElementSnippet($, el),
        severity: "serious" satisfies IssueSeverity,
      });
    }
  });

  $("button, input[type='submit'], input[type='button'], input[type='reset']").each((_, el) => {
    if (!hasButtonText($, el)) {
      issues.push({
        id: nextId("usability"),
        category: "usability",
        rule: "button-no-text",
        description: "Button has no visible or accessible text",
        selector: getSelector($, el),
        element: getElementSnippet($, el),
        severity: "moderate" satisfies IssueSeverity,
      });
    }
  });

  return { issues, pageTitle };
}
