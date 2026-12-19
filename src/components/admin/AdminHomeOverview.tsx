import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Images,
  MessageCircle,
  Newspaper,
  ShieldCheck,
} from 'lucide-react';
import type { SiteConfig } from '../../types/tpq';
import type { WebsiteSection } from './SiteContentTab';

interface AdminHomeOverviewProps {
  adminName: string;
  config: SiteConfig;
  publishedNewsCount: number;
  adminsCount: number;
  onGoToSantri: () => void;
  onGoToNews: () => void;
  onGoToMedia: () => void;
  onGoToSection: (section: WebsiteSection) => void;
}

export function AdminHomeOverview({
  adminName,
  config,
  publishedNewsCount,
  adminsCount,
  onGoToSantri,
  onGoToNews,
  onGoToMedia,
  onGoToSection,
}: AdminHomeOverviewProps) {
  const firstName = adminName.split(' ')[0] || 'Pengurus';
  const activeProgramsCount = config.programs.filter((p) => p.aktif).length;
  const units = config.units || [];
  const configuredForms = units.filter((u) => u.gform_url.trim().length > 0);
  const configuredCount = configuredForms.length;
  const firstEditForm = configuredForms.find((u) => u.gform_edit_url.trim());

  const quickActions = [
    {
      title: 'Data Santri & Form Unit',
      desc: 'Lihat daftar santri, ubah status santri, sambungkan Google Sheet, serta atur Google Form TKQ, TPQ, dan TQA.',
      icon: FileSpreadsheet,
      accentBg: 'bg-subtle',
      accentText: 'text-forest',
      cta: 'Buka Data Santri & Form',
      onClick: onGoToSantri,
    },
    {
      title: 'Kontak & Pendaftaran',
      desc: 'Buka atau tutup pendaftaran, ubah 2 nomor WhatsApp pengurus, jam mengaji, alamat, dan sambutan beranda.',
      icon: MessageCircle,
      accentBg: 'bg-gold-soft',
      accentText: 'text-gold-deep',
      cta: 'Atur Kontak & Pendaftaran',
      onClick: () => onGoToSection('kontak'),
    },
    {
      title: 'Jadwal Mengaji & Kegiatan',
      desc: 'Perbarui jadwal mengaji Senin–Jumat, ekstra hari Sabtu, dan agenda kegiatan harian/tahunan.',
      icon: CalendarClock,
      accentBg: 'bg-subtle',
      accentText: 'text-forest',
      cta: 'Atur Jadwal & Kegiatan',
      onClick: () => onGoToSection('jadwal'),
    },
    {
      title: 'Kabar & Pengumuman',
      desc: 'Tulis berita kegiatan, pengumuman libur, atau prestasi santri untuk halaman depan website.',
      icon: Newspaper,
      accentBg: 'bg-gold-soft',
      accentText: 'text-gold-deep',
      cta: 'Buka Kabar & Info',
      onClick: onGoToNews,
    },
    {
      title: 'Foto & Galeri Website',
      desc: 'Ganti foto halaman utama, profil lembaga, atau unggah dokumentasi kegiatan santri langsung dari HP.',
      icon: Images,
      accentBg: 'bg-subtle',
      accentText: 'text-forest',
      cta: 'Kelola Foto & Galeri',
      onClick: onGoToMedia,
    },
    {
      title: 'Profil Lembaga & Tambah Admin',
      desc: `Perbarui sejarah, program unggulan, susunan pengurus, serta daftar akun Google admin (${adminsCount} aktif).`,
      icon: BookOpen,
      accentBg: 'bg-gold-soft',
      accentText: 'text-gold-deep',
      cta: 'Buka Profil & Admin',
      onClick: () => onGoToSection('profil'),
    },
  ];

  return (
    <div className="space-y-6 min-w-0">
      {/* Welcoming Hero Card for Admin */}
      <section className="bg-forest-deep bg-islamic-lattice-dark text-canvas rounded-3xl p-6 sm:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6 shadow-[0_18px_40px_-20px_rgba(15,61,46,0.45)] overflow-x-clip">
        <div className="space-y-2.5 max-w-2xl min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-light">
            Beranda Pengurus · {config.nama_tpq}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white leading-snug">
            Assalamu’alaikum, {firstName}
          </h2>
          <p className="text-sm text-white/85 leading-relaxed">
            Pendaftaran:{' '}
            <strong className="text-gold-light">
              {config.pendaftaran_dibuka ? 'Dibuka' : 'Ditutup'}
            </strong>
            {' · '}
            <span className="tabular-nums">{configuredCount}/3</span> Google
            Form unit terpasang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
          <button
            type="button"
            onClick={onGoToSantri}
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-gold text-forest-deep text-sm font-semibold rounded-full hover:bg-gold-hover transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            Buka Data Santri &amp; Form
          </button>
          {firstEditForm?.gform_edit_url && (
            <a
              href={firstEditForm.gform_edit_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3.5 bg-white/10 border border-white/25 text-white text-sm font-semibold rounded-full hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 text-gold-light shrink-0" />
              Editor Form {firstEditForm.id}
            </a>
          )}
        </div>
      </section>

      {/* Ringkasan Angka Sederhana */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <button
          type="button"
          onClick={onGoToSantri}
          className="card-soft card-soft-hover rounded-3xl p-5 sm:p-6 text-left cursor-pointer flex flex-col justify-between min-w-0"
        >
          <p className="text-xs text-ink-muted">Formulir &amp; Data Santri</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-forest mt-2 inline-flex items-center gap-2 tabular-nums">
            <span>
              {configuredCount} / {units.length || 3}
            </span>
            <CheckCircle2 className="w-5 h-5 text-forest shrink-0" />
          </p>
          <p className="text-xs text-ink-muted mt-1.5">
            Form &amp; Sheet unit siap
          </p>
        </button>

        <button
          type="button"
          onClick={() => onGoToSection('profil')}
          className="card-soft card-soft-hover rounded-3xl p-5 sm:p-6 text-left cursor-pointer flex flex-col justify-between min-w-0"
        >
          <p className="text-xs text-ink-muted">Admin Pengurus Aktif</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-forest tabular-nums mt-2 inline-flex items-center gap-2">
            <span>{adminsCount}</span>
            <ShieldCheck className="w-5 h-5 text-gold shrink-0" />
          </p>
          <p className="text-xs text-ink-muted mt-1.5">
            Kelola akun Google admin
          </p>
        </button>

        <button
          type="button"
          onClick={() => onGoToSection('jadwal')}
          className="card-soft card-soft-hover rounded-3xl p-5 sm:p-6 text-left cursor-pointer flex flex-col justify-between min-w-0"
        >
          <p className="text-xs text-ink-muted">Program &amp; Jadwal Aktif</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-forest tabular-nums mt-2">
            {activeProgramsCount}
          </p>
          <p className="text-xs text-ink-muted mt-1.5 tabular-nums">
            {config.schedules.length} baris jadwal tayang
          </p>
        </button>

        <button
          type="button"
          onClick={onGoToNews}
          className="card-soft card-soft-hover rounded-3xl p-5 sm:p-6 text-left cursor-pointer flex flex-col justify-between min-w-0"
        >
          <p className="text-xs text-ink-muted">Berita &amp; Pengumuman</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-ink tabular-nums mt-2">
            {publishedNewsCount}
          </p>
          <p className="text-xs text-ink-muted mt-1.5">Tampil di halaman depan</p>
        </button>
      </section>

      {/* Kartu Aksi Cepat */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-forest-deep">
            Pilih Menu yang Ingin Dikelola
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Semua menu di bawah sama persis dengan daftar menu di sebelah kiri.
            Klik ikon (?) di pojok kanan atas jika butuh panduan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.title}
                type="button"
                onClick={act.onClick}
                className="card-soft card-soft-hover rounded-3xl p-6 sm:p-7 text-left flex flex-col justify-between gap-5 cursor-pointer group min-w-0"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl ${act.accentBg} ${act.accentText} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <h4 className="font-display text-lg font-semibold text-ink group-hover:text-forest transition-colors">
                      {act.title}
                    </h4>
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {act.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end text-xs font-semibold text-forest pt-3 border-t border-border-hair/60">
                  <span className="inline-flex items-center gap-1.5">
                    {act.cta}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
