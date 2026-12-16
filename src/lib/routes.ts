import type { PublicPage } from '../types/tpq';

/**
 * Single source of truth for public URLs, titles and descriptions.
 * Consumed by the app (client navigation + head updates) and by
 * `scripts/prerender.mjs` (static per-route HTML for crawlers).
 */

export const SITE_URL = 'https://lpq-al-amin-kramas.web.app';
export const SITE_NAME = 'LPQ Al Amin Kramas';
export const SITE_OG_IMAGE = `${SITE_URL}/og-image.jpg`;

/**
 * Largest-contentful-paint image per route. The shell is client-rendered, so a
 * hero image is normally only discovered after JS runs; prerendered HTML
 * preloads it instead, which cuts mobile-friendly LCP by a full round trip.
 */
export const PAGE_PRELOAD_IMAGE: Partial<Record<PublicPage, string>> = {
  beranda: '/src/assets/images/tpq_mihrab_sanctuary_1796459736400.webp',
};

export const PAGE_PATHS: Record<PublicPage, string> = {
  beranda: '/',
  tentang: '/profil-lembaga',
  program: '/program-jadwal',
  berita: '/berita',
  pendaftaran: '/pendaftaran',
  kontak: '/kontak',
  admin: '/admin',
};

/** Human label used for breadcrumbs and cross-links. */
export const PAGE_LABELS: Record<PublicPage, string> = {
  beranda: 'Beranda',
  tentang: 'Profil Lembaga',
  program: 'Program & Jadwal',
  berita: 'Berita',
  pendaftaran: 'Pendaftaran',
  kontak: 'Kontak',
  admin: 'Portal Pengurus',
};

export interface PageMeta {
  title: string;
  description: string;
  noindex?: boolean;
}

export const PAGE_META: Record<PublicPage, PageMeta> = {
  beranda: {
    title: "LPQ Al Amin Kramas — Lembaga Pendidikan Al-Qur'an (TKQ, TPQ, TQA)",
    description:
      "Website resmi Lembaga Pendidikan Al-Qur'an (LPQ) Al Amin Kramas di bawah Yayasan Bustanul Ulum Al Mubarak Kramas (TKQ, TPQ, dan TQA), Tembalang, Semarang.",
  },
  tentang: {
    title: 'Profil Lembaga & Sejarah — LPQ Al Amin Kramas, Tembalang Semarang',
    description:
      'Sejarah, visi, misi, dan struktur LPQ Al Amin Kramas sejak 2016: naungan Yayasan Bustanul Ulum Al Mubarak, legalitas Kemenkumham, dan tiga unit resmi Kemenag (TKQ, TPQ, TQA).',
  },
  program: {
    title: 'Program & Jadwal TKQ, TPQ, TQA — LPQ Al Amin Kramas',
    description:
      "Rincian jenjang TKQ (4–6 tahun), TPQ (6–12 tahun), dan TQA (12–17 tahun) dengan Metode Yanbu'a, jadwal belajar, serta kegiatan ekstrakurikuler di LPQ Al Amin Kramas.",
  },
  berita: {
    title: 'Berita & Kegiatan Santri — LPQ Al Amin Kramas',
    description:
      'Kabar terbaru, agenda, dan dokumentasi kegiatan santri TKQ, TPQ, dan TQA Al Amin Kramas, Tembalang, Semarang.',
  },
  pendaftaran: {
    title: 'Pendaftaran Santri Baru & Pendataan — LPQ Al Amin Kramas',
    description:
      'Alur dan syarat pendaftaran santri baru serta pendataan santri lama LPQ Al Amin Kramas (TKQ, TPQ, TQA): isi formulir sesuai jenjang, lengkapi berkas, dan sowan ke kepala lembaga.',
  },
  kontak: {
    title: 'Kontak & Lokasi — LPQ Al Amin Kramas, Kramas Tembalang',
    description:
      'Alamat, peta lokasi, jam pelayanan, dan kontak WhatsApp pengurus LPQ Al Amin Kramas, Jl. Mulawarman Utara II, Kramas, Tembalang, Kota Semarang.',
  },
  admin: {
    title: 'Portal Pengurus — LPQ Al Amin Kramas',
    description: 'Portal internal pengurus LPQ Al Amin Kramas.',
    noindex: true,
  },
};

/** Accepted pathname aliases (lowercase, no trailing slash). */
const PATH_ALIASES: Record<string, PublicPage> = {
  '/': 'beranda',
  '/beranda': 'beranda',
  '/home': 'beranda',
  '/profil-lembaga': 'tentang',
  '/tentang': 'tentang',
  '/profil': 'tentang',
  '/program-jadwal': 'program',
  '/program': 'program',
  '/jadwal': 'program',
  '/berita': 'berita',
  '/pendaftaran': 'pendaftaran',
  '/daftar': 'pendaftaran',
  '/kontak': 'kontak',
  '/admin': 'admin',
};

export function pathFor(page: PublicPage): string {
  return PAGE_PATHS[page] ?? '/';
}

export function canonicalFor(page: PublicPage): string {
  const path = pathFor(page);
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

/**
 * Resolve a route from the current URL. Legacy `#halaman` links from the
 * previously deployed hash router keep working (they are rewritten to real
 * paths on first load, see App.tsx).
 */
export function pageFromLocation(pathname: string, hash = ''): PublicPage {
  // A legacy `#halaman` link from the previously deployed hash router wins
  // over the root path, so `/#berita` opens Berita before the URL is rewritten.
  const legacy = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (legacy) {
    const byHash = PATH_ALIASES[`/${legacy}`];
    if (byHash) return byHash;
  }

  const clean =
    (pathname || '/').trim().toLowerCase().replace(/\/+$/, '') || '/';
  const byPath =
    PATH_ALIASES[clean] ??
    PATH_ALIASES[clean.replace(/\.html$/, '').replace(/\/index$/, '') || '/'];
  if (byPath) return byPath;

  return 'beranda';
}

function setMeta(
  selector: string,
  value: string,
  attr: 'name' | 'property' = 'name'
) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${selector}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, selector);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

/** Keep document head in sync with the active route (client-side navigation). */
export function applyPageMeta(page: PublicPage) {
  if (typeof document === 'undefined') return;
  const meta = PAGE_META[page];
  const canonical = canonicalFor(page);

  document.title = meta.title;

  setMeta('description', meta.description);
  setMeta('robots', meta.noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large');
  setMeta('og:title', meta.title, 'property');
  setMeta('og:description', meta.description, 'property');
  setMeta('og:url', canonical, 'property');
  setMeta('twitter:title', meta.title);
  setMeta('twitter:description', meta.description);

  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = canonical;
}
