import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CalendarHeart,
  CheckCircle2,
  Clock,
  Feather,
  HeartHandshake,
  Sprout,
  Sun,
} from 'lucide-react';
import type { PublicPage, SiteConfig } from '../types/tpq';
import {
  IslamicPageBanner,
  KhatamDivider,
  RubElHizbEmblem,
  SoftReveal,
} from './IslamicOrnaments';

interface ProgramsSchedulePageProps {
  config: SiteConfig;
  onNavigate: (page: PublicPage) => void;
}

const PROGRAM_ICONS = [
  BookOpen,
  BookMarked,
  HeartHandshake,
  Feather,
  Sprout,
  Award,
];

export function ProgramsSchedulePage({
  config,
  onNavigate,
}: ProgramsSchedulePageProps) {
  const [selectedDay, setSelectedDay] = useState<string>('Semua');

  const go = (page: PublicPage) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activePrograms = config.programs.filter((p) => p.aktif);

  const dayFilters = useMemo(() => {
    const days = Array.from(new Set(config.schedules.map((s) => s.hari)));
    return ['Semua', ...days];
  }, [config.schedules]);

  const effectiveSelectedDay = dayFilters.includes(selectedDay)
    ? selectedDay
    : 'Semua';

  const filteredSchedules = useMemo(() => {
    if (effectiveSelectedDay === 'Semua') return config.schedules;
    return config.schedules.filter((s) => s.hari === effectiveSelectedDay);
  }, [config.schedules, effectiveSelectedDay]);

  const dailyActivities = config.kegiatan_harian || [];
  const weeklyMonthlyActivities = config.kegiatan_mingguan_bulanan || [];
  const annualActivities = config.kegiatan_tahunan || [];

  return (
    <div>
      <IslamicPageBanner
        kicker="Kurikulum Metode Yanbu'a · TKQ · TPQ · TQA"
        title="Program Unggulan, Jadwal & Kegiatan"
        subtitle="Pembelajaran Al-Qur’an diselenggarakan setiap Senin hingga Jumat pukul 16.00 – 17.30 WIB serta ekstrakurikuler pada hari Sabtu."
        rightSlot={
          <button
            type="button"
            onClick={() => go('pendaftaran')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gold text-forest-deep text-xs font-semibold rounded-full hover:bg-gold-hover transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {config.pendaftaran_dibuka
              ? 'Daftar / Pendataan Santri'
              : 'Info Pendaftaran'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-14 space-y-12 sm:space-y-14">
        {/* 1. 6 Program Unggulan */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
                <RubElHizbEmblem className="w-3.5 h-3.5 shrink-0" />
                <span>6 Program Unggulan</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
                Kurikulum &amp; Materi
              </h2>
            </div>
            <span className="text-xs text-ink-muted tabular-nums">
              {activePrograms.length} program aktif
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {activePrograms.length === 0 ? (
              <div className="sm:col-span-2 lg:col-span-3 card-soft rounded-3xl p-8 text-center text-sm text-ink-muted">
                Belum ada program aktif yang ditampilkan saat ini.
              </div>
            ) : (
              activePrograms.map((prog, index) => {
                const Icon = PROGRAM_ICONS[index % PROGRAM_ICONS.length];
                return (
                  <SoftReveal key={prog.id} delay={index * 0.04} className="h-full">
                    <article className="h-full card-soft card-soft-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="font-mono text-xs text-gold-deep tabular-nums">
                            Program {String(index + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-semibold text-forest-deep">
                          {prog.nama}
                        </h3>
                        <p className="text-sm text-ink-muted leading-relaxed">
                          {prog.deskripsi}
                        </p>
                      </div>
                      {prog.catatan && (
                        <p className="pt-3.5 border-t border-border-hair/70 text-xs text-forest font-medium">
                          {prog.catatan}
                        </p>
                      )}
                    </article>
                  </SoftReveal>
                );
              })
            )}
          </div>
        </section>

        <KhatamDivider />

        {/* 2. Jadwal Mengaji & Ekstrakurikuler */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
                Waktu Pendidikan per Unit
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                {config.jam_pelayanan}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-subtle rounded-2xl max-w-full">
              {dayFilters.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`inline-flex items-center justify-center px-4 py-2 min-h-11 sm:min-h-0 text-xs font-medium rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    effectiveSelectedDay === day
                      ? 'bg-forest text-white font-semibold shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {filteredSchedules.length === 0 ? (
              <div className="md:col-span-3 card-soft rounded-3xl p-8 text-center text-sm text-ink-muted">
                Belum ada jadwal untuk hari yang dipilih.
              </div>
            ) : (
              filteredSchedules.map((row, idx) => (
                <SoftReveal key={row.id} delay={idx * 0.04} className="h-full">
                  <div className="h-full card-soft card-soft-hover rounded-3xl p-6 sm:p-7 space-y-4 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-gold-deep uppercase tracking-wider">
                          {row.hari}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-forest tabular-nums">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          {row.waktu}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-forest-deep leading-snug">
                        {row.kelas}
                      </h3>
                    </div>
                    <p className="pt-3.5 border-t border-border-hair/70 text-xs text-ink-muted">
                      Pembimbing:{' '}
                      <strong className="text-ink">{row.pengajar}</strong>
                    </p>
                  </div>
                </SoftReveal>
              ))
            )}
          </div>
        </section>

        <KhatamDivider />

        {/* 3. Rangkaian Kegiatan Harian, Mingguan/Bulanan, dan Tahunan */}
        <section className="space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-gold-deep">
              <CalendarHeart className="w-4 h-4 shrink-0" />
              <span>Agenda &amp; Pembinaan Santri</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
              Kegiatan
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <SoftReveal className="h-full">
              <div className="h-full card-soft rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-2.5 text-forest">
                  <Sun className="w-5 h-5 text-gold shrink-0" />
                  <h3 className="font-display text-lg font-semibold">
                    Kegiatan Harian
                  </h3>
                </div>
                <ul className="space-y-2.5 text-sm text-ink-muted">
                  {dailyActivities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </SoftReveal>

            <SoftReveal delay={0.05} className="h-full">
              <div className="h-full card-soft rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-2.5 text-forest">
                  <Clock className="w-5 h-5 text-gold shrink-0" />
                  <h3 className="font-display text-lg font-semibold">
                    Mingguan &amp; Bulanan
                  </h3>
                </div>
                <ul className="space-y-2.5 text-sm text-ink-muted">
                  {weeklyMonthlyActivities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </SoftReveal>

            <SoftReveal delay={0.1} className="h-full">
              <div className="h-full card-soft rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-2.5 text-forest">
                  <Award className="w-5 h-5 text-gold shrink-0" />
                  <h3 className="font-display text-lg font-semibold">
                    Kegiatan Tahunan
                  </h3>
                </div>
                <ul className="space-y-2.5 text-sm text-ink-muted">
                  {annualActivities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </SoftReveal>
          </div>
        </section>

        {/* Bottom CTA */}
        <SoftReveal>
          <section className="bg-forest-deep bg-islamic-lattice-dark text-canvas rounded-3xl p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_18px_40px_-20px_rgba(15,61,46,0.45)] overflow-x-clip">
            <div className="space-y-1.5 max-w-xl min-w-0">
              <h3 className="font-display text-2xl font-semibold text-white">
                {config.pendaftaran_dibuka
                  ? config.periode_pendaftaran
                  : 'Pendaftaran Sedang Ditutup Sementara'}
              </h3>
              <p className="text-sm text-white/80 line-clamp-2">
                {config.pendaftaran_dibuka
                  ? config.ketentuan_pendaftaran
                  : 'Hubungi pengurus melalui WhatsApp untuk jadwal gelombang berikutnya.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => go('pendaftaran')}
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-gold text-forest-deep text-sm font-semibold rounded-full hover:bg-gold-hover transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              {config.pendaftaran_dibuka
                ? 'Pilih Formulir TKQ / TPQ / TQA'
                : 'Info Pendaftaran'}
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </section>
        </SoftReveal>
      </div>
    </div>
  );
}
