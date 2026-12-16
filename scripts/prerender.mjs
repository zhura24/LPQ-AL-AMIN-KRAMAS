/**
 * Post-build SEO prerender.
 *
 * The app is a client-side SPA. Vite emits one `dist/index.html`; Google can
 * render it, but social scrapers, Bing, and no-JS crawlers see only the shell.
 * This script clones the built shell into one real HTML file per public route
 * (`dist/berita.html`, ...) with that route's title, description, canonical,
 * Open Graph tags, and breadcrumb JSON-LD baked in.
 *
 * `cleanUrls: true` in firebase.json makes `/berita` serve `dist/berita.html`,
 * so every route is a distinct, indexable URL with the same client app inside.
 *
 * Run automatically after `vite build` (see package.json "build").
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const distDir = path.join(root, 'dist');

const routes = await import(
  pathToFileURL(path.join(root, 'src/lib/routes.ts')).href
).catch((error) => {
  console.error('[prerender] cannot load src/lib/routes.ts:', error.message);
  process.exit(1);
});

const { PAGE_PATHS, PAGE_META, PAGE_LABELS, PAGE_PRELOAD_IMAGE, SITE_URL } =
  routes;

const PUBLIC_PAGES = ['beranda', 'tentang', 'program', 'berita', 'pendaftaran', 'kontak'];
// Admin is emitted too, but as a noindex shell so the hosted /admin URL is
// never indexed even though the SPA rewrite would otherwise serve index.html.
const ALL_PAGES = [...PUBLIC_PAGES, 'admin'];

const escapeAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function setTitle(html, title) {
  const next = `<title>${escapeAttr(title)}</title>`;
  return /<title>[\s\S]*?<\/title>/.test(html)
    ? html.replace(/<title>[\s\S]*?<\/title>/, next)
    : html.replace('</head>', `  ${next}\n  </head>`);
}

function setMeta(html, attr, key, content) {
  const escaped = escapeAttr(content);
  const re = new RegExp(`<meta ${attr}="${key}" content="[^"]*"\\s*/?>`);
  const tag = `<meta ${attr}="${key}" content="${escaped}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace('</head>', `  ${tag}\n  </head>`);
}

function setPreloadImage(html, href) {
  const re = /<link rel="preload" as="image"[^>]*>/;
  if (!href) return re.test(html) ? html.replace(re, '') : html;
  const tag = `<link rel="preload" as="image" href="${href}" />`;
  return re.test(html)
    ? html.replace(re, tag)
    : html.replace('</head>', `  ${tag}\n  </head>`);
}

function setCanonical(html, href) {
  const tag = `<link rel="canonical" href="${escapeAttr(href)}" />`;
  const re = /<link rel="canonical" href="[^"]*"\s*\/?>/;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
}

function setBreadcrumb(html, page) {
  const canonical =
    PAGE_PATHS[page] === '/' ? `${SITE_URL}/` : `${SITE_URL}${PAGE_PATHS[page]}`;
  const data =
    page === 'beranda'
      ? null
      : {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: PAGE_LABELS.beranda, item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: PAGE_LABELS[page], item: canonical },
          ],
        };

  const re = /<script type="application\/ld\+json" data-route-breadcrumb>[\s\S]*?<\/script>/;
  if (!data) return html.replace(re, '');
  const tag = `<script type="application/ld+json" data-route-breadcrumb>${JSON.stringify(
    data
  )}</script>`;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
}

const shellPath = path.join(distDir, 'index.html');
if (!existsSync(shellPath)) {
  console.error('[prerender] dist/index.html not found — run `vite build` first.');
  process.exit(1);
}
const shell = readFileSync(shellPath, 'utf8');

let written = 0;
for (const page of ALL_PAGES) {
  const meta = PAGE_META[page];
  const routePath = PAGE_PATHS[page];
  const canonical = routePath === '/' ? `${SITE_URL}/` : `${SITE_URL}${routePath}`;

  let html = shell;
  html = setTitle(html, meta.title);
  html = setMeta(html, 'name', 'description', meta.description);
  html = setMeta(
    html,
    'name',
    'robots',
    meta.noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large'
  );
  html = setMeta(html, 'property', 'og:title', meta.title);
  html = setMeta(html, 'property', 'og:description', meta.description);
  html = setMeta(html, 'property', 'og:url', canonical);
  html = setMeta(html, 'name', 'twitter:title', meta.title);
  html = setMeta(html, 'name', 'twitter:description', meta.description);
  html = setCanonical(html, canonical);
  html = setPreloadImage(html, PAGE_PRELOAD_IMAGE[page]);
  html = meta.noindex ? html.replace(/<script type="application\/ld\+json" data-route-breadcrumb>[\s\S]*?<\/script>/, '') : setBreadcrumb(html, page);

  if (routePath === '/') {
    writeFileSync(shellPath, html);
    continue;
  }

  const slug = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  writeFileSync(path.join(distDir, `${slug}.html`), html);
  written += 1;
}

console.log(`[prerender] wrote ${written} route HTML files + canonical home shell.`);
