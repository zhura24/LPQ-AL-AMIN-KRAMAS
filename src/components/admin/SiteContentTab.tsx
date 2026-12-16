import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  AdminRole,
  AdminUser,
  AuditLog,
  BoardMember,
  ProgramItem,
  ScheduleItem,
  SiteConfig,
} from '../../types/tpq';
import { DEFAULT_SITE_CONFIG } from '../../data/defaultSiteConfig';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../../lib/firebase';
import { extractGoogleFormId } from '../../lib/googleForms';
import {
  buildSiteConfigPayload,
  cloneSiteConfig,
  normalizeUnits,
} from '../../lib/siteConfigPayload';
import { AuditLogsTab } from './AuditLogsTab';

export type WebsiteSection = 'kontak' | 'jadwal' | 'profil';

interface SiteContentTabProps {
  config: SiteConfig;
  admins: AdminUser[];
  logs: AuditLog[];
  logsLoading: boolean;
  section: WebsiteSection;
  adminUser: { uid: string; email: string; name: string };
}

const SECTION_HEADERS: Record<
  WebsiteSection,
  { title: string; subtitle: string }
> = {
  kontak: {
    title: 'Kontak & Pendaftaran',
    subtitle:
      'Atur status pendaftaran, dua nomor WhatsApp pengurus, alamat, dan sambutan beranda.',
  },
  jadwal: {
    title: 'Jadwal & Kegiatan',
    subtitle:
      'Perbarui jam mengaji harian, ekstra hari Sabtu, dan agenda kegiatan santri.',
  },
  profil: {
    title: 'Profil Lembaga & Admin',
    subtitle:
      'Kelola program unggulan, sejarah & pengurus lembaga, serta daftar akun admin portal.',
  },
};

export function SiteContentTab({
  config,
  admins,
  logs,
  logsLoading,
  section,
  adminUser,
}: SiteContentTabProps) {
  const [draft, setDraft] = useState<SiteConfig>(() => cloneSiteConfig(config));
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Admin invite state
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] =
    useState<AdminRole>('Admin Administrasi');
  const [adminSaving, setAdminSaving] = useState(false);
  const [adminMessage, setAdminMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isDirty) {
      setDraft(cloneSiteConfig(config));
    }
  }, [config, isDirty]);

  useEffect(() => {
    setSaveMessage(null);
  }, [section]);

  const updateDraft = (next: SiteConfig) => {
    setIsDirty(true);
    setDraft(next);
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSaving(true);

    try {
      const batch = writeBatch(db);
      const configRef = doc(db, 'site_config', 'public');
      batch.set(
        configRef,
        buildSiteConfigPayload(draft, adminUser.uid, {
          existingUnits: config.units,
          extractFormId: extractGoogleFormId,
        })
      );

      const logRef = doc(collection(db, 'audit_logs'));
      batch.set(logRef, {
        tanggal: serverTimestamp(),
        target_id: 'site_config/public',
        jenis_perubahan: `Pembaruan ${SECTION_HEADERS[section].title}`,
        ringkasan: `Memperbarui ${SECTION_HEADERS[section].title.toLowerCase()} pada website LPQ Al Amin Kramas`,
        nama_petugas: adminUser.name,
        uid_petugas: adminUser.uid,
      });

      await batch.commit();
      setIsDirty(false);
      setSaveMessage({
        type: 'success',
        text: 'Perubahan sudah disimpan dan langsung tayang di website.',
      });
    } catch (err) {
      setSaveMessage({
        type: 'error',
        text: 'Gagal menyimpan perubahan ke website.',
      });
      handleFirestoreError(err, OperationType.WRITE, 'site_config/public');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadOfficialCalendarPreset = () => {
    const existingUnits = normalizeUnits(draft.units);
    const mergedPresetUnits = (DEFAULT_SITE_CONFIG.units || []).map((u) => {
      const cur = existingUnits.find((eu) => eu.id === u.id);
      return {
        ...u,
        gform_url: cur?.gform_url || '',
        gform_id: cur?.gform_id || '',
        gform_edit_url: cur?.gform_edit_url || '',
      };
    });
    updateDraft({
      ...cloneSiteConfig(DEFAULT_SITE_CONFIG),
      pendaftaran_dibuka: draft.pendaftaran_dibuka,
      gform_url: draft.gform_url || '',
      gform_id: draft.gform_id || '',
      gform_edit_url: draft.gform_edit_url || '',
      units: mergedPresetUnits.map((u) => ({ ...u })),
    });
    setSaveMessage({
      type: 'success',
      text: 'Data resmi kalender LPQ berhasil dimuat (link Google Form Anda tetap aman). Klik "Simpan & Tayangkan ke Website" di bawah untuk menyimpan.',
    });
  };

  const addProgram = () => {
    const newItem: ProgramItem = {
      id: `prog-${Date.now()}`,
      nama: 'Program Baru',
      deskripsi: 'Deskripsi singkat program pembelajaran.',
      catatan: '',
      aktif: true,
    };
    updateDraft({ ...draft, programs: [...draft.programs, newItem] });
  };

  const updateProgram = (index: number, patch: Partial<ProgramItem>) => {
    const updated = draft.programs.map((p, i) =>
      i === index ? { ...p, ...patch } : p
    );
    updateDraft({ ...draft, programs: updated });
  };

  const removeProgram = (index: number) => {
    updateDraft({
      ...draft,
      programs: draft.programs.filter((_, i) => i !== index),
    });
  };

  const addSchedule = () => {
    const newRow: ScheduleItem = {
      id: `sched-${Date.now()}`,
      hari: 'Senin – Jumat',
      waktu: '16.00 – 17.30 WIB',
      kelas: 'Kelas Mengaji Yanbu’a',
      pengajar: 'Dewan Asatidz LPQ Al Amin',
    };
    updateDraft({ ...draft, schedules: [...draft.schedules, newRow] });
  };

  const updateSchedule = (index: number, patch: Partial<ScheduleItem>) => {
    const updated = draft.schedules.map((s, i) =>
      i === index ? { ...s, ...patch } : s
    );
    updateDraft({ ...draft, schedules: updated });
  };

  const removeSchedule = (index: number) => {
    updateDraft({
      ...draft,
      schedules: draft.schedules.filter((_, i) => i !== index),
    });
  };

  const updateBoardList = (
    field: 'dewan_pengurus' | 'paguyuban_wali',
    index: number,
    patch: Partial<BoardMember>
  ) => {
    const list = [...(draft[field] || [])];
    list[index] = { ...list[index], ...patch };
    updateDraft({ ...draft, [field]: list });
  };

  const addBoardMember = (field: 'dewan_pengurus' | 'paguyuban_wali') => {
    const list = [...(draft[field] || []), { jabatan: 'Bidang', nama: '' }];
    updateDraft({ ...draft, [field]: list });
  };

  const removeBoardMember = (
    field: 'dewan_pengurus' | 'paguyuban_wali',
    index: number
  ) => {
    const list = (draft[field] || []).filter((_, i) => i !== index);
    updateDraft({ ...draft, [field]: list });
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setAdminMessage(null);
    const email = newAdminEmail.trim().toLowerCase();
    const nama = newAdminName.trim();
    if (!email.includes('@') || nama.length < 2) {
      setAdminMessage({
        type: 'error',
        text: 'Masukkan alamat email Google dan nama pengurus yang valid (minimal 2 huruf).',
      });
      return;
    }

    setAdminSaving(true);
    try {
      await setDoc(doc(db, 'admins', email), {
        email,
        nama: nama.slice(0, 120),
        peran: newAdminRole,
        created_at: serverTimestamp(),
      });
      setNewAdminEmail('');
      setNewAdminName('');
      setAdminMessage({
        type: 'success',
        text: `Akses pengurus untuk ${email} berhasil ditambahkan.`,
      });
    } catch (err) {
      setAdminMessage({
        type: 'error',
        text: 'Gagal menambahkan akses pengurus. Periksa izin akun Anda.',
      });
      handleFirestoreError(err, OperationType.WRITE, `admins/${email}`);
    } finally {
      setAdminSaving(false);
    }
  };

  const handleRemoveAdmin = async (adminId: string) => {
    if (adminId === BOOTSTRAPPED_ADMIN_EMAIL || adminId === adminUser.uid) {
      return;
    }
    setAdminMessage(null);
    try {
      await deleteDoc(doc(db, 'admins', adminId));
      setAdminMessage({
        type: 'success',
        text: `Akses pengurus (${adminId}) berhasil dihapus.`,
      });
    } catch (err) {
      setAdminMessage({
        type: 'error',
        text: 'Gagal menghapus akses pengurus.',
      });
      handleFirestoreError(err, OperationType.DELETE, `admins/${adminId}`);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-canvas border border-border-hair/80 rounded-2xl focus:outline-none focus:border-forest';

  const headerInfo = SECTION_HEADERS[section];

  return (
    <div className="space-y-6 min-w-0">
      {/* Clean Single-Level Page Header */}
      <div className="card-soft rounded-3xl p-6 sm:p-7">
        <h2 className="font-display text-2xl font-semibold text-forest-deep">
          {headerInfo.title}
        </h2>
        <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
          {headerInfo.subtitle}
        </p>
      </div>

      {saveMessage && (
        <div
          className={`p-4 rounded-2xl border text-sm ${
            saveMessage.type === 'success'
              ? 'bg-subtle border-forest/20 text-forest'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {saveMessage.text}
        </div>
      )}

      <form onSubmit={handleSaveConfig} className="space-y-6">
        {/* SECTION: Kontak & Pendaftaran */}
        {section === 'kontak' && (
          <div className="space-y-6">
            <section className="card-soft rounded-3xl p-6 sm:p-7 space-y-5 overflow-x-clip">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-hair/70">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold text-forest-deep">
                    Status Pendaftaran &amp; Kontak WhatsApp
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Tampilkan dua nomor WhatsApp pengurus dan atur apakah
                    formulir pendaftaran sedang dibuka atau ditutup.
                  </p>
                </div>

                <label className="inline-flex items-center gap-3 px-4 py-2.5 bg-canvas rounded-2xl border border-border-hair/80 text-xs font-semibold text-forest cursor-pointer self-start sm:self-auto whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={draft.pendaftaran_dibuka}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        pendaftaran_dibuka: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-forest shrink-0"
                  />
                  <span>
                    {draft.pendaftaran_dibuka
                      ? 'Pendaftaran Dibuka'
                      : 'Pendaftaran Ditutup Sementara'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Nama Kontak 1
                  </label>
                  <input
                    type="text"
                    value={draft.nama_kontak_utama || ''}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        nama_kontak_utama: e.target.value,
                      })
                    }
                    placeholder="Bpk Misbachul Munir"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Nomor WhatsApp 1
                  </label>
                  <input
                    type="text"
                    value={draft.no_whatsapp}
                    onChange={(e) =>
                      updateDraft({ ...draft, no_whatsapp: e.target.value })
                    }
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Nama Kontak 2
                  </label>
                  <input
                    type="text"
                    value={draft.nama_kontak_kedua || ''}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        nama_kontak_kedua: e.target.value,
                      })
                    }
                    placeholder="Bpk Aunur Rofiq"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Nomor WhatsApp 2
                  </label>
                  <input
                    type="text"
                    value={draft.no_whatsapp_kedua || ''}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        no_whatsapp_kedua: e.target.value,
                      })
                    }
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Jam Mengaji / Pelayanan
                  </label>
                  <input
                    type="text"
                    value={draft.jam_pelayanan}
                    onChange={(e) =>
                      updateDraft({ ...draft, jam_pelayanan: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Keterangan Gelombang Pendaftaran
                  </label>
                  <input
                    type="text"
                    value={draft.periode_pendaftaran}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        periode_pendaftaran: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Alamat Lengkap Lembaga
                  </label>
                  <input
                    type="text"
                    value={draft.alamat}
                    onChange={(e) =>
                      updateDraft({ ...draft, alamat: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Titik Peta Google Maps
                  </label>
                  <input
                    type="text"
                    value={draft.maps_query}
                    onChange={(e) =>
                      updateDraft({ ...draft, maps_query: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Ringkasan Ketentuan Pendaftaran
                  </label>
                  <textarea
                    rows={2}
                    value={draft.ketentuan_pendaftaran}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        ketentuan_pendaftaran: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <section className="card-soft rounded-3xl p-6 sm:p-7 space-y-4">
              <div className="pb-3 border-b border-border-hair/70">
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Kalimat Sambutan Halaman Depan
                </h3>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Judul Besar Beranda
                </label>
                <input
                  type="text"
                  value={draft.sambutan_judul}
                  onChange={(e) =>
                    updateDraft({ ...draft, sambutan_judul: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Kalimat Pengantar
                </label>
                <textarea
                  rows={2}
                  value={draft.sambutan_subjudul}
                  onChange={(e) =>
                    updateDraft({ ...draft, sambutan_subjudul: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </section>
          </div>
        )}

        {/* SECTION: Jadwal & Kegiatan */}
        {section === 'jadwal' && (
          <div className="space-y-6">
            <section className="card-soft rounded-3xl p-6 sm:p-7 space-y-5 overflow-x-clip">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-hair/70">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold text-forest-deep">
                    Jadwal Mengaji &amp; Ekstrakurikuler
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Ubah hari, jam, nama kelas/unit, atau nama pembimbing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addSchedule}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-subtle text-forest rounded-full hover:bg-[#E1ECE4] cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  Tambah Jadwal Baru
                </button>
              </div>

              <div className="space-y-3.5">
                {draft.schedules.map((row, idx) => (
                  <div
                    key={row.id}
                    className="p-4 sm:p-5 bg-canvas rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 sm:items-end"
                  >
                    <div className="sm:col-span-3 min-w-0">
                      <label className="block text-xs text-ink-muted mb-1">
                        Hari
                      </label>
                      <input
                        type="text"
                        value={row.hari}
                        onChange={(e) =>
                          updateSchedule(idx, { hari: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-border-hair rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-3 min-w-0">
                      <label className="block text-xs text-ink-muted mb-1">
                        Jam Mengaji
                      </label>
                      <input
                        type="text"
                        value={row.waktu}
                        onChange={(e) =>
                          updateSchedule(idx, { waktu: e.target.value })
                        }
                        className="w-full px-3 py-2 font-mono text-xs bg-white border border-border-hair rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-3 min-w-0">
                      <label className="block text-xs text-ink-muted mb-1">
                        Unit / Kelas
                      </label>
                      <input
                        type="text"
                        value={row.kelas}
                        onChange={(e) =>
                          updateSchedule(idx, { kelas: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-border-hair rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-2 min-w-0">
                      <label className="block text-xs text-ink-muted mb-1">
                        Pembimbing
                      </label>
                      <input
                        type="text"
                        value={row.pengajar}
                        onChange={(e) =>
                          updateSchedule(idx, { pengajar: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-border-hair rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        aria-label="Hapus jadwal"
                        onClick={() => removeSchedule(idx)}
                        className="p-2.5 text-red-700 hover:bg-red-50 rounded-xl cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card-soft rounded-3xl p-6 sm:p-7 space-y-5">
              <div className="pb-3 border-b border-border-hair/70">
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Agenda Kegiatan Santri (1 poin per baris)
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Kegiatan Harian
                  </label>
                  <textarea
                    rows={5}
                    value={(draft.kegiatan_harian || []).join('\n')}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        kegiatan_harian: e.target.value.split('\n'),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Kegiatan Mingguan &amp; Bulanan
                  </label>
                  <textarea
                    rows={5}
                    value={(draft.kegiatan_mingguan_bulanan || []).join('\n')}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        kegiatan_mingguan_bulanan: e.target.value.split('\n'),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Kegiatan Tahunan
                  </label>
                  <textarea
                    rows={5}
                    value={(draft.kegiatan_tahunan || []).join('\n')}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        kegiatan_tahunan: e.target.value.split('\n'),
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {/* SECTION: Profil Lembaga */}
        {section === 'profil' && (
          <div className="space-y-6">
            <div className="card-soft rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-gold/30 overflow-x-clip">
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-semibold text-forest-deep">
                  Data Resmi Kalender &amp; Brosur LPQ Al Amin Kramas
                </p>
                <p className="text-xs text-ink-muted">
                  Muat ulang teks sejarah, legalitas, visi misi, dan susunan
                  pengurus sesuai brosur resmi (link Google Form tetap aman).
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadOfficialCalendarPreset}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-gold-soft border border-gold/40 text-gold-deep text-xs font-semibold rounded-full hover:bg-[#efe4cc] cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                Muat Profil Kalender LPQ
              </button>
            </div>

            <section className="card-soft rounded-3xl p-6 sm:p-7 space-y-5 overflow-x-clip">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-border-hair/70">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold text-forest-deep">
                    Program Unggulan LPQ
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Program bertanda Tampil akan muncul di halaman depan website.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addProgram}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-subtle text-forest rounded-full hover:bg-[#E1ECE4] cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  Tambah Program
                </button>
              </div>

              <div className="space-y-3.5">
                {draft.programs.map((prog, idx) => (
                  <div
                    key={prog.id}
                    className="p-4 sm:p-5 bg-canvas rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 sm:items-end text-sm"
                  >
                    <div className="sm:col-span-4 min-w-0">
                      <label className="block text-xs text-ink-muted mb-1">
                        Nama Program
                      </label>
                      <input
                        type="text"
                        value={prog.nama}
                        onChange={(e) =>
                          updateProgram(idx, { nama: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-border-hair rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-5 min-w-0">
                      <label className="block text-xs text-ink-muted mb-1">
                        Keterangan Singkat
                      </label>
                      <input
                        type="text"
                        value={prog.deskripsi}
                        onChange={(e) =>
                          updateProgram(idx, { deskripsi: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-border-hair rounded-xl"
                      />
                    </div>
                    <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-3 min-h-[38px]">
                      <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={prog.aktif}
                          onChange={(e) =>
                            updateProgram(idx, { aktif: e.target.checked })
                          }
                          className="w-4 h-4 accent-forest"
                        />
                        <span>Tampil</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeProgram(idx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-red-700 hover:bg-red-50 rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card-soft rounded-3xl p-6 sm:p-7 space-y-4">
              <div className="pb-3 border-b border-border-hair/70">
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Identitas Lembaga, Legalitas, Visi &amp; Sejarah
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Nama Lembaga
                  </label>
                  <input
                    type="text"
                    value={draft.nama_tpq}
                    onChange={(e) =>
                      updateDraft({ ...draft, nama_tpq: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Naungan Yayasan
                  </label>
                  <input
                    type="text"
                    value={draft.nama_yayasan}
                    onChange={(e) =>
                      updateDraft({ ...draft, nama_yayasan: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Akta Notaris
                  </label>
                  <input
                    type="text"
                    value={draft.akte_notaris || ''}
                    onChange={(e) =>
                      updateDraft({ ...draft, akte_notaris: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    SK Menkumham RI
                  </label>
                  <input
                    type="text"
                    value={draft.sk_kemenkumham || ''}
                    onChange={(e) =>
                      updateDraft({ ...draft, sk_kemenkumham: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Pimpinan / Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={draft.penanggung_jawab}
                    onChange={(e) =>
                      updateDraft({ ...draft, penanggung_jawab: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Tanggal Berdiri
                  </label>
                  <input
                    type="text"
                    value={draft.tahun_berdiri}
                    onChange={(e) =>
                      updateDraft({ ...draft, tahun_berdiri: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Visi Lembaga
                  </label>
                  <textarea
                    rows={3}
                    value={draft.visi}
                    onChange={(e) =>
                      updateDraft({ ...draft, visi: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Misi Lembaga (1 poin per baris)
                  </label>
                  <textarea
                    rows={4}
                    value={draft.misi.join('\n')}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        misi: e.target.value.split('\n'),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1.5">
                      Keunggulan Lembaga (1 poin per baris)
                    </label>
                    <textarea
                      rows={3}
                      value={(draft.keunggulan || []).join('\n')}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          keunggulan: e.target.value.split('\n'),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1.5">
                      Fasilitas (1 poin per baris)
                    </label>
                    <textarea
                      rows={2}
                      value={(draft.fasilitas || []).join('\n')}
                      onChange={(e) =>
                        updateDraft({
                          ...draft,
                          fasilitas: e.target.value.split('\n'),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Sejarah Berdirinya LPQ Al Amin Kramas
                  </label>
                  <textarea
                    rows={5}
                    value={draft.sejarah_singkat}
                    onChange={(e) =>
                      updateDraft({ ...draft, sejarah_singkat: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Dewan Pengurus & Paguyuban Wali Santri */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <section className="card-soft rounded-3xl p-6 space-y-4 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-hair/70">
                  <h3 className="font-display text-lg font-semibold text-forest-deep">
                    Dewan Pengurus LPQ
                  </h3>
                  <button
                    type="button"
                    onClick={() => addBoardMember('dewan_pengurus')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-subtle text-forest rounded-full cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    Tambah
                  </button>
                </div>
                <div className="space-y-2.5">
                  {(draft.dewan_pengurus || []).map((m, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:items-center"
                    >
                      <input
                        type="text"
                        value={m.jabatan}
                        onChange={(e) =>
                          updateBoardList('dewan_pengurus', idx, {
                            jabatan: e.target.value,
                          })
                        }
                        placeholder="Jabatan"
                        className="sm:col-span-4 px-2.5 py-2 text-xs bg-canvas border border-border-hair rounded-xl min-w-0"
                      />
                      <div className="sm:col-span-8 flex items-center gap-2 min-w-0">
                        <input
                          type="text"
                          value={m.nama}
                          onChange={(e) =>
                            updateBoardList('dewan_pengurus', idx, {
                              nama: e.target.value,
                            })
                          }
                          placeholder="Nama"
                          className="flex-1 min-w-0 px-2.5 py-2 text-xs bg-canvas border border-border-hair rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => removeBoardMember('dewan_pengurus', idx)}
                          className="p-2 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
                          aria-label="Hapus baris"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card-soft rounded-3xl p-6 space-y-4 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-hair/70">
                  <h3 className="font-display text-lg font-semibold text-forest-deep">
                    Paguyuban Wali Santri
                  </h3>
                  <button
                    type="button"
                    onClick={() => addBoardMember('paguyuban_wali')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-gold-soft text-gold-deep rounded-full cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    Tambah
                  </button>
                </div>
                <div className="space-y-2.5">
                  {(draft.paguyuban_wali || []).map((m, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:items-center"
                    >
                      <input
                        type="text"
                        value={m.jabatan}
                        onChange={(e) =>
                          updateBoardList('paguyuban_wali', idx, {
                            jabatan: e.target.value,
                          })
                        }
                        placeholder="Jabatan"
                        className="sm:col-span-4 px-2.5 py-2 text-xs bg-canvas border border-border-hair rounded-xl min-w-0"
                      />
                      <div className="sm:col-span-8 flex items-center gap-2 min-w-0">
                        <input
                          type="text"
                          value={m.nama}
                          onChange={(e) =>
                            updateBoardList('paguyuban_wali', idx, {
                              nama: e.target.value,
                            })
                          }
                          placeholder="Nama"
                          className="flex-1 min-w-0 px-2.5 py-2 text-xs bg-canvas border border-border-hair rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => removeBoardMember('paguyuban_wali', idx)}
                          className="p-2 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
                          aria-label="Hapus baris"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-forest text-white text-sm font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4 shrink-0" />
            {saving ? 'Menyimpan...' : 'Simpan & Tayangkan ke Website'}
          </button>
        </div>
      </form>

      {/* Admin Portal Accounts & Activity Logs directly inside Profil & Admin */}
      {section === 'profil' && (
        <div className="space-y-8 pt-4 border-t border-border-hair/70">
          <section className="card-soft rounded-3xl p-6 sm:p-7 space-y-5 overflow-x-clip">
            <div className="pb-3 border-b border-border-hair/70 flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-forest shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Daftar Akun Google Pengurus (Tambah Admin)
                </h3>
                <p className="text-xs text-ink-muted">
                  Tambahkan alamat email Google pengurus lain agar bisa ikut
                  masuk ke Portal Pengurus.
                </p>
              </div>
            </div>

            {adminMessage && (
              <div
                className={`p-3.5 rounded-2xl border text-xs ${
                  adminMessage.type === 'success'
                    ? 'bg-subtle border-forest/20 text-forest'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {adminMessage.text}
              </div>
            )}

            <form
              onSubmit={handleAddAdmin}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-sm bg-canvas rounded-2xl p-4 sm:p-5"
            >
              <div className="sm:col-span-4 min-w-0">
                <label className="block text-xs text-ink-muted mb-1">
                  Email Google Pengurus
                </label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="ustadz@gmail.com"
                  className="w-full px-3 py-2 bg-white border border-border-hair rounded-xl"
                />
              </div>
              <div className="sm:col-span-3 min-w-0">
                <label className="block text-xs text-ink-muted mb-1">
                  Nama Pengurus
                </label>
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="w-full px-3 py-2 bg-white border border-border-hair rounded-xl"
                />
              </div>
              <div className="sm:col-span-3 min-w-0">
                <label className="block text-xs text-ink-muted mb-1">
                  Tugas
                </label>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                  className="w-full px-3 py-2 bg-white border border-border-hair rounded-xl"
                >
                  <option value="Admin Administrasi">Admin Administrasi</option>
                  <option value="Pengelola Website">Pengelola Website</option>
                  <option value="Penanggung Jawab">Penanggung Jawab</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={adminSaving}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-forest text-white text-xs font-semibold rounded-xl hover:bg-forest-deep cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  Tambah
                </button>
              </div>
            </form>

            <div className="divide-y divide-border-hair/70 border border-border-hair/70 rounded-2xl overflow-hidden">
              <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-canvas">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink break-all">
                    {BOOTSTRAPPED_ADMIN_EMAIL}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Akun Utama Pengelola · Penanggung Jawab
                  </p>
                </div>
                <span className="text-xs font-semibold text-forest whitespace-nowrap">
                  Utama
                </span>
              </div>
              {admins.map((a) => (
                <div
                  key={a.id}
                  className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-white"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{a.nama}</p>
                    <p className="text-xs text-ink-muted break-all">
                      {a.email} · {a.peran}
                    </p>
                  </div>
                  {a.id !== BOOTSTRAPPED_ADMIN_EMAIL &&
                    a.id !== adminUser.uid && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAdmin(a.id)}
                        className="text-xs font-semibold text-red-700 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Hapus Akses
                      </button>
                    )}
                </div>
              ))}
            </div>
          </section>

          <AuditLogsTab logs={logs} loading={logsLoading} />
        </div>
      )}
    </div>
  );
}
