import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  FileBadge2,
  MapPin,
  Sparkles,
  UserCheck,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import type { PublicPage, SiteConfig, SiteMediaItem } from '../types/tpq';
import { useModalA11y } from '../lib/useModalA11y';
import {
  ENAM_SYARAT_ILMU,
  KUNCI_NGAJI_ARWANI,
} from '../data/defaultSiteConfig';
import {
  resolveGalleryItems,
  resolveSlotPhoto,
  type ResolvedGalleryItem,
} from '../lib/siteMedia';
import {
  IslamicPageBanner,
  KhatamDivider,
  MihrabImageFrame,
  RubElHizbEmblem,
  SoftReveal,
} from './IslamicOrnaments';

interface AboutPageProps {
  config: SiteConfig;
  mediaItems: SiteMediaItem[];
  onNavigate: (page: PublicPage) => void;
}

export function AboutPage({ config, mediaItems, onNavigate }: AboutPageProps) {
  const [activePhoto, setActivePhoto] = useState<ResolvedGalleryItem | null>(
    null
  );
  const prefersReduced = useReducedMotion();
  const lightboxRef = useModalA11y<HTMLDivElement>(Boolean(activePhoto), () =>
    setActivePhoto(null)
  );

  const go = (page: PublicPage) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dewanPengurus = config.dewan_pengurus || [];
  const paguyubanWali = config.paguyuban_wali || [];
  const sejarahMainPhoto = resolveSlotPhoto('sejarah_main', mediaItems);
  const sejarahSecondaryPhoto = resolveSlotPhoto('sejarah_secondary', mediaItems);
  const galleryItems = resolveGalleryItems(mediaItems, false);

  return (
    <div>
      <IslamicPageBanner
        kicker={`Profil Resmi · ${config.nama_yayasan}`}
        title={`Mengenal ${config.nama_tpq}`}
        subtitle={config.tujuan_lembaga}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-14 space-y-12 sm:space-y-14">
        {/* 1. Identity & Legalities Grid */}
        <section className="space-y-5">
          <SoftReveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            <div className="h-full card-soft card-soft-hover rounded-3xl p-6 space-y-2.5 flex flex-col justify-between">
              <img
                src="/logo-yayasan.webp"
                alt=""
                aria-hidden="true"
                width={64}
                height={64}
                loading="lazy"
                decoding="async"
                className="h-14 w-14 md:h-16 md:w-16 object-contain"
              />
              <div className="space-y-1">
                <p className="text-xs text-ink-muted">Naungan Yayasan</p>
                <p className="text-sm font-semibold text-ink leading-snug">
                  {config.nama_yayasan}
                </p>
              </div>
            </div>

            <div className="h-full card-soft card-soft-hover rounded-3xl p-6 space-y-2.5 flex flex-col justify-between">
              <div className="w-11 h-11 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center">
                <FileBadge2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-ink-muted">Legalitas Resmi</p>
                <p className="text-xs font-semibold text-ink leading-relaxed">
                  {config.akte_notaris || 'Akta Notaris Abdul Zaen S.H., M.Kn No. 04/2021'}
                  {config.sk_kemenkumham
                    ? ` · SK Menkumham ${config.sk_kemenkumham}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="h-full card-soft card-soft-hover rounded-3xl p-6 space-y-2.5 flex flex-col justify-between">
              <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-ink-muted">Awal Berdiri</p>
                <p className="text-sm font-semibold text-ink leading-snug">
                  {config.tahun_berdiri}
                </p>
              </div>
            </div>

            <div className="h-full card-soft card-soft-hover rounded-3xl p-6 space-y-2.5 flex flex-col justify-between">
              <div className="w-11 h-11 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-ink-muted">Wilayah &amp; Gedung</p>
                <p className="text-sm font-semibold text-ink leading-snug">
                  {config.kelurahan_kecamatan}
                </p>
              </div>
            </div>
          </SoftReveal>

          <div>
            <button
              type="button"
              onClick={() => go('program')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline cursor-pointer"
            >
              Program &amp; Jadwal
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <KhatamDivider />

        {/* 2. Sejarah Singkat (2016 - 2023) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <SoftReveal className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-12 lg:grid-cols-1 gap-4 items-center">
            <div className="sm:col-span-7 lg:col-span-1">
              <MihrabImageFrame
                src={sejarahMainPhoto.src}
                alt={sejarahMainPhoto.title}
                fallbackTitle={config.nama_tpq}
                aspectClassName="aspect-[16/10]"
                objectPositionClass={
                  sejarahMainPhoto.objectPosition === 'top'
                    ? 'object-top'
                    : 'object-center'
                }
                archTop
              />
            </div>
            <div className="sm:col-span-5 lg:col-span-1 lg:max-w-[240px] lg:mx-auto w-full">
              <MihrabImageFrame
                src={sejarahSecondaryPhoto.src}
                alt={sejarahSecondaryPhoto.title}
                fallbackTitle={sejarahSecondaryPhoto.subtitle || 'Pembelajaran'}
                aspectClassName="aspect-[4/3]"
                objectPositionClass={
                  sejarahSecondaryPhoto.objectPosition === 'top'
                    ? 'object-top'
                    : 'object-center'
                }
                archTop={false}
              />
            </div>
          </SoftReveal>

          <SoftReveal delay={0.08} className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
              <RubElHizbEmblem className="w-3.5 h-3.5" />
              <span>Sejarah Singkat Berdirinya Lembaga</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-forest-deep text-balance">
              Dari Mushola Al Amin Hingga Gedung 2 Lantai
            </h2>
            <ol className="list-decimal space-y-3 pl-5 text-sm sm:text-base text-ink-muted leading-relaxed marker:text-gold-deep">
              {config.sejarah_singkat.split(/\n\s*\n/).map((para, idx) => (
                <li key={idx}>{para}</li>
              ))}
            </ol>
          </SoftReveal>
        </section>

        <KhatamDivider />

        {/* 3. Visi, Misi & Nilai — incl. 6 syarat ilmu as one quote block */}
        <section className="space-y-6">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
            Visi, Misi &amp; Nilai Lembaga
          </h2>

          <SoftReveal>
            <div className="bg-forest-deep bg-islamic-lattice-dark text-canvas rounded-3xl p-7 sm:p-9 space-y-6 shadow-[0_18px_40px_-20px_rgba(15,61,46,0.45)]">
              <div className="space-y-3">
                <p className="text-xs font-semibold tracking-wider uppercase text-gold-light">
                  Visi Lembaga
                </p>
                <div className="font-display text-lg sm:text-xl text-white leading-relaxed whitespace-pre-line">
                  {config.visi}
                </div>
              </div>

              <div className="pt-5 border-t border-white/15 space-y-3">
                <p className="text-xs font-semibold tracking-wider uppercase text-gold-light">
                  Misi Utama
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {config.misi.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-white/[0.08] border border-white/10 rounded-2xl p-4 text-xs sm:text-sm text-white/90 leading-relaxed"
                    >
                      <span className="font-mono text-gold-light mr-2">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => go('beranda')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-gold-light hover:underline cursor-pointer"
                >
                  Keunggulan Lembaga
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </SoftReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <SoftReveal className="lg:col-span-8 flex">
              <blockquote className="card-soft rounded-3xl p-6 sm:p-7 space-y-4 w-full flex flex-col justify-between">
                <div className="space-y-4">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-forest-deep">
                    <BookOpen className="w-4 h-4 text-gold-deep shrink-0" />
                    6 Syarat Utama Tercapainya Suatu Ilmu
                  </h3>
                  <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {ENAM_SYARAT_ILMU.map((syarat, idx) => (
                      <li
                        key={syarat.arab}
                        className="bg-canvas rounded-2xl p-4 space-y-1"
                      >
                        <p className="text-xs font-semibold text-forest-deep">
                          <span className="font-mono text-gold-deep mr-1.5">
                            {idx + 1}.
                          </span>
                          {syarat.judul}{' '}
                          <span className="italic font-normal text-ink-muted">
                            ({syarat.arab})
                          </span>
                        </p>
                        <p className="text-xs text-ink-muted leading-relaxed">
                          {syarat.arti}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
                <cite className="block text-xs font-semibold text-forest not-italic pt-2 border-t border-border-hair/60">
                  Kalam Imam Asy-Syafi&apos;i dalam Kitab Alala
                </cite>
              </blockquote>
            </SoftReveal>

            <SoftReveal delay={0.08} className="lg:col-span-4 flex">
              <div className="bg-gold-soft/80 border border-gold/30 rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-4 w-full">
                <div className="space-y-4">
                  <h3 className="flex items-center gap-2 text-xs font-semibold text-gold-deep uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    Kunci Ngaji Al-Qur&apos;an
                  </h3>
                  <div className="space-y-3">
                    {KUNCI_NGAJI_ARWANI.map((k, idx) => (
                      <div
                        key={idx}
                        className="bg-white/90 rounded-2xl p-3.5 space-y-1"
                      >
                        <p className="text-sm font-semibold text-forest-deep">
                          &ldquo;{k.jawa}&rdquo;
                        </p>
                        <p className="text-xs text-ink-muted leading-relaxed">
                          {k.arti}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-xs font-semibold text-forest-deep text-right pt-2 border-t border-gold/25">
                  — KH. M. Arwani Amin Kudus
                </p>
              </div>
            </SoftReveal>
          </div>
        </section>

        <KhatamDivider />

        {/* 4. Struktur Dewan Pengurus & Pengurus Paguyuban Wali Santri */}
        <section className="space-y-6">
          <div className="flex items-center gap-4">
            <img
              src="/logo-paguyuban.webp"
              alt="Logo Paguyuban Wali Santri"
              width={128}
              height={128}
              loading="lazy"
              decoding="async"
              className="h-14 w-14 sm:h-16 sm:w-16 object-contain rounded-lg shrink-0"
            />
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
                <RubElHizbEmblem className="w-3.5 h-3.5" />
                <span>Pengurus &amp; Paguyuban Wali Santri</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
                Struktur Pengurus &amp; Asatidz
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
            <SoftReveal className="card-soft rounded-3xl p-6 sm:p-7 space-y-4 h-full">
              <div className="flex items-center gap-2.5 pb-3 border-b border-border-hair/70">
                <UserCheck className="w-5 h-5 text-forest shrink-0" />
                <div>
                  <h3 className="font-display text-xl font-semibold text-forest-deep">
                    Dewan Pengurus LPQ Al Amin Kramas
                  </h3>
                </div>
              </div>
              <dl className="divide-y divide-border-hair/60 text-sm">
                {dewanPengurus.map((m, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4"
                  >
                    <dt className="text-xs font-semibold text-gold-deep sm:w-44 sm:shrink-0">
                      {m.jabatan}
                    </dt>
                    <dd className="text-sm text-ink sm:text-right min-w-0">
                      {m.nama}
                    </dd>
                  </div>
                ))}
              </dl>
            </SoftReveal>

            <SoftReveal delay={0.08} className="card-soft rounded-3xl p-6 sm:p-7 space-y-4 h-full">
              <div className="flex items-center gap-2.5 pb-3 border-b border-border-hair/70">
                <Users className="w-5 h-5 text-forest shrink-0" />
                <div>
                  <h3 className="font-display text-xl font-semibold text-forest-deep">
                    Pengurus Paguyuban Wali Santri
                  </h3>
                </div>
              </div>
              <dl className="divide-y divide-border-hair/60 text-sm">
                {paguyubanWali.map((m, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4"
                  >
                    <dt className="text-xs font-semibold text-gold-deep sm:w-44 sm:shrink-0">
                      {m.jabatan}
                    </dt>
                    <dd className="text-sm text-ink sm:text-right min-w-0">
                      {m.nama}
                    </dd>
                  </div>
                ))}
              </dl>
            </SoftReveal>
          </div>
        </section>

        <KhatamDivider />

        {/* 5. Galeri Foto Dokumentasi & Kegiatan Lembaga */}
        <section className="space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
              <RubElHizbEmblem className="w-3.5 h-3.5" />
              <span>Galeri Dokumentasi Resmi</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
              Foto Gedung, Pembelajaran &amp; Kegiatan Santri
            </h2>
            <p className="text-sm text-ink-muted">
              Klik foto untuk memperbesar tampilan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {galleryItems.map((item, idx) => (
              <SoftReveal key={item.id} delay={Math.min(idx * 0.04, 0.24)} className="h-full">
                <article
                  onClick={() => setActivePhoto(item)}
                  className="h-full card-soft card-soft-hover rounded-3xl overflow-hidden flex flex-col cursor-pointer group"
                >
                  <div className="relative aspect-[4/3] bg-forest-deep overflow-hidden">
                    <img
                      src={item.src}
                      alt={item.title}
                      width={800}
                      height={600}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${
                        item.objectPosition === 'top'
                          ? 'object-top'
                          : 'object-center'
                      } transition-transform duration-500 group-hover:scale-[1.03]`}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhoto(item);
                      }}
                      aria-label={`Perbesar ${item.title}`}
                      className="absolute inset-0 cursor-zoom-in"
                    >
                      <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 text-white text-[11px] font-medium backdrop-blur-xs">
                        <ZoomIn className="w-3.5 h-3.5" />
                        Perbesar
                      </span>
                    </button>
                  </div>
                  <div className="p-5 sm:p-6 space-y-1 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <p className="font-display text-lg font-semibold text-forest-deep leading-snug">
                        {item.title}
                      </p>
                      {item.subtitle && (
                        <p className="text-xs text-ink-muted line-clamp-2">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              </SoftReveal>
            ))}
          </div>
        </section>
      </div>

      {/* Lightbox Modal for Brochure Gallery */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="galeri-lightbox-title"
            onClick={() => setActivePhoto(null)}
          >
            <motion.div
              ref={lightboxRef}
              tabIndex={-1}
              initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3
                    id="galeri-lightbox-title"
                    className="font-display text-xl font-semibold text-forest-deep"
                  >
                    {activePhoto.title}
                  </h3>
                  <p className="text-xs text-gold-deep mt-0.5">
                    {activePhoto.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup gambar"
                  onClick={() => setActivePhoto(null)}
                  className="p-2 rounded-2xl bg-canvas text-ink-muted hover:text-ink cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="rounded-2xl overflow-hidden bg-canvas border border-border-hair">
                <img
                  src={activePhoto.src}
                  alt={activePhoto.title}
                  width={570}
                  height={760}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-contain"
                />
              </div>
              <p className="text-xs sm:text-sm text-ink-muted">
                {activePhoto.caption}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
