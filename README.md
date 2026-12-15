# Signature email local

Comment fonctionne l'outil : [article en français](https://www.custom-digital-services.com/blog/signature-email-html-outlook-gmail/?utm_source=github&utm_medium=readme&utm_campaign=signature-email-local) · How it works: [English article](https://www.custom-digital-services.com/en-us/blog/signature-email-html-outlook-gmail/?utm_source=github&utm_medium=readme&utm_campaign=signature-email-local)

Create professional **HTML email signatures** 100% in your browser. No upload, no
server, no tracking. Your data never leaves your device.

Part of the [Custom Digital Services](https://www.custom-digital-services.com) free
tools suite. Deployed at `/outils/signature-email/`.

## Enregistrement et images

Le navigateur enregistre la signature localement. Si l’enregistrement échoue,
un avertissement reste visible jusqu’à la prochaine sauvegarde réussie.
L’éditeur enregistre la photo importée dans son format d’origine et recadre une
copie pour l’aperçu et l’export. Les logos gardent leurs proportions.
Le recadrage d’un GIF, WebP, PNG ou AVIF rectangulaire supprime son animation.
Outlook 2016 pour Windows ne prend pas en charge les images intégrées en base64.

Pour les photos hébergées, l’éditeur ajoute les commentaires VML destinés à
Outlook classique après filtrage du HTML par DOMPurify. Il utilise les attributs
de l’image filtrée. Les messageries qui ignorent le recadrage CSS peuvent
afficher la photo hébergée dans ses proportions d’origine.

## Features

- **20 templates** across 6 categories (classic, modern, minimal, creative,
  corporate, compact) — with/without photo, logo, social badges, CTA button,
  legal disclaimer.
- **Full editor**: identity, contact, address, six social networks, tagline,
  GDPR disclaimer, call-to-action.
- **Logo & photo** can use a hosted HTTPS URL or an embedded file. Outlook 2016
  for Windows does not support embedded base64 images. Gmail may remove them.
  The editor saves the original photo and center-crops a copy for preview and
  export. Cropping a rectangular GIF, WebP, PNG or AVIF removes its animation.
  Logos keep their aspect ratio. Clients that ignore CSS cropping may show
  hosted photos in their original proportions.
- **Style controls**: accent / text / muted / link colors, web-safe font, size.
- **Live preview** rendered in a sandboxed iframe, with a light/dark background
  toggle to check dark-mode rendering.
- **Rich copy** (`text/html` clipboard, so Gmail re-hosts inlined images) +
  **copy HTML source** + **download .html**.
- **Gmail character counter** with a warning before the 10 000-character
  truncation limit.
- **Install guides** for Gmail, classic Outlook, new Outlook / Web, Apple Mail
  (its two workarounds), and Thunderbird.
- **Bilingual** FR / EN, **offline PWA**. The browser saves edits locally.
  If saving fails, a warning stays visible until the next successful save.

## Email client compatibility

Email signatures are built the way email clients actually render: `<table>` layout,
100% inline CSS, web-safe fonts, explicit photo dimensions and logo widths, and the
`mso-table-lspace/rspace` hacks for Outlook's Word engine. DOMPurify filters
template HTML using an allowlist of tags and attributes. For hosted photos,
the editor adds VML conditional comments for classic Outlook after this filtering,
using the sanitized image attributes. Preview, copy and download share this HTML.

## Stack

Vite 7 · React 19 · TypeScript (strict) · DOMPurify · Vitest · Playwright ·
vite-plugin-pwa. No backend. Strict CSP (`connect-src 'self'` — the browser itself
blocks any network call).

## Development

```bash
npm install
npm run dev            # dev server
npm run build          # type-check + production build
npm run test           # Vitest unit tests
npm run test:e2e       # Playwright E2E against the production build
npm run lint           # ESLint (strict, type-checked)
npm run check:licenses # fail on any non-permissive dependency license
```

## Privacy

Everything runs client-side. There is no analytics, no upload, and no external
request at runtime. The only images that leave your machine are the ones you
choose to reference by public URL.

## License

[MIT](./LICENSE) — © 2026 Kevin Tomas, Custom Digital Services.

## About

Built and maintained by [Kevin Tomas](https://www.custom-digital-services.com/?utm_source=github&utm_medium=readme&utm_campaign=signature-email-local), freelance Power Platform and Microsoft AI consultant (Custom Digital Services).
Try it online: [www.custom-digital-services.com/outils/signature-email](https://www.custom-digital-services.com/outils/signature-email/?utm_source=github&utm_medium=readme&utm_campaign=signature-email-local). More free tools: [www.custom-digital-services.com/outils](https://www.custom-digital-services.com/outils/?utm_source=github&utm_medium=readme&utm_campaign=signature-email-local)
