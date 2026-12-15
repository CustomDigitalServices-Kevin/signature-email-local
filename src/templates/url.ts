// ============================================================================
// URL / link helpers: mailto, tel, scheme normalization and styled anchors.
// ============================================================================

import { attr, escapeHtml } from "./text";

function encodeMailbox(address: string): string {
  const at = address.lastIndexOf("@");
  if (at < 0) return encodeURIComponent(address);
  const local = encodeURIComponent(address.slice(0, at));
  const domain = encodeURIComponent(address.slice(at + 1));
  return `${local}@${domain}`;
}

/** Split on unquoted commas or Outlook semicolons before encoding each recipient. */
export function mailtoLink(email: string): string {
  // In Unicode mode the range matches lone surrogates, leaving valid pairs intact.
  const value = email.replace(/[\uD800-\uDFFF]/gu, "\uFFFD");
  const recipients: string[] = [];
  let start = 0;
  let quoted = false;
  for (let i = 0; i < value.length; i++) {
    if (quoted && value[i] === "\\") {
      i++;
    } else if (value[i] === '"') {
      quoted = !quoted;
    } else if (!quoted && (value[i] === "," || value[i] === ";")) {
      recipients.push(encodeMailbox(value.slice(start, i).trim()));
      start = i + 1;
    }
  }
  recipients.push(encodeMailbox(value.slice(start).trim()));
  return `mailto:${recipients.join(",")}`;
}

/** Strip visual separators independently from the number and its extension. */
export function telLink(phone: string): string {
  const [number = "", ...parameters] = phone
    .replace(/[,;]\s*(\d+)\s*$/, ";ext=$1")
    .replace(/(?:\s+|\(\s*)(?:poste|ext(?:ension)?\.?|x)\s*:?\s*(?=\d)/i, ";ext=")
    .split(";");
  const compact = number.replace(/^\s*\+(33|44)\s*\(0\)/, "+$1").replace(/[^\d+]/g, "");
  const extension = parameters.find((part) => /^ext=/i.test(part))?.replace(/\D/g, "");
  const context = parameters.find((part) => /^phone-context=/i.test(part));
  const href = extension ? `tel:${compact};ext=${extension}` : `tel:${compact}`;
  return context ? `${href};${context}` : href;
}

/**
 * Ensure a URL carries an explicit scheme so it is treated as absolute by mail
 * clients. Empty input yields an empty string (caller must guard).
 */
export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (trimmed === "") return "";
  if (/^mailto:/i.test(trimmed)) {
    const query = trimmed.indexOf("?");
    const end = query < 0 ? trimmed.length : query;
    // An explicit URI may already contain percent escapes and header fields.
    const recipients = mailtoLink(trimmed.slice(7, end)).replace(/%25([\da-f]{2})/gi, "%$1");
    return recipients + trimmed.slice(end);
  }
  if (/^https?:\/\//i.test(trimmed) || /^tel:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Strip the scheme (and any trailing slash) for a compact display label. */
export function displayUrl(url: string): string {
  return url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
}

/**
 * A styled anchor. `href` and `text` are escaped; `styleValue` is authored
 * inline by the template and trusted.
 */
export function link(href: string, text: string, styleValue: string): string {
  return `<a href="${attr(href)}" style="${styleValue}">${escapeHtml(text)}</a>`;
}
