import { describe, expect, it } from "vitest";
import { FONT_STACKS } from "../core/fonts";
import { DEFAULT_SIGNATURE_DATA, loadSignatureData, STORAGE_KEY } from "../core/storage";
import { getPreset, TEMPLATE_PRESETS } from "./presets";
import { TEMPLATES } from "./index";

const HEX = /^#[0-9a-f]{6}$/i;
const STACKS = new Set(FONT_STACKS.map((f) => f.stack));

describe("template presets", () => {
  it("declares a preset for every registered template", () => {
    for (const template of TEMPLATES) {
      expect(TEMPLATE_PRESETS[template.id]).toBeDefined();
    }
  });

  it("has no preset for an unregistered id", () => {
    const ids = new Set(TEMPLATES.map((t) => t.id));
    for (const id of Object.keys(TEMPLATE_PRESETS)) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it("uses valid 6-digit hex colours and a known font stack", () => {
    for (const [id, preset] of Object.entries(TEMPLATE_PRESETS)) {
      for (const color of [
        preset.accentColor,
        preset.textColor,
        preset.mutedColor,
        preset.linkColor,
      ]) {
        expect(color, `${id} colour`).toMatch(HEX);
      }
      expect(STACKS.has(preset.fontFamily), `${id} font`).toBe(true);
      expect(preset.fontSize).toBeGreaterThanOrEqual(11);
      expect(preset.fontSize).toBeLessThanOrEqual(18);
    }
  });

  it("darkens default links while retaining the orange accent and saved colors", () => {
    const preset = getPreset("classic-stacked");
    expect(preset.accentColor).toBe("#ff6b00");
    expect(preset.linkColor).toBe("#c05000");
    expect(DEFAULT_SIGNATURE_DATA.style.linkColor).toBe(preset.linkColor);
    const saved = { ...preset, linkColor: "#ff6b00" };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ style: saved }));
    try {
      expect(loadSignatureData().style).toEqual(saved);
    } finally {
      localStorage.removeItem(STORAGE_KEY);
    }
  });

  it("gives default links at least 4.5 to 1 contrast on white", () => {
    const { linkColor } = getPreset("classic-stacked");
    const channel = (offset: number) => {
      const c = parseInt(linkColor.slice(offset, offset + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
    expect(1.05 / (luminance + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the original link colors of the seven non-default presets", () => {
    const colors = {
      "modern-logo-right": "#0891b2",
      "modern-cta-button": "#059669",
      "modern-tech-dev": "#16a34a",
      "minimal-vcard": "#0d9488",
      "creative-photo-card": "#0ea5e9",
      "creative-freelance": "#ec4899",
      "compact-mobile": "#6366f1",
    };
    for (const [id, color] of Object.entries(colors)) {
      expect(getPreset(id).linkColor, id).toBe(color);
    }
  });

  it("falls back to the default preset for an unknown id", () => {
    expect(getPreset("does-not-exist")).toEqual(getPreset("classic-stacked"));
  });

  it("returns a fresh copy that callers can mutate safely", () => {
    const a = getPreset("modern-tech-dev");
    const b = getPreset("modern-tech-dev");
    expect(a).not.toBe(b);
    a.accentColor = "#000000";
    expect(b.accentColor).not.toBe("#000000");
  });

  it("gives each template a distinct accent (variety check)", () => {
    const accents = Object.values(TEMPLATE_PRESETS).map((p) => p.accentColor.toLowerCase());
    // At least 15 distinct accent colours across the 20 templates.
    expect(new Set(accents).size).toBeGreaterThanOrEqual(15);
  });
});
