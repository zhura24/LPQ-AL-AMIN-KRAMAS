import { useState } from 'react';
import {
  BookOpenCheck,
  Building2,
  Check,
  ClipboardEdit,
  Copy,
  ExternalLink,
  FileImage,
  FileText,
  GraduationCap,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { SiteConfig, UnitCode } from '../types/tpq';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import { formatWhatsAppUrl } from '../lib/validation';
import { IslamicPageBanner, SoftReveal } from './IslamicOrnaments';

interface RegistrationPageProps {
  config: SiteConfig;
}

const COMPACT_FLOW = [
  {
    icon: ClipboardEdit,
    title: '1. Pilih Formulir Unit',
    desc: 'Pilih jenjang TKQ (4–6 th), TPQ (6–12 th), atau TQA (12–17 th), lalu pilih santri baru atau santri lama.',
  },
  {
    icon: FileImage,
    title: '2. Lengkapi Data & Berkas',
    desc: 'Isi biodata santri beserta Pas Foto 3×4, Akta Kelahiran, dan Kartu Keluarga (KK).',
  },
  {
    icon: BookOpenCheck,
    title: '3. Sowan & Konfirmasi WA',
    desc: 'Orang tua/wali sowan ke Kepala Lembaga dan konfirmasi pengurus agar santri siap mengaji.',
  },
];

const UNIT_BADGE_STYLES: Record<UnitCode, string> = {
  TKQ: 'bg-gold-soft text-gold-deep border-gold/30',
  TPQ: 'bg-subtle text-forest border-forest/20',
  TQA: 'bg-forest-deep text-gold-light border-forest-deep',
};

export function RegistrationPage({ config }: RegistrationPageProps) {
  const [copiedUnitId, setCopiedUnitId] = useState<string | null>(null);

  const units =
    config.units && config.units.length > 0
      ? config.units
      : DEFAULT_SITE_CONFIG.units || [];
  const activePrograms = config.programs.filter((p) => p.aktif);
  const facilities = config.fasilitas || DEFAULT_SITE_CONFIG.fasilitas || [];

  const primaryWaName = config.nama_kontak_utama || 'Bpk Misbachul Munir';
  const primaryWaNum = config.no_whatsapp || '085641676614';
  const secondaryWaName = config.nama_kontak_kedua || 'Bpk Aunur Rofiq';
  const secondaryWaNum = config.no_whatsapp_kedua || '085740670292';

  const handleCopyUnitLink = async (unitId: string, url: string) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUnitId(unitId);
      setTimeout(() => setCopiedUnitId(null), 2200);
    } catch {
      // Clipboard unsupported in current context
    }
  };

  return (
    <div>
      <IslamicPageBanner
        kicker={`Pendaftaran & Pendataan · ${config.nama_yayasan}`}
        title={`Pendaftaran & Pendataan ${config.nama_tpq}`}
        subtitle={
          config.pendaftaran_dibuka
            ? 'Pilih formulir sesuai jenjang usia putra-putri Anda untuk pendaftaran santri baru maupun pembaruan data santri aktif.'
            : 'Pendaftaran dan pendataan santri daring saat ini sedang ditutup sementara oleh pengurus.'
        }
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Dual Role Explainer Card: Daftar Baru vs Pendataan Santri Lama */}
        <SoftReveal className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card-soft rounded-3xl p-6 sm:p-7 flex items-start gap-4 border border-forest/15">
            <div className="w-12 h-12 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
              <UserPlus className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                Untuk Santri Baru
              </p>
              <h2 className="font-display text-xl font-semibold text-forest-deep">
                Daftar Santri Baru
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Bagi calon santri yang baru akan bergabung mengaji di unit{' '}
                <strong>TKQ</strong>, <strong>TPQ</strong>, atau{' '}
                <strong>TQA Al Amin</strong>.
              </p>
            </div>
          </div>

          <div className="card-soft rounded-3xl p-6 sm:p-7 flex items-start gap-4 border border-gold/30">
            <div className="w-12 h-12 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-deep">
                Untuk Santri Aktif
              </p>
              <h2 className="font-display text-xl font-semibold text-forest-deep">
                Pendataan Santri Lama
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Bagi santri yang sudah mengaji di LPQ Al Amin untuk melengkapi
                dan memperbarui data orang tua serta berkas administrasi.
              </p>
            </div>
          </div>
        </SoftReveal>

        {/* Compact 3-Step Visual Strip */}
        {config.pendaftaran_dibuka && (
          <SoftReveal className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COMPACT_FLOW.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="card-soft rounded-3xl p-5 flex items-start gap-4"
                >
                  <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-forest-deep">
                      {step.title}
                    </p>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </SoftReveal>
        )}

        {/* 3 Unit Forms Section */}
        <section className="space-y-5">
          {!config.pendaftaran_dibuka ? (
            <SoftReveal>
              <div className="card-soft rounded-3xl p-9 space-y-5 text-center">
                <ShieldAlert className="w-10 h-10 text-gold mx-auto" />
                <h2 className="font-display text-2xl font-semibold text-forest-deep">
                  Pendaftaran &amp; Pendataan Ditutup Sementara
                </h2>
                <p className="text-sm text-ink-muted max-w-lg mx-auto">
                  Hubungi pengurus {config.nama_tpq} melalui WhatsApp untuk
                  menanyakan jadwal penerimaan santri baru maupun pembaruan data
                  santri lama.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <a
                    href={formatWhatsAppUrl(
                      primaryWaNum,
                      `Assalamu’alaikum ${primaryWaName} (${config.nama_tpq}), saya ingin menanyakan jadwal pendaftaran & pendataan santri.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-forest text-white text-sm font-semibold rounded-full hover:bg-forest-deep transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WA {primaryWaName}
                  </a>
                  <a
                    href={formatWhatsAppUrl(
                      secondaryWaNum,
                      `Assalamu’alaikum ${secondaryWaName} (${config.nama_tpq}), saya ingin menanyakan jadwal pendaftaran & pendataan santri.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-forest/20 text-forest text-sm font-semibold rounded-full hover:bg-subtle transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WA {secondaryWaName}
                  </a>
                </div>
              </div>
            </SoftReveal>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gold-deep">
                    Formulir Sesuai Jenjang Usia
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
                    Pilih Formulir Unit Pendidikan
                  </h2>
                </div>
                <p className="text-xs text-ink-muted">
                  Pilih unit sesuai usia santri lalu isi sesuai petunjuk di formulir.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {units.map((unit, idx) => {
                  const unitUrl = (unit.gform_url || '').trim();
                  const copied = copiedUnitId === unit.id;

                  return (
                    <SoftReveal key={unit.id} delay={idx * 0.06}>
                      <article className="h-full card-soft card-soft-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border ${
                                UNIT_BADGE_STYLES[unit.id]
                              }`}
                            >
                              <GraduationCap className="w-3.5 h-3.5" />
                              {unit.id}
                            </span>
                            <span className="text-xs font-mono text-ink-muted tabular-nums">
                              NSPQ {unit.nspq}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <h3 className="font-display text-2xl font-semibold text-forest-deep">
                              {unit.nama}
                            </h3>
                            <p className="text-xs font-semibold text-gold-deep">
                              {unit.kepanjangan} · {unit.rentang_usia}
                            </p>
                          </div>

                          <p className="text-sm text-ink-muted leading-relaxed">
                            {unit.deskripsi}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-border-hair/70 space-y-2.5">
                          {unitUrl ? (
                            <>
                              <a
                                href={unitUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-forest text-white text-sm font-semibold rounded-full hover:bg-forest-deep shadow-[0_10px_22px_-10px_rgba(20,83,45,0.55)] transition-all hover:-translate-y-0.5 whitespace-nowrap"
                              >
                                <span>Buka Form {unit.id}</span>
                                <ExternalLink className="w-4 h-4 text-gold-light" />
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyUnitLink(unit.id, unitUrl)
                                }
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-canvas border border-border-hair text-forest-deep text-xs font-semibold rounded-full hover:bg-subtle transition-colors cursor-pointer"
                              >
                                {copied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-forest" />
                                    Tautan {unit.id} Tersalin
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Salin Link {unit.id}
                                  </>
                                )}
                              </button>
                            </>
                          ) : (
                            <div className="space-y-2.5">
                              <p className="text-xs text-ink-muted bg-canvas rounded-2xl p-3 border border-border-hair/70">
                                Tautan Google Form {unit.nama} sedang disiapkan
                                pengurus. Daftar atau konfirmasi cepat via
                                WhatsApp:
                              </p>
                              <a
                                href={formatWhatsAppUrl(
                                  primaryWaNum,
                                  `Assalamu'alaikum ${primaryWaName}, saya ingin mendaftarkan / mendata santri pada unit ${unit.nama} (${unit.rentang_usia}) di ${config.nama_tpq}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep transition-colors"
                              >
                                <MessageCircle className="w-4 h-4" />
                                Hubungi Pengurus ({unit.id})
                              </a>
                            </div>
                          )}
                        </div>
                      </article>
                    </SoftReveal>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Lampiran Input Gambar & Data Formulir */}
        <SoftReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 card-soft rounded-3xl p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold-deep">
                <FileImage className="w-4 h-4" />
                <span>Persyaratan Berkas</span>
              </div>
              <h3 className="font-display text-xl font-semibold text-forest-deep">
                Berkas yang Disiapkan
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Siapkan berkas berikut saat mengisi formulir. Santri lama yang
                berkas fisiknya sudah lengkap cukup mengisi &ldquo;-&rdquo; bila
                tidak ada pembaruan.
              </p>

              <div className="space-y-2.5 text-sm">
                <div className="p-3.5 rounded-2xl bg-canvas border border-border-hair/70">
                  <p className="font-semibold text-forest-deep text-xs">
                    1. Pas Foto Santri 3×4
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Unggah pas foto santri atau serahkan 2 lembar cetak saat
                    mulai mengaji.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-canvas border border-border-hair/70">
                  <p className="font-semibold text-forest-deep text-xs">
                    2. Akta Kelahiran
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Untuk memastikan kesesuaian nama lengkap dan tanggal lahir
                    santri.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-canvas border border-border-hair/70">
                  <p className="font-semibold text-forest-deep text-xs">
                    3. Kartu Keluarga (KK)
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Untuk verifikasi data orang tua atau wali santri.
                  </p>
                </div>
              </div>

              {activePrograms.length > 0 && (
                <div className="pt-2 border-t border-border-hair/70">
                  <p className="text-xs font-semibold text-forest mb-1">
                    Materi Pembelajaran Utama:
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {activePrograms.map((p) => p.nama).join(' · ')}
                  </p>
                </div>
              )}
            </div>

            {/* Syarat-Syarat Pendaftaran & Fasilitas (Matching Calendar Image) */}
            <div className="lg:col-span-7 bg-subtle/85 border border-forest/15 rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest">
                  <ShieldCheck className="w-4 h-4 text-gold" />
                  <span>PSB LPQ Al Amin Kramas · Ketentuan Resmi</span>
                </div>

                <h3 className="font-display text-2xl font-semibold text-forest-deep">
                  Syarat – Syarat Pendaftaran
                </h3>

                <ol className="space-y-2 text-sm text-ink leading-relaxed list-decimal pl-5">
                  <li>
                    Orang tua / wali calon santri baru <strong>sowan</strong>{' '}
                    (memasrahkan kepada Kepala Lembaga LPQ Al Amin Kramas).
                  </li>
                  <li>
                    Mengisi formulir pendaftaran selengkap-lengkapnya dan dapat
                    dipertanggungjawabkan kebenarannya.
                  </li>
                  <li>
                    Menyerahkan fotokopi 1×{' '}
                    <strong>Akte Kelahiran</strong>, 1×{' '}
                    <strong>Kartu Keluarga (KK)</strong>, dan{' '}
                    <strong>Pas Foto 3×4 (2 lembar)</strong> (serta melampirkan
                    fotonya di formulir daring).
                  </li>
                  <li>
                    Membayar biaya administrasi pendaftaran sebesar{' '}
                    <strong>Rp 50.000,-</strong> (rincian: Rp 10.000
                    pendaftaran 1× seumur hidup, Rp 20.000 buku prestasi/kitab
                    awal, dan Rp 20.000 iuran bulan pertama).
                  </li>
                  <li>
                    Iuran bulanan sebesar <strong>Rp 20.000,-</strong> (paling
                    lambat tanggal 10 awal bulan) serta infaq seikhlasnya.
                  </li>
                  <li>
                    Orang tua / wali menandatangani surat
                    pernyataan/persetujuan.
                  </li>
                </ol>

                {facilities.length > 0 && (
                  <div className="pt-3 border-t border-forest/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-forest">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Building2 className="w-4 h-4 text-gold" />
                      Fasilitas Lembaga:
                    </span>
                    {facilities.map((f) => (
                      <span key={f} className="inline-flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-forest" />
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-forest/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-forest-deep">
                    Info Lanjut &amp; Konfirmasi Pengurus:
                  </p>
                  <p className="text-xs text-ink-muted">
                    {primaryWaName} ({primaryWaNum}) · {secondaryWaName} (
                    {secondaryWaNum})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <a
                    href={formatWhatsAppUrl(
                      primaryWaNum,
                      `Assalamu'alaikum ${primaryWaName}, saya ingin bertanya / mengonfirmasi pengisian formulir di ${config.nama_tpq}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WA {primaryWaName}
                  </a>
                  <a
                    href={formatWhatsAppUrl(
                      secondaryWaNum,
                      `Assalamu'alaikum ${secondaryWaName}, saya ingin bertanya / mengonfirmasi pengisian formulir di ${config.nama_tpq}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-forest/20 text-forest text-xs font-semibold rounded-full hover:bg-forest hover:text-white transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WA {secondaryWaName}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </SoftReveal>
      </div>
    </div>
  );
}
