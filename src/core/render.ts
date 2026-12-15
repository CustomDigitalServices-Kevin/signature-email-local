// Glue between the template registry, the data and the sanitizer. This is the
// single entry point the UI uses to turn a SignatureData into safe, ready-to-copy
// signature HTML.

import type { SignatureData } from "./types";
import { getTemplate, DEFAULT_TEMPLATE_ID } from "../templates";
import { attr } from "../templates/text";
import { sanitizeSignatureHtml } from "./sanitize";

// Gmail silently truncates any signature longer than this many characters, so
// the UI surfaces a warning as the count approaches it.
export const GMAIL_CHAR_LIMIT = 10_000;
export const GMAIL_CHAR_WARN = 8_000;

// Word-based Outlook needs a VML fill to crop hosted photos. Build the
// conditional comments only from sanitized image attributes, after DOMPurify
// has removed all comments supplied by the template.
function withOutlookPhoto(html: string): string {
  const fragment = document.createElement("template");
  fragment.innerHTML = html;
  const photo = fragment.content.querySelector("img[height]");
  const src = photo?.getAttribute("src");
  const size = photo?.getAttribute("width");
  if (!photo || !src || !/^https?:\/\//i.test(src) || !size || !/^\d+$/.test(size)) return html;

  const oval =
    '<v:oval xmlns:v="urn:schemas-microsoft-com:vml" stroked="false" ' +
    `alt="${attr(photo.getAttribute("alt") ?? "")}" style="width:${size}px;height:${size}px;">` +
    '<v:fill type="frame" aspect="atleast" origin="0,0" position="0,0" ' +
    `src="${attr(src)}" /></v:oval>`;
  photo.before(
    document.createComment(`[if mso]>${oval}<![endif]`),
    document.createComment("[if !mso]><!"),
  );
  photo.after(document.createComment("<![endif]"));
  return fragment.innerHTML;
}

/**
 * Render the active template with the given data, then sanitize the result.
 * The template is looked up by id; an unknown id falls back to the default
 * template. Sanitization always runs — a template never emits trusted HTML.
 */
export function renderSignature(data: SignatureData): string {
  const template = getTemplate(data.templateId) ?? getTemplate(DEFAULT_TEMPLATE_ID);
  if (!template) return "";
  const html = sanitizeSignatureHtml(template.render(data));
  return template.capabilities.photo && data.photo.kind === "url" ? withOutlookPhoto(html) : html;
}

/** Character length of the rendered signature HTML (Gmail's truncation unit). */
export function countSignatureChars(html: string): number {
  return html.length;
}
