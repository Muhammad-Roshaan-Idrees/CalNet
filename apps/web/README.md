# CalNet Website (calnet.tech)

The public website: what CalNet is, and where to download it. Static, fast, no tracking.

| Concern | Choice |
| --- | --- |
| Framework | [Astro](https://astro.build) (static HTML, a few kB of JavaScript) |
| Styling | Tailwind CSS v4, the same colours and fonts as the app (Manrope + DM Sans) |
| Images | Optimised at build time (`astro:assets`, WebP) |
| SEO | Canonical URLs, Open Graph image, sitemap, robots.txt, JSON-LD (app, FAQ, organisation) |
| Security | Strict Content-Security-Policy and security headers (`vercel.json`, `public/_headers`) |

## Run

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # type-check + build to dist/
npm run preview    # serve the production build
```

## Structure

```
public/            favicon, touch icon, og-image.png, robots.txt, _headers
src/
  assets/          logo, mark, photos (optimised at build)
  components/      Header, Footer, Button, DownloadButtons, Icon
    home/          home page sections
    phone/         HTML recreations of app screens for the phone mock-ups
  data/            site.ts (name, emails), release.ts (download info), faq.ts
  layouts/         Layout (SEO, header, footer), LegalLayout
  pages/           index, download, privacy, terms, 404
  scripts/site.ts  header, mobile menu, feature tabs, scroll reveals
  styles/          global.css (design tokens)
```

## Publishing a new app version

Until the admin panel's Releases page exists, edit `src/data/release.ts`:

1. Set `version`, `releasedAt`, `sizeMb` and `notes`.
2. Set `apkUrl` to the direct `.apk` link (e.g. a GitHub Release asset). The download buttons switch from
   "Coming soon" to "Download" automatically.
3. When the app is on Google Play, set `playStoreUrl`.
4. Commit and push; the host redeploys.

Deployment: see [docs/website-deploy.md](../../docs/website-deploy.md).
