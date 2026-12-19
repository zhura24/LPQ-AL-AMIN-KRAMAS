import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarDays,
  Clock,
  Compass,
  GraduationCap,
  MapPin,
  MessageCircle,
  Newspaper,
  ShieldCheck,
} from 'lucide-react';
import type {
  NewsItem,
  PublicPage,
  SiteConfig,
  SiteMediaItem,
} from '../types/tpq';
import { resolveSlotPhoto } from '../lib/siteMedia';
import { formatWhatsAppUrl } from '../lib/validation';
import { formatTanggal } from '../lib/formatTanggal';
import { scrollToTop } from '../lib/scrollToTop';
import {
  KhatamDivider,
  MihrabImageFrame,
  RubElHizbEmblem,
  SoftReveal,
  SoftWaveDivider,
} from './IslamicOrnaments';

interface PublicHomePageProps {
  config: SiteConfig;
  newsItems: NewsItem[];
  mediaItems: SiteMediaItem[];
  onNavigate: (page: PublicPage) => void;
}

const VALUE_ICONS = [BookOpenCheck, GraduationCap, Award, ShieldCheck];

export function PublicHomePage({
  config,
  newsItems,
  mediaItems,
  onNavigate,
}: PublicHomePageProps) {
  const go = (page: PublicPage) => {
    onNavigate(page);
    scrollToTop();
  };

  const units = config.units || [];
  const latestNews = newsItems.filter((n) => n.dipublikasikan).slice(0, 3);
  const [leadNews, ...secondaryNews] = latestNews;
  const heroMainPhoto = resolveSlotPhoto('hero_main', mediaItems);
  const heroSecondaryPhoto = resolveSlotPhoto('hero_secondary', mediaItems);
  const keunggulanPhoto = resolveSlotPhoto('keunggulan', mediaItems);
  const beritaLeadPhoto = resolveSlotPhoto('berita_lead', mediaItems);

  return (
    <div>
      {/* 1. Hero Sanctuary — LPQ Al Amin Kramas */}
      <section className="relative bg-canvas bg-islamic-lattice-light overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 w-[440px] h-[440px] rounded-full bg-subtle blur-3xl opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-40 -left-24 w-[360px] h-[360px] rounded-full bg-gold-soft blur-3xl opacity-75"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <SoftReveal immediate className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
                <RubElHizbEmblem className="w-3.5 h-3.5 shrink-0" />
                <span>{config.nama_yayasan}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-forest-deep leading-[1.13] text-balance">
                {config.sambutan_judul}
              </h1>

              <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
                {config.sambutan_subjudul}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => go('pendaftaran')}
                  className="inline-flex max-w-full min-w-0 items-center gap-2 px-6 py-3.5 bg-forest text-white text-sm font-semibold rounded-full hover:bg-forest-deep shadow-[0_10px_24px_-10px_rgba(20,83,45,0.6)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  {config.pendaftaran_dibuka
                    ? 'Daftar Baru / Pendataan Santri'
                    : 'Info Pendaftaran'}
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => go('program')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 bg-white/95 border border-border-hair/80 text-forest-deep text-sm font-semibold rounded-full hover:bg-subtle transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarDays className="w-4 h-4 text-gold" />
                  Program &amp; Jadwal
                </button>
              </div>

              {/* Metrics Strip */}
              <div className="pt-6 border-t border-border-hair/70 grid grid-cols-3 gap-3 sm:gap-5 max-w-lg">
                <div className="min-w-0">
                  <p className="font-display text-xl sm:text-3xl font-semibold text-forest-deep tabular-nums">
                    {units.length || 3} Unit
                  </p>
                  <p className="text-[11px] sm:text-xs text-ink-muted mt-0.5">
                    TKQ · TPQ · TQA
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xl sm:text-3xl font-semibold text-forest-deep tabular-nums">
                    Yanbu&apos;a
                  </p>
                  <p className="text-[11px] sm:text-xs text-ink-muted mt-0.5">
                    Asatidz Bersertifikat
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xl sm:text-3xl font-semibold text-gold-deep">
                    {config.pendaftaran_dibuka ? 'Dibuka' : 'Tutup'}
                  </p>
                  <p className="text-[11px] sm:text-xs text-ink-muted mt-0.5">
                    Baru &amp; Santri Lama
                  </p>
                </div>
              </div>
            </SoftReveal>

            {/* Right: Arched Mihrab Photo Pair */}
            <SoftReveal immediate delay={0.12} className="lg:col-span-6">
              <div className="grid grid-cols-12 gap-4 items-end">
                <div className="col-span-7">
                  <MihrabImageFrame
                    src={heroMainPhoto.src}
                    alt={heroMainPhoto.title}
                    priority
                    fallbackTitle={config.nama_tpq}
                    fallbackSubtitle={config.kelurahan_kecamatan}
                    aspectClassName="aspect-[3/4]"
                    objectPositionClass={
                      heroMainPhoto.objectPosition === 'top'
                        ? 'object-top'
                        : 'object-center'
                    }
                    archTop
                  />
                </div>
                <div className="col-span-5 space-y-4 pb-2">
                  <MihrabImageFrame
                    src={heroSecondaryPhoto.src}
                    alt={heroSecondaryPhoto.title}
                    priority
                    fallbackTitle={heroSecondaryPhoto.subtitle || 'Unit TPQ'}
                    aspectClassName="aspect-[4/3]"
                    objectPositionClass={
                      heroSecondaryPhoto.objectPosition === 'top'
                        ? 'object-top'
                        : 'object-center'
                    }
                    archTop={false}
                  />
                  <div className="card-soft rounded-3xl p-4 sm:p-5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-forest">
                      <Compass className="w-4 h-4 text-gold shrink-0" />
                      <span className="truncate">{config.kelurahan_kecamatan}</span>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      Gedung baru 2 lantai dengan halaman luas sejak berdiri 2016.
                    </p>
                  </div>
                </div>
              </div>
            </SoftReveal>
          </div>

          {/* 2. Quick Info Strip */}
          <SoftReveal delay={0.18}>
            <div className="mt-12 card-soft rounded-3xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <button
                type="button"
                onClick={() => go('kontak')}
                className="flex items-center gap-3.5 text-left p-2 rounded-2xl hover:bg-canvas transition-colors group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">Lokasi Lembaga</p>
                  <p className="text-sm font-semibold text-ink group-hover:text-forest truncate">
                    {config.alamat}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => go('program')}
                className="flex items-center gap-3.5 text-left p-2 rounded-2xl hover:bg-canvas transition-colors group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">Waktu Pendidikan</p>
                  <p className="text-sm font-semibold text-ink group-hover:text-forest truncate">
                    {config.jam_pelayanan}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => go('pendaftaran')}
                className="flex items-center gap-3.5 text-left p-2 rounded-2xl hover:bg-canvas transition-colors group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                  <BookOpenCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">Pendaftaran &amp; Pendataan</p>
                  <p className="text-sm font-semibold text-forest">
                    {config.pendaftaran_dibuka
                      ? 'TKQ · TPQ · TQA Dibuka'
                      : 'Ditutup Sementara'}
                  </p>
                </div>
              </button>

              <a
                href={formatWhatsAppUrl(
                  config.no_whatsapp,
                  `Assalamu’alaikum pengurus ${config.nama_tpq}, saya ingin menanyakan info pendaftaran/pendataan santri.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 text-left p-2 rounded-2xl hover:bg-canvas transition-colors group"
              >
                <div className="w-11 h-11 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">
                    {config.nama_kontak_utama || 'Bpk Misbachul Munir'}
                  </p>
                  <p className="text-sm font-mono font-semibold text-ink group-hover:text-forest tabular-nums">
                    {config.no_whatsapp}
                  </p>
                </div>
              </a>
            </div>
          </SoftReveal>
        </div>

        <SoftWaveDivider fillColor="#0F3D2E" bgClassName="bg-transparent" />
      </section>

      {/* 3. Deep Emerald Contrast Band: 3 Unit Pendidikan Kemenag */}
      <section className="bg-forest-deep bg-islamic-lattice-dark text-canvas py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          {/* 3 Official Units */}
          <div className="space-y-7">
            <SoftReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-light">
                  <RubElHizbEmblem className="w-3.5 h-3.5" />
                  <span>Terdaftar Resmi Kementerian Agama Kota Semarang</span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white text-balance">
                  3 Jenjang Pendidikan LPQ Al Amin
                </h2>
              </div>

              <button
                type="button"
                onClick={() => go('pendaftaran')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gold text-forest-deep text-xs font-semibold rounded-full hover:bg-gold-hover transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                Pilih Formulir Unit
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </SoftReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {units.map((unit, idx) => (
                <SoftReveal key={unit.id} delay={idx * 0.06} className="h-full">
                  <article className="relative h-full bg-white/[0.08] border border-white/15 rounded-3xl p-6 sm:p-7 hover:bg-white/[0.13] hover:-translate-y-1 focus-within:-translate-y-1 transition-[transform,background-color,border-color] duration-200 flex flex-col justify-between space-y-4">
                    <button
                      type="button"
                      onClick={() => go('program')}
                      aria-label={`${unit.nama} — lihat kurikulum`}
                      className="absolute inset-0 z-10 rounded-3xl cursor-pointer focus-visible:outline-offset-[-6px]"
                    />
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-gold-light">
                        <span className="font-semibold tracking-wider uppercase">
                          {unit.rentang_usia}
                        </span>
                        <span className="font-mono tabular-nums">
                          NSPQ {unit.nspq}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-white">
                          {unit.nama}
                        </h3>
                        <p className="text-xs text-white/75 mt-0.5">
                          {unit.kepanjangan}
                        </p>
                      </div>
                      <p className="text-sm text-white/85 leading-relaxed">
                        {unit.deskripsi}
                      </p>
                    </div>
                    <div className="pt-3.5 border-t border-white/10 flex items-center justify-between text-xs text-gold-light">
                      <span>Lihat kurikulum</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </article>
                </SoftReveal>
              ))}
            </div>
          </div>

        </div>
      </section>

      <SoftWaveDivider fillColor="#FAF7F2" bgClassName="bg-forest-deep" />

      {/* 4. Keunggulan & Fasilitas LPQ Al Amin */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <SoftReveal className="lg:col-span-5">
            <MihrabImageFrame
              src={keunggulanPhoto.src}
              alt={keunggulanPhoto.title}
              fallbackTitle={config.nama_tpq}
              aspectClassName="aspect-[16/10]"
              objectPositionClass={
                keunggulanPhoto.objectPosition === 'top'
                  ? 'object-top'
                  : 'object-center'
              }
              archTop
              caption={`${config.nama_tpq} · ${config.kelurahan_kecamatan}`}
            />
          </SoftReveal>

          <SoftReveal delay={0.08} className="lg:col-span-7 space-y-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
                <RubElHizbEmblem className="w-3.5 h-3.5" />
                <span>Keunggulan Lembaga</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-forest-deep text-balance">
                Dibimbing Asatidz Pesantren &amp; Metode Yanbu&apos;a
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
              {(config.keunggulan || config.nilai_lembaga)
                .slice(0, 4)
                .map((item, idx) => {
                  const Icon = VALUE_ICONS[idx % VALUE_ICONS.length];
                  return (
                    <div
                      key={idx}
                      className="h-full card-soft card-soft-hover rounded-2xl p-4 sm:p-5 flex items-start gap-3.5"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <p className="text-sm font-medium text-ink leading-snug pt-0.5">
                        {item}
                      </p>
                    </div>
                  );
                })}
            </div>

            <div>
              <button
                type="button"
                onClick={() => go('tentang')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline cursor-pointer"
              >
                Baca Sejarah, Dewan Pengurus &amp; Galeri Lembaga
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </SoftReveal>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <KhatamDivider />
      </div>

      {/* 5. Kabar Kegiatan Terbaru */}
      {latestNews.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-8">
          <SoftReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
                <RubElHizbEmblem className="w-3.5 h-3.5" />
                <span>Kabar &amp; Pengumuman</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-forest-deep">
                Info Terbaru {config.nama_tpq}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => go('berita')}
              className="inline-flex items-center gap-2 py-1 text-sm font-semibold text-forest hover:underline whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest rounded"
            >
              Semua Berita
              <Newspaper className="w-4 h-4" />
            </button>
          </SoftReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {leadNews && (
              <SoftReveal className="lg:col-span-7 flex">
                <article className="relative card-soft card-soft-hover rounded-3xl overflow-hidden flex flex-col w-full group">
                  <button
                    type="button"
                    onClick={() => go('berita')}
                    aria-label={leadNews.judul}
                    className="absolute inset-0 z-10 rounded-3xl cursor-pointer focus-visible:outline-offset-[-6px]"
                  />
                  <div className="aspect-[16/9] bg-subtle overflow-hidden">
                    <img
                      src={beritaLeadPhoto.src}
                      alt={beritaLeadPhoto.title}
                      width={1280}
                      height={720}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-7 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-ink-muted">
                        <span className="font-semibold text-forest">
                          {leadNews.kategori}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatTanggal(leadNews.tanggal_publikasi)}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-ink leading-snug">
                        {leadNews.judul}
                      </h3>
                      <p className="text-sm text-ink-muted line-clamp-2 leading-relaxed">
                        {leadNews.ringkasan}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest pt-2">
                      Baca Selengkapnya
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              </SoftReveal>
            )}

            <div className="lg:col-span-5 flex flex-col gap-5">
              {secondaryNews.map((item, idx) => (
                <SoftReveal key={item.id} delay={0.08 * (idx + 1)} className="flex-1 flex">
                  <article className="relative card-soft card-soft-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between w-full">
                    <button
                      type="button"
                      onClick={() => go('berita')}
                      aria-label={item.judul}
                      className="absolute inset-0 z-10 rounded-3xl cursor-pointer focus-visible:outline-offset-[-6px]"
                    />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-ink-muted">
                        <span className="font-semibold text-forest">
                          {item.kategori}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatTanggal(item.tanggal_publikasi)}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-ink leading-snug">
                        {item.judul}
                      </h3>
                      <p className="text-sm text-ink-muted line-clamp-2 leading-relaxed">
                        {item.ringkasan}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest pt-4">
                      Buka Berita
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </article>
                </SoftReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Registration & Santri Lama Data Collection Invitation */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <SoftReveal>
          <div className="bg-subtle bg-islamic-lattice-light border border-gold/35 rounded-3xl p-7 sm:p-11 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_14px_34px_-18px_rgba(15,61,46,0.12)] overflow-x-clip">
            <div className="space-y-2.5 max-w-xl min-w-0">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-forest">
                <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
                <span>
                  {config.pendaftaran_dibuka
                    ? 'Pendaftaran Baru & Pendataan Santri'
                    : 'Informasi Pendaftaran LPQ Al Amin'}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep text-balance">
                {config.pendaftaran_dibuka
                  ? 'Daftar Santri Baru atau Perbarui Data Santri'
                  : 'Pendaftaran Santri Baru Sedang Ditutup Sementara'}
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                {config.pendaftaran_dibuka
                  ? 'Pilih jenjang TKQ (4–6 th), TPQ (6–12 th), atau TQA (12–17 th) sesuai usia putra-putri Anda.'
                  : 'Hubungi pengurus melalui WhatsApp untuk menanyakan jadwal pendaftaran berikutnya.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => go('pendaftaran')}
                className="inline-flex max-w-full min-w-0 items-center gap-2 px-6 py-3.5 bg-forest text-white text-sm font-semibold rounded-full hover:bg-forest-deep shadow-sm transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                {config.pendaftaran_dibuka
                  ? 'Buka Halaman Pendaftaran'
                  : 'Lihat Info Pendaftaran'}
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </SoftReveal>
      </section>
    </div>
  );
}
