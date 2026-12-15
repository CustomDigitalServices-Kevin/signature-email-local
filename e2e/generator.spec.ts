import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { MESSAGES } from "../src/i18n/messages";

// The UI locale is chosen from navigator.language by LocaleProvider. Pin the
// browser locale so every label assertion is deterministic (English here).
test.use({ locale: "en-US" });

const M = MESSAGES.en;
const PREVIEW = '[data-testid="preview-frame"]';

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("loads with the app title and 20 template cards", async ({ page }) => {
  await expect(page.getByText(M.appTitle)).toBeVisible();
  await expect(page.getByTestId("template-card")).toHaveCount(20);
});

test("typing the full name reflects in the preview iframe", async ({ page }) => {
  const name = "Ada Lovelace E2E";
  await page.locator("#f-fullName").fill(name);
  await expect(page.frameLocator(PREVIEW).locator("body")).toContainText(name);
});

test("selecting another template changes the preview", async ({ page }) => {
  await page.locator("#f-fullName").fill("Template Switch");
  const preview = page.frameLocator(PREVIEW);
  await expect(preview.locator("body")).toContainText("Template Switch");
  const before = await preview.locator("body").innerHTML();

  // The default active template is the first card; pick a different one.
  const target = page.getByTestId("template-card").nth(9);
  await target.click();
  await expect(target).toHaveClass(/is-active/);

  // srcDoc is rebuilt with different markup, so the iframe HTML must differ.
  await expect
    .poll(async () => page.frameLocator(PREVIEW).locator("body").innerHTML())
    .not.toBe(before);
});

test("changing the accent color updates the preview", async ({ page }) => {
  await page.locator("#f-fullName").fill("Accent Test");
  await expect(page.frameLocator(PREVIEW).locator("body")).toContainText("Accent Test");

  // The Style section is collapsed by default; expand it before editing colours.
  const styleSection = page.locator("details", { has: page.locator("#s-accent") });
  await styleSection.locator("summary").click();
  await expect(styleSection).toHaveAttribute("open", "");
  await page.locator("#s-accent").fill("#abcdef");

  // The default template paints an accent rule with bgcolor=<accentColor>.
  await expect
    .poll(async () => (await page.frameLocator(PREVIEW).locator("body").innerHTML()).toLowerCase())
    .toContain("#abcdef");
});

test("character counter is visible and enters the warn state on large content", async ({
  page,
}) => {
  const meter = page.getByTestId("char-meter");
  await expect(meter).toBeVisible();
  await expect(meter).toContainText(M.charsUnit);

  // The name (rendered exactly once by the default template) is the only field
  // we vary, so total length = fixed markup overhead + name length. Measure the
  // overhead with an empty name, then size the name to land deterministically
  // in the warn band [8000, 10000) regardless of the default contact markup.
  const readCount = async (): Promise<number> => {
    const txt = await meter.locator(".char-count").innerText();
    return Number.parseInt(txt.replace(/\D/g, ""), 10);
  };
  await page.locator("#f-fullName").fill("");
  const overhead = await readCount();
  const warnName = 8300 - overhead; // total -> 8300, safely inside the warn band
  await page.locator("#f-fullName").fill("A".repeat(warnName));
  await expect(meter).toHaveClass(/char-warn/);

  // A far larger name pushes total past the 10000 hard limit -> over state.
  await page.locator("#f-fullName").fill("A".repeat(11000));
  await expect(meter).toHaveClass(/char-over/);
});

test("center-crops an imported photo and keeps the original logo", async ({ page }) => {
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 6;
    canvas.height = 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Missing canvas context");
    ctx.fillStyle = "red";
    ctx.fillRect(0, 0, 6, 2);
    ctx.fillStyle = "blue";
    ctx.fillRect(2, 0, 2, 2);
    return canvas.toDataURL();
  });
  const file = {
    name: "wide.png",
    mimeType: "image/png",
    buffer: Buffer.from(png.slice(png.indexOf(",") + 1), "base64"),
  };
  await page.getByText(M.sectionMedia, { exact: true }).click();
  const slots = page.locator("fieldset.media-slot");
  await slots.first().getByRole("button", { name: M.imgModeFile }).click();
  await page.locator("#logo-file").setInputFiles(file);
  const image = page.frameLocator(PREVIEW).locator("img");
  await expect(image).toHaveAttribute("src", png);

  await page.getByRole("option", { name: /Modern Photo Left/ }).click();
  await expect(image).toHaveCount(0);
  await slots.last().getByRole("button", { name: M.imgModeFile }).click();
  await page.locator("#photo-file").setInputFiles(file);
  await expect(image).toHaveAttribute("src", /^data:image\/png/);
  const crop = await image.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Missing canvas context");
    ctx.drawImage(img, 0, 0);
    return [img.naturalWidth, img.naturalHeight, ...ctx.getImageData(0, 0, 2, 1).data];
  });
  expect(crop).toEqual([2, 2, 0, 0, 255, 255, 0, 0, 255, 255]);
});

test("warns before exporting an imported animated AVIF in both languages", async ({ page }) => {
  await page.getByRole("option", { name: /Modern Photo Left/ }).click();
  await page.getByText(M.sectionMedia, { exact: true }).click();
  const photo = page.locator("fieldset.media-slot").last();
  await photo.getByRole("button", { name: M.imgModeFile }).click();
  await page.locator("#photo-file").setInputFiles({
    name: "animated.avif",
    mimeType: "image/avif",
    buffer: await readFile("e2e/animated.avif"),
  });
  const preview = page.locator(".col-preview");
  await expect(preview).toContainText(/AVIF.*removes its animation/);
  await page.getByTestId("lang-fr").click();
  await expect(preview).toContainText(/AVIF.*supprime l’animation/);
});

test("warns before exporting an imported animated PNG in both languages", async ({ page }) => {
  await page.getByRole("option", { name: /Modern Photo Left/ }).click();
  await page.getByText(M.sectionMedia, { exact: true }).click();
  const photo = page.locator("fieldset.media-slot").last();
  await photo.getByRole("button", { name: M.imgModeFile }).click();
  // Two frames, 2 by 1 pixels.
  await page.locator("#photo-file").setInputFiles({
    name: "animated.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAAAAADRSSBWAAAACGFjVEwAAAACAAAAAPONk3AAAAAaZmNUTAAAAAAAAAACAAAAAQAAAAAAAAAAAAEAAgAA9zrnwQAAAAtJREFUeJxj+M8AAAIBAQAyuiuSAAAAGmZjVEwAAAABAAAAAgAAAAEAAAAAAAAAAAABAAIAAGxJDRUAAAAPZmRBVAAAAAJ4nGNg+A8AAQIBAMQfcfcAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  const preview = page.locator(".col-preview");
  await expect(preview).toContainText(/PNG.*removes its animation/);
  await page.getByTestId("lang-fr").click();
  await expect(preview).toContainText(/PNG.*supprime l’animation/);
});

test("warns before exporting a restored animated GIF with the media panel closed", async ({
  page,
}) => {
  // Two frames, 2 by 1 pixels.
  const gif =
    "data:image/gif;base64,R0lGODlhAgABAIAAAP8AAAAA/yH/C05FVFNDQVBFMi4wAwEAAAAh+QQAFAAAACwAAAAAAgABAAACAgQKACH5BAAUAAAALAAAAAACAAEAAAICTAoAOw==";
  await page.evaluate((value) => {
    localStorage.setItem(
      "signature-email-local:data:v1",
      JSON.stringify({ templateId: "modern-photo-left", photo: { kind: "data", value } }),
    );
  }, gif);
  await page.reload();
  await expect(page.getByTestId("download-html")).toBeVisible();
  await expect(page.locator(".col-preview")).toContainText(M.imgAnimationWarning);
  await page.getByTestId("lang-fr").click();
  await expect(page.locator(".col-preview")).toContainText(MESSAGES.fr.imgAnimationWarning);
});

test("stores the original photo when canvas would convert it to PNG", async ({ page }) => {
  // SVG exercises the same PNG encoder fallback as AVIF without a large fixture.
  const buffer = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="8"/>');
  await page.getByRole("option", { name: /Modern Photo Left/ }).click();
  await page.getByText(M.sectionMedia, { exact: true }).click();
  await page
    .locator("fieldset.media-slot")
    .last()
    .getByRole("button", { name: M.imgModeFile })
    .click();
  await page
    .locator("#photo-file")
    .setInputFiles({ name: "wide.svg", mimeType: "image/svg+xml", buffer });
  const image = page.frameLocator(PREVIEW).locator("img");
  await expect(image).toHaveAttribute("src", /^data:image\/png/);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("signature-email-local:data:v1")))
    .toContain(`data:image/svg+xml;base64,${buffer.toString("base64")}`);
  await page.reload();
  await expect(image).toHaveAttribute("src", /^data:image\/png/);
});

test("crops a restored photo in the export without changing the saved image", async ({ page }) => {
  const key = "signature-email-local:data:v1";
  const saved = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 252;
    canvas.height = 84;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Missing canvas context");
    ctx.fillStyle = "blue";
    ctx.fillRect(84, 0, 84, 84);
    return JSON.stringify({
      templateId: "modern-photo-left",
      photo: { kind: "data", value: canvas.toDataURL(), width: 252 },
    });
  });
  await page.addInitScript(
    ({ key, saved }) => {
      if (window === window.top) localStorage.setItem(key, saved);
    },
    { key, saved },
  );
  await page.reload();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByTestId("download-html").click(),
  ]);
  const html = await readFile(await download.path(), "utf8");
  const crop = await page.evaluate(async (html) => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const image = new Image();
    image.src = doc.querySelector("img")?.src ?? "";
    await image.decode();
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) throw new Error("Missing canvas context");
    ctx.drawImage(image, 0, 0);
    return [image.naturalWidth, image.naturalHeight, ...ctx.getImageData(0, 0, 1, 1).data];
  }, html);
  expect(crop).toEqual([84, 84, 0, 0, 255, 255]);
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(saved);
});

test("exports a centered Outlook crop for a hosted rectangular photo", async ({ page }) => {
  const url = "https://placehold.co/252x84.png?a=1&b=2";
  await page.route("https://placehold.co/**", (route) => route.abort());
  await page.getByRole("option", { name: /Modern Photo Left/ }).click();
  await page.getByText(M.sectionMedia, { exact: true }).click();
  await page.locator("fieldset.media-slot").last().getByRole("button", { name: "URL" }).click();
  await page.locator("#photo-url").fill(url);
  await page.locator("#photo-width").evaluate((slider: HTMLInputElement) => {
    slider.valueAsNumber = 252;
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByTestId("download-html").click(),
  ]);
  const html = await readFile(await download.path(), "utf8");
  expect(html).toContain("<!--[if mso]><v:oval");
  expect(html).toContain('style="width:252px;height:252px;"');
  expect(html).toContain('<v:fill type="frame" aspect="atleast" origin="0,0" position="0,0"');
  expect(html).toContain(
    'src="https://placehold.co/252x84.png?a=1&amp;b=2" /></v:oval><![endif]-->',
  );
  expect(html).toMatch(/<!--\[if !mso\]><!--><img [^>]+object-fit:cover;[^>]+><!--<!\[endif\]-->/);
});

test("download produces a signature.html file", async ({ page }) => {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByTestId("download-html").click(),
  ]);
  expect(download.suggestedFilename()).toBe("signature.html");
});

test("copy writes the signature to the clipboard and shows a success toast", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const name = "Copy Target E2E";
  await page.locator("#f-fullName").fill(name);

  await page.getByTestId("copy-signature").click();
  await expect(page.locator(".toast-success")).toBeVisible();

  // The rich copy also writes a text/plain flavour containing the name.
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain(name);
});

test("an XSS payload in a field is neutralized in the preview", async ({ page }) => {
  const marker = "PWNMARKER";
  // Two classic vectors: an onerror image handler and an inline script.
  const payload = `<img src=x onerror="window.__xss=1"><script>window.__xss=1</script>${marker}`;
  await page.locator("#f-fullName").fill(payload);

  const preview = page.frameLocator(PREVIEW);
  // The payload survives only as inert, escaped text (the marker is visible).
  await expect(preview.locator("body")).toContainText(marker);

  // (a) DOMPurify + escaping: no live script node, no element carrying onerror,
  // and no real script/img markup in the sanitized DOM.
  expect(await preview.locator("script").count()).toBe(0);
  expect(await preview.locator("[onerror]").count()).toBe(0);
  const html = (await preview.locator("body").innerHTML()).toLowerCase();
  expect(html).not.toContain("<script");
  expect(html).not.toContain("<img");

  // (b) Defense in depth: the injected script never executed in the top page.
  // Documented cast: window has no typed __xss probe field.
  const flag = await page.evaluate(() => (window as unknown as { __xss?: number }).__xss);
  expect(flag).toBeUndefined();
});

test("the language toggle switches labels between EN and FR", async ({ page }) => {
  await expect(page.getByRole("button", { name: M.reset })).toBeVisible();
  await page.getByTestId("lang-fr").click();
  await expect(page.getByRole("button", { name: MESSAGES.fr.reset })).toBeVisible();
});

test("install guides show the Apple Mail special case", async ({ page }) => {
  await page.getByRole("tab", { name: M.guideAppleMail }).click();
  await expect(page.getByText(/Apple Mail does not allow/)).toBeVisible();
  await expect(page.getByText(/Method A/)).toBeVisible();
});
