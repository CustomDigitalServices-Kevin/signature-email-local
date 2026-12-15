import { describe, expect, it } from "vitest";
import type { ImageSource, SignatureStyle, SocialLinks } from "../core/types";
import {
  attr,
  ctaButton,
  displayUrl,
  escapeHtml,
  hasImage,
  img,
  initials,
  logoImg,
  mailtoLink,
  normalizeUrl,
  renderContactTable,
  renderSocialBadges,
  roundPhoto,
  telLink,
} from "./helpers";

const STYLE: SignatureStyle = {
  accentColor: "#ff6b00",
  textColor: "#1a1a1a",
  mutedColor: "#6b7280",
  linkColor: "#0a66c2",
  fontFamily: "Arial, Helvetica, sans-serif",
  fontSize: 13,
};

const EMPTY_SOCIAL: SocialLinks = {
  linkedin: "",
  twitter: "",
  instagram: "",
  github: "",
  facebook: "",
  youtube: "",
};

describe("escapeHtml", () => {
  it("escapes the five HTML-significant characters", () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  });

  it("neutralizes a script injection", () => {
    const out = escapeHtml("<script>alert(1)</script>");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
  });

  it("escapes double quotes inside attribute values", () => {
    expect(attr('" onmouseover="alert(1)')).toBe("&quot; onmouseover=&quot;alert(1)");
  });
});

describe("initials", () => {
  it("takes the first and last word initials", () => {
    expect(initials("Kevin Tomas")).toBe("KT");
  });

  it("uppercases a single name", () => {
    expect(initials("madonna")).toBe("M");
  });

  it("ignores extra whitespace and middle names", () => {
    expect(initials("  Jean  Michel  Dupont ")).toBe("JD");
  });

  it("falls back to ? for an empty name", () => {
    expect(initials("   ")).toBe("?");
  });
});

describe("normalizeUrl / displayUrl", () => {
  it("keeps an https URL untouched", () => {
    expect(normalizeUrl("https://cds.fr")).toBe("https://cds.fr");
  });

  it("prepends https:// to a bare domain", () => {
    expect(normalizeUrl("cds.fr")).toBe("https://cds.fr");
  });

  it("returns empty string for empty input", () => {
    expect(normalizeUrl("   ")).toBe("");
  });

  it("strips scheme and trailing slash for display", () => {
    expect(displayUrl("https://cds.fr/")).toBe("cds.fr");
  });
});

describe("mailtoLink / telLink", () => {
  it("keeps iPhone wait and pause extensions separate from the dialed number", () => {
    expect(telLink("+33123456789;42")).toBe("tel:+33123456789;ext=42");
    expect(telLink("+33123456789,42")).toBe("tel:+33123456789;ext=42");
  });

  it("omits the optional trunk zero after the UK country code", () => {
    expect(telLink("+44 (0)20 3080 0010")).toBe("tel:+442030800010");
    expect(telLink("020 3080 0010")).toBe("tel:02030800010");
  });

  it("omits the French trunk zero while preserving domestic and Italian zeros", () => {
    expect(telLink("+33 (0)1 23 45 67 89")).toBe("tel:+33123456789");
    expect(telLink("01 23 45 67 89")).toBe("tel:0123456789");
    expect(telLink("+39 (0)6 1234 5678")).toBe("tel:+390612345678");
  });

  it("keeps a parenthesized extension out of the dialed number", () => {
    expect(telLink("+33 1 23 45 67 89 (poste 42)")).toBe("tel:+33123456789;ext=42");
    expect(telLink("+1 212 555 0100 (ext. 42)")).toBe("tel:+12125550100;ext=42");
  });

  it("recognizes French and English extension labels in a phone number", () => {
    expect(telLink("+33 1 23 45 67 89 poste 42")).toBe("tel:+33123456789;ext=42");
    expect(telLink("+1 212 555 0100 ext. 42")).toBe("tel:+12125550100;ext=42");
    expect(telLink("+1 212 555 0100 extension 42")).toBe("tel:+12125550100;ext=42");
  });

  it("retains the phone context of local numbers with or without an extension", () => {
    expect(telLink("7042;phone-context=example.com")).toBe("tel:7042;phone-context=example.com");
    expect(telLink("7042;ext=42;phone-context=+1-914-555")).toBe(
      "tel:7042;ext=42;phone-context=+1-914-555",
    );
  });

  it("keeps a phone extension separate from the dialed number", () => {
    expect(telLink("+33123456789;ext=42")).toBe("tel:+33123456789;ext=42");
    expect(telLink("+33 (1) 23 45 67 89;EXT=4-2")).toBe("tel:+33123456789;ext=42");
  });

  it("splits Outlook recipients on unquoted semicolons", () => {
    expect(mailtoLink("alice@example.com; bob@example.com")).toBe(
      "mailto:alice@example.com,bob@example.com",
    );
    expect(mailtoLink('"a;b"@example.com; bob@example.com')).toBe(
      "mailto:%22a%3Bb%22@example.com,bob@example.com",
    );
  });

  it("separates recipients while encoding commas inside quoted mailboxes", () => {
    expect(mailtoLink("support@example.com,ventes@example.com")).toBe(
      "mailto:support@example.com,ventes@example.com",
    );
    expect(mailtoLink('"a,b"@example.com, contact&ventes@example.com')).toBe(
      "mailto:%22a%2Cb%22@example.com,contact%26ventes@example.com",
    );
  });

  it("replaces isolated surrogates in mail links without corrupting valid pairs", () => {
    expect(mailtoLink("\ud800@example.com")).toBe("mailto:%EF%BF%BD@example.com");
    expect(mailtoLink("📧@\udc00.com")).toBe("mailto:%F0%9F%93%A7@%EF%BF%BD.com");
  });

  it("encodes delimiters within the mailbox while preserving its final at sign", () => {
    expect(mailtoLink(' "a@b&c?#%"@example.com ')).toBe(
      "mailto:%22a%40b%26c%3F%23%25%22@example.com",
    );
  });

  it("builds a mailto href", () => {
    expect(mailtoLink("a@b.com")).toBe("mailto:a@b.com");
  });

  it("compacts phone separators into a tel href", () => {
    expect(telLink("+33 6 12 34 56 78")).toBe("tel:+33612345678");
  });
});

describe("hasImage", () => {
  it("is false for a none kind", () => {
    expect(hasImage({ kind: "none", value: "", width: 80 })).toBe(false);
  });

  it("is false for an empty value", () => {
    expect(hasImage({ kind: "url", value: "   ", width: 80 })).toBe(false);
  });

  it("is true for a real url", () => {
    expect(hasImage({ kind: "url", value: "https://x/y.png", width: 80 })).toBe(true);
  });
});

describe("img", () => {
  it("keeps MIME content IDs in URL mode for photos and logos", () => {
    const source: ImageSource = { kind: "url", value: "cid:logo@example.com", width: 96 };
    for (const render of [img, logoImg]) {
      expect(render(source, "Image")).toContain('src="cid:logo@example.com"');
    }
  });

  it("preserves image data URIs stored in URL mode for photos and logos", () => {
    const value = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
    const source: ImageSource = { kind: "url", value, width: 96 };
    for (const render of [img, logoImg]) {
      expect(render(source, "Image")).toContain('src="' + value + '"');
    }
  });

  it("normalizes hosted photo and logo URLs without rewriting embedded images", () => {
    const source: ImageSource = { kind: "url", value: "cdn.example.com/i?a=1&b=2", width: 80 };
    const embedded: ImageSource = { ...source, kind: "data", value: "data:image/png;base64,QQ==" };
    for (const render of [img, logoImg]) {
      expect(render(source, "Image")).toContain('src="https://cdn.example.com/i?a=1&amp;b=2"');
      expect(render(embedded, "Image")).toContain(`src="${embedded.value}"`);
    }
  });

  it("emits explicit width/height and reset styles", () => {
    const source: ImageSource = { kind: "url", value: "https://x/y.png", width: 120 };
    const out = img(source, "Logo", "", 40);
    expect(out).toContain('width="120"');
    expect(out).toContain('height="40"');
    expect(out).toContain("display:block");
    expect(out).toContain('alt="Logo"');
  });

  it("escapes a malicious alt text", () => {
    const source: ImageSource = { kind: "url", value: "https://x/y.png", width: 40 };
    expect(img(source, '"><script>', "")).toContain("&quot;&gt;&lt;script&gt;");
  });
});

describe("renderSocialBadges", () => {
  it("returns empty string when every network is empty", () => {
    expect(renderSocialBadges(EMPTY_SOCIAL, STYLE)).toBe("");
  });

  it("renders only the filled networks in canonical order", () => {
    const social: SocialLinks = {
      ...EMPTY_SOCIAL,
      github: "https://github.com/k",
      linkedin: "https://linkedin.com/in/k",
    };
    const out = renderSocialBadges(social, STYLE);
    expect(out).toContain(">in<");
    expect(out).toContain(">GH<");
    expect(out).not.toContain(">IG<");
    // linkedin ("in") comes before github ("GH") in SOCIAL_NETWORKS order.
    expect(out.indexOf(">in<")).toBeLessThan(out.indexOf(">GH<"));
  });

  it("uses brand colors when requested", () => {
    const social: SocialLinks = { ...EMPTY_SOCIAL, facebook: "https://fb.com/k" };
    expect(renderSocialBadges(social, STYLE, { useBrandColors: true })).toContain("#1877F2");
  });

  it("escapes a javascript URL into an href attribute without executing", () => {
    const social: SocialLinks = { ...EMPTY_SOCIAL, linkedin: 'https://x/"><script>' };
    const out = renderSocialBadges(social, STYLE);
    expect(out).not.toContain('"><script>');
  });
});

describe("roundPhoto", () => {
  it("does not clip hosted portraits when the client strips aspect-ratio", () => {
    const photo: ImageSource = { kind: "url", value: "https://x/600x900.png", width: 56 };
    const html = roundPhoto(photo, "Kevin Tomas", 84, STYLE);
    expect(html).toContain("width:56px;height:auto;");
    expect(html).not.toContain("overflow:hidden");
    expect(html).not.toMatch(/(?:;|")height:56px;/);
  });

  it("preserves hosted photo proportions when square cropping CSS is ignored", () => {
    const photo: ImageSource = { kind: "url", value: "https://x/168x84.png", width: 168 };
    const html = roundPhoto(photo, "Kevin Tomas", 84, STYLE);
    expect(html).toMatch(/<img [^>]*width:168px;height:auto;aspect-ratio:1;object-fit:cover;/);
    expect(html).not.toMatch(/<img [^>]*height:168px;/);
  });

  it("uses the selected photo width for both axes even when the template size differs", () => {
    const photo: ImageSource = { kind: "url", value: "https://x/p.jpg", width: 200 };
    const out = roundPhoto(photo, "Kevin Tomas", 84, STYLE);
    expect(out).toContain('width="200"');
    expect(out).toContain('height="200"');
    expect(out).toContain("width:200px;");
    expect(out).toContain("min-height:200px;");
    expect(out).toContain("object-fit:cover;");
    const embedded: ImageSource = { kind: "data", value: "data:image/png;base64,QQ==", width: 200 };
    expect(roundPhoto(embedded, "Kevin Tomas", 84, STYLE)).toContain("width:200px;height:200px;");
  });

  it("leaves logo height proportional even without inline styles", () => {
    const logo: ImageSource = { kind: "url", value: "https://x/logo.png", width: 200 };
    const out = logoImg(logo, "Company");
    expect(out).toContain('width="200"');
    expect(out).toContain("height:auto;");
    expect(out).not.toContain('height="');
  });

  it("renders an img when a photo is provided", () => {
    const photo: ImageSource = { kind: "url", value: "https://x/p.jpg", width: 80 };
    const out = roundPhoto(photo, "Kevin Tomas", 80, STYLE);
    expect(out).toContain("<img");
    expect(out).toContain("border-radius:50%");
  });

  it("falls back to an initials disc when no photo", () => {
    const photo: ImageSource = { kind: "none", value: "", width: 80 };
    const out = roundPhoto(photo, "Kevin Tomas", 80, STYLE);
    expect(out).not.toContain("<img");
    expect(out).toContain(">KT<");
    expect(out).toContain("border-radius:50%");
  });
});

describe("ctaButton", () => {
  it("encodes mailto recipients in action links without changing escapes or headers", () => {
    expect(ctaButton("Contact", "mailto:contact&ventes@example.com", STYLE)).toContain(
      'href="mailto:contact%26ventes@example.com"',
    );
    const url = "mailto:a%26b@example.com,c&d@example.com?subject=A%20B&body=C%26D";
    expect(ctaButton("Contact", url, STYLE)).toContain(
      'href="mailto:a%26b@example.com,c%26d@example.com?subject=A%20B&amp;body=C%26D"',
    );
  });

  it("renders a table-based button, never a <button>", () => {
    const out = ctaButton("Book a call", "https://cal.com/k", STYLE);
    expect(out).toContain("<table");
    expect(out).not.toContain("<button");
    expect(out).toContain("Book a call");
    expect(out).toContain(STYLE.accentColor);
  });
});

describe("renderContactTable", () => {
  const contact = {
    phone: "+33 1 23 45 67 89",
    mobile: "",
    email: "k@cds.fr",
    website: "cds.fr",
    address: "",
  };

  it("renders only the filled fields", () => {
    const out = renderContactTable(contact, STYLE);
    expect(out).toContain("tel:+33123456789");
    expect(out).toContain("mailto:k@cds.fr");
    expect(out).toContain("cds.fr");
  });

  it("encodes the mail destination and escapes each contact exactly once", () => {
    const out = renderContactTable(
      { ...contact, email: "contact&ventes@example.com", website: "example.com/?a=1&b=2" },
      STYLE,
    );
    expect(out).toContain('href="mailto:contact%26ventes@example.com"');
    expect(out).toContain(">contact&amp;ventes@example.com</a>");
    expect(out).toContain('href="tel:+33123456789"');
    expect(out).toContain('href="https://example.com/?a=1&amp;b=2"');
    expect(out).not.toContain("&amp;amp;");
  });

  it("returns empty string when nothing is set", () => {
    const out = renderContactTable(
      { phone: "", mobile: "", email: "", website: "", address: "" },
      STYLE,
    );
    expect(out).toBe("");
  });

  it("adds prefix labels when requested", () => {
    const out = renderContactTable(contact, STYLE, { labels: true });
    expect(out).toContain("Tel: ");
    expect(out).toContain("Email: ");
  });
});
