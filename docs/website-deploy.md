# Deploying calnet.tech

The website is a static Astro site in `apps/web`. These steps use **Vercel** (free); Netlify and Cloudflare Pages
work the same way (the security headers for them are in `apps/web/public/_headers`).

## 1. Create the project

1. Push the repository to GitHub.
2. On [vercel.com](https://vercel.com) → **Add New → Project** → import the repository.
3. **Root Directory:** `apps/web`. Vercel detects **Astro** automatically.
   - Build command: `npm run build` · Output directory: `dist` (defaults).
4. **Deploy.** You get a preview address like `calnet-web.vercel.app`; open it and check every page.

No environment variables are needed.

## 2. Connect calnet.tech

1. Vercel project → **Settings → Domains** → add `calnet.tech` and `www.calnet.tech`.
2. Set `www.calnet.tech` to **redirect** to `calnet.tech`.
3. At your domain registrar's DNS settings, add the records Vercel shows. Usually:

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | `76.76.21.21` |
| CNAME | `www` | `cname.vercel-dns.com` |

Use the exact values Vercel displays for your project. HTTPS is issued automatically once DNS has propagated
(minutes to a few hours).

> `admin.calnet.tech` will be a **separate** Vercel project (the admin panel, `apps/admin`). Don't add it here.

## 3. After it's live

- Check the security headers at [securityheaders.com](https://securityheaders.com) (expect an A).
- Check the share preview by pasting `https://calnet.tech` into a WhatsApp or LinkedIn message.
- Submit `https://calnet.tech/sitemap-index.xml` in [Google Search Console](https://search.google.com/search-console).
- Create the email addresses used on the site (`hello@`, `support@`, `privacy@calnet.tech`), or change them in
  `apps/web/src/data/site.ts`.

## Updates

Every push to the main branch redeploys automatically. To offer a new APK, edit `apps/web/src/data/release.ts`
(see `apps/web/README.md`).
