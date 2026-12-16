# Information Architecture — LPQ Al Amin Kramas

Audited against the `information-architecture` skill (6 layers: mental models,
sitemap, URL, navigation, taxonomy, labeling). Measurements taken from the
built site at `:4399` (prerendered HTML, 1280×900).

## 1. Executive summary

The URL and navigation layer is already correct (5 flat items, one page = one
URL, clean patterns). The problem is **content placement**, not routing:

- The same block is published on two or three pages (units ×3, programs ×2,
  people ×3, gallery ×3). A visitor who reads two pages reads the same copy
  twice, and no page owns a topic.
- The home page carries seven sections and five different jobs, so nothing on
  it is the main thing.
- `/profil-lembaga` is the heaviest page (1000 words, 5.6 screens) and half of
  it is material that belongs elsewhere.
- `/program-jadwal` promotes six curriculum items to `<h2>`, so the outline
  reads as eight peer topics when there are three.

Target: **each topic has exactly one home**, the home page answers "what /
where / how do I register" in ~3 screens, and every deeper topic is one click
away.

## 2. Audience and mental models

Primary audience: wali santri (parents) in Kramas/Tembalang, on a phone,
deciding whether to enrol a child aged 4–17.

They ask, in this order:

1. What is this place and is it legitimate? (unit Kemenag, asatidz, alamat)
2. Which jenjang fits my child's age? (TKQ 4–6, TPQ 6–12, TQA 12–17)
3. When are the classes, and what will my child learn?
4. How do I register, and what must I bring?

Secondary: pengurus (uses `/admin`), donatur/pemerhati (reads berita).

The dominant frame is **by task**, not by org chart: the page families should
be *identity* → *program* → *registration* → *news*. Current structure mostly
matches this, but duplicates break the "one topic, one home" expectation and
force parents to re-read.

Not validated with card sort or tree test — no access to wali santri for a
session. Gap stated rather than assumed: the grouping below follows the
existing nav (which the TPQ already ships) plus the question order above.

## 3. Sitemap (target)

```
/                       Beranda            identity + 4 shortcuts + latest news + register CTA
/profil-lembaga         Profil Lembaga     identity, sejarah, visi/misi/nilai, struktur, galeri
/program-jadwal         Program & Jadwal   kurikulum, jadwal per unit, kegiatan
/berita                 Berita             listing + detail (dialog)
/pendaftaran            Pendaftaran        daftar baru, pendataan lama, formulir per unit
/kontak                 Kontak             alamat, peta, jam layanan, WhatsApp
/admin                  Portal Pengurus    noindex, lazy chunk
```

Flat (2 levels), hub-and-spoke from home. No breadcrumbs: depth is 2 and the
nav already shows `aria-current`.

## 4. URL structure

Already consistent and stable. Keep:

| Type | Pattern | Example |
|---|---|---|
| Page | `/[slug]` | `/program-jadwal` |
| News detail | `/berita` + dialog (no separate URL) | — |
| Admin | `/admin` | noindex, no sitemap |

Rule for the future: a news item that needs to be linkable/shareable gets
`/berita/[slug]`; until then the dialog is fine because the content is short
and already fully prerendered in the listing.

## 5. Navigation

- **Primary**: Beranda · Profil Lembaga · Program & Jadwal · Berita · Kontak
  (5 items, within the 5–7 limit) + `Daftar / Pendataan` CTA.
- **Utility**: `Portal Pengurus` (footer + mobile drawer only), skip link.
- **Footer**: same 5 labels + hubungi pengurus.
- **No secondary nav needed** — no section has 3+ children.

## 6. Content ownership (deduplication table)

Each row must appear on exactly one page; other pages link to it.

| Content block | Owner | Removed from |
|---|---|---|
| 3 unit resmi Kemenag (nama, usia, 1 baris) | `/` (card) | `/profil-lembaga`, `/pendaftaran` keeps only the form picker labels |
| 6 program unggulan / kurikulum | `/program-jadwal` | `/` |
| Keunggulan & fasilitas | `/` (4 items max) | `/profil-lembaga` (referenced from visi/misi) |
| Visi, misi, nilai lembaga | `/profil-lembaga` | `/` |
| 6 syarat ilmu (Kitab Alala) | `/profil-lembaga` as one quote block | — |
| Struktur pengurus + asatidz | `/profil-lembaga` | `/` |
| Galeri foto (brosur, khotaman, kegiatan) | `/profil-lembaga` (one gallery) | `/` |
| Jadwal per unit + kegiatan harian/mingguan/tahunan | `/program-jadwal` | `/` |
| Berita terbaru (3) | `/` + `/berita` | — |
| Alamat, peta, jam layanan, WhatsApp | `/kontak` | — |
| Formulir per unit | `/pendaftaran` | — |

## 7. Page specifications

### `/` Beranda — target ≤ 3.5 screens, ≤ 450 words, ≤ 5 `<h2>`

1. Hero — nama, satu baris positioning, CTA `Daftar Santri Baru` +
   `Lihat Program`, 3–4 metrik (jumlah asatidz, unit, tahun berdiri).
2. Utility strip — Lokasi · Jadwal · WhatsApp · Pendaftaran (one click to each).
3. 3 unit resmi — card: jenjang, usia, satu baris, tautan `Lihat kurikulum`.
4. Keunggulan ringkas — 4 poin, tanpa daftar fasilitas panjang.
5. Berita terbaru — 3 kartu + `Semua berita`.
6. CTA penutup — daftar baru / pendataan santri lama.

Removed from home: 6-program grid (→ program), galeri (→ profil),
struktur pengurus (→ profil), teks visi/misi (→ profil).

### `/profil-lembaga` — target ≤ 4.5 screens, ≤ 700 words, 4 `<h2>`

1. Identitas & legalitas (grid, padat).
2. Sejarah singkat (≤ 150 words; 2016 → 2023 milestones as a list, not prose).
3. Visi, misi & nilai — plus the 6 syarat ilmu as one quote block.
4. Struktur: dewan pengurus, asatidz, paguyuban wali santri.
5. Galeri — satu galeri (brosur + khotaman + kegiatan), lightbox sudah ada.

Removed: unit resmi section (link to `/program-jadwal`), duplicate galeri
section, keunggulan grid (now on home).

### `/program-jadwal` — target 3 `<h2>`, ≤ 500 words

1. `Kurikulum & Materi` — 6 mata pelajaran as compact cards/list with `<h3>`
   (not six `<h2>`).
2. `Waktu Pendidikan per Unit` — 3 `<h3>` (TKQ/TPQ/TQA) + filter chips.
3. `Kegiatan` — harian / mingguan-bulanan / tahunan as `<h3>`.
4. CTA daftar.

### `/pendaftaran`, `/berita`, `/kontak`

Keep as-is; they are already single-purpose and short. `/pendaftaran` keeps
the unit picker but its labels must match the unit names on `/` exactly.

## 8. Labels

| Use | Don't |
|---|---|
| `Profil Lembaga` | `Tentang Kami`, `Profil` |
| `Program & Jadwal` | `Akademik`, `Kurikulum` (as nav label) |
| `Berita` | `Kabar`, `Informasi` (both used today in body copy) |
| `Pendaftaran` / `Daftar Santri Baru` | `Registrasi`, `PPDB` |
| `Kontak` | `Hubungi Kami` (as nav label) |

Body copy may use "kabar" in prose; navigation and `<title>` stay consistent.

## 9. Implementation notes

- Files: `PublicHomePage.tsx`, `AboutPage.tsx`, `ProgramsSchedulePage.tsx`.
  Nav, footer, routes, metadata unchanged.
- Do not delete content that has no owner after the table above — move it, and
  keep the `SiteConfig`/Firestore fields it reads.
- Heading levels: one `<h1>` per route, `<h2>` per section, `<h3>` for cards
  inside a section. No skips (`/kontak` currently has none, `/profil` has 4).
- Every section keeps its `aria-labelledby`/`id` anchor so the footer and
  in-page links keep working.
- Verify: `bun run build`, then per-route measures (words, screens, h2 count,
  contrast, tap targets, 0 hscroll at 375px).

## 10. Acceptance criteria

- No content block appears on two pages (table §6 satisfied).
- `/` ≤ 450 words / ≤ 5 `<h2>`; `/profil-lembaga` ≤ 700 words / 4 `<h2>`;
  `/program-jadwal` 3 `<h2>`.
- Every unit name, usia, and alamat identical across pages (single source:
  `SiteConfig.units`, `config.alamat`).
- 0 contrast failures, 0 heading skips, 0 nameless controls, 0 hscroll @375px.

## 11. Result (implemented)

Measured after the restructure (`/tmp/opencode/iacheck.mjs`, prerendered build):

| Route | Words | Screens | `<h2>` | Status |
|---|---|---|---|---|
| `/` | 690 → 432 | 4.8 → 3.3 | 5 → 4 | pass |
| `/profil-lembaga` | 1000 → 698 | 5.6 → 4.8 | 4 → 4 | pass on words/headings; screens 0.3 over the soft target, kept rather than cutting a section |
| `/program-jadwal` | 447 → 445 | 2.7 | 8 → 3 | pass |

Follow-ups found during review and fixed:

- Gallery card titles were `<h3>` repeating the struktur headings verbatim →
  demoted to `<p>`; `/profil-lembaga` outline went 9 → 4 `<h3>`.
- Gallery lightbox had `role="dialog"` with no accessible name, no Escape, no
  focus trap → now `useModalA11y` (labelled by the photo title, focus moves in,
  Tab trapped, Escape closes and returns focus, page scroll locked).
- No `SiteConfig` field became orphaned: `fasilitas` still renders on
  `/pendaftaran`, `nilai_lembaga`/`keunggulan` on `/`, `tujuan`/`visi`/`misi`
  on `/profil-lembaga`.
