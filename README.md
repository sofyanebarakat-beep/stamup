# Stamup

Digital loyalty card for local shops: the website **https://stamup.app**, the merchant dashboard, the customer
card and the Stamup Business app (Android & iOS).

This repo is the Stamup project. Edit here, commit and push to `main`: GitHub Pages publishes `docs/` to
stamup.app within a minute.

## Layout

| Folder | What it is |
| --- | --- |
| `docs/` | The website served at stamup.app (GitHub Pages, `main` branch, `/docs`). |
| `docs/` landing pages | French at `/`, `/tarifs/`, `/inscription/`; English `/en/digital-loyalty-card/`; Spanish, Italian, German under `/es/`, `/it/`, `/de/`. |
| `docs/loyalty/` | The app: shop login, dashboard (`/loyalty/dashboard/`), super admin (`/loyalty/admin/`), customer card (`/loyalty/card/`). |
| `docs/app-update/` | Live update bundle for the mobile app (`bundle.zip` + `latest.json`). |
| `mobile/stamup-merchant/` | Stamup Business app (Capacitor). See its `PLAY_STORE_GUIDE.md`. |
| `scripts/` | Page tools (below). |
| `test/` | Checks of the app and the SEO files: `npm test`. |

The database, Edge Functions and e-mails are in the shared Supabase project, whose code is in the SbMarketing
repo (`supabase/`).

## Common tasks

- Preview the site: `npm run dev`, then open http://localhost:5173
- After changing a public page: `npm run seo` (updates `docs/sitemap.xml` and the structured data).
- After changing the English landing page: `npm run languages` rebuilds the Spanish, Italian and German pages
  from it (copy in `scripts/loyalty-translations.mjs`; the build stops if a text has no translation).
- After changing `docs/loyalty/` (dashboard or login): `npm run ota` rebuilds the mobile app's live update in
  `docs/app-update/`; commit it with the change so installed apps update.
- E-mail logo: `python3 scripts/build-email-logo.py --font <PlusJakartaSans[wght].ttf>` rebuilds the animated
  Stamup logo (GIF), its Outlook fallback (PNG) and the footer butterfly in `docs/images/stamup-brand/email/`. The
  Email Marketing tool in the SB Marketing admin loads them from stamup.app.
- Android build: pushing changes to `docs/loyalty/` or `mobile/` runs the "Build Stamup Business Android"
  workflow. Signing needs the 4 `ANDROID_*` secrets in this repo's settings (see `PLAY_STORE_GUIDE.md`).

## Blog

- Pages: `/blog/` ("Dernières actualités"), one page per article at `/blog/<slug>/`, an RSS feed at
  `/blog/rss.xml`, and the "Dernières actualités" section near the bottom of the homepage.
- Articles are written in `blog/posts/<slug>.html` (not served). Each starts with `key: value` lines (`title`,
  `seo_title`, `description`, `dek`, `category`, `date`, `image`, `image_alt`, optional `featured: yes`), a `---`
  line, then the article HTML. `<h2 id="…">` headings build the table of contents; `<details>` questions in
  the last section become the FAQ schema.
- After adding or editing a post: `npm run blog` (builds the pages and updates the sitemap).
- Styles: `docs/css/stamup-blog.css`.

## Legal pages and 404

- `/mentions-legales/`, `/confidentialite/` (FR) and `/en/legal-notice/`, `/en/privacy/` (EN; the Spanish,
  Italian and German footers link to these). Texts are in `scripts/build-legal.py`; rebuild with `npm run legal`.
  Update the privacy policy whenever the app collects new data or uses a new provider (e.g. analytics).
- `/terms/` (EN) and `/conditions/` (FR): terms of service. Texts are in `scripts/build-terms.py`; also rebuilt by `npm run legal`.
- `docs/404.html` is built by the same script: a Stamup "page not found" page. It still opens short card links
  (`/carte/<shop>`) and sends the old SB Marketing legal addresses to the new pages.

## SEO

- Indexed: the 5 landing pages, the 2 pricing pages (FR, EN), the blog, the help center and the legal pages. Sign-up, login, dashboard and admin pages are
  `noindex`, and `robots.txt` keeps crawlers out of the app.
- `docs/sitemap.xml` lists only indexable pages, with their language versions (hreflang).
- Structured data (`scripts/seo.py`): every public page carries the Stamup `Organization` node (a brand of
  SB MARKETING SOLUTIONS LTD); the landing pages also describe the app (`SoftwareApplication`, free offer).
- Speed: the landing pages load `docs/css/stamup-base.css` and `docs/carte-fidelite-digitale/css/stamup-landing.css`,
  the used part of the two Webflow stylesheets (the originals stay in the repo). After adding Webflow classes to a
  landing page, check them in these files. Images carry `width`/`height`; scripts at the end of the pages are
  `defer`.
- The old addresses redirect here: `stamup.sbmarketing.fr` (repo `stamup-legacy`) and the former Stamup pages
  on `www.sbmarketing.fr`, which keep customers' saved cards signed in.
