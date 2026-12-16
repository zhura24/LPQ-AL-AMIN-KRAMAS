import { serverTimestamp } from 'firebase/firestore';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import type {
  BoardMember,
  LpqUnit,
  SiteConfig,
  UnitCode,
} from '../types/tpq';
import { DEFAULT_UNIT_META } from './googleForms';

// Emits exactly the fields firestore.rules validates for `units[]`. Legacy
// documents with extra keys used to be spread through and would now be
// rejected on save, so the shape is built explicitly and clipped to the rule
// length caps.
const clip = (value: string | undefined, max: number): string =>
  (value || '').trim().slice(0, max);

export function normalizeUnits(sourceUnits?: LpqUnit[]): LpqUnit[] {
  const order: UnitCode[] = ['TKQ', 'TPQ', 'TQA'];
  return order.map((code) => {
    const existing = sourceUnits?.find((u) => u.id === code);
    const fallback =
      DEFAULT_SITE_CONFIG.units?.find((u) => u.id === code) || {
        ...DEFAULT_UNIT_META[code],
        gform_url: '',
        gform_id: '',
        gform_edit_url: '',
      };
    return {
      id: code,
      nama: clip(existing?.nama ?? fallback.nama, 80),
      kepanjangan: clip(existing?.kepanjangan ?? fallback.kepanjangan, 120),
      nspq: clip(existing?.nspq ?? fallback.nspq, 40),
      rentang_usia: clip(existing?.rentang_usia ?? fallback.rentang_usia, 60),
      deskripsi: clip(existing?.deskripsi ?? fallback.deskripsi, 400),
      gform_url: clip(existing?.gform_url ?? '', 350),
      gform_id: clip(existing?.gform_id ?? '', 128),
      gform_edit_url: clip(existing?.gform_edit_url ?? '', 350),
    };
  });
}

export function cloneSiteConfig(source: SiteConfig): SiteConfig {
  return {
    ...DEFAULT_SITE_CONFIG,
    ...source,
    no_whatsapp_kedua:
      source.no_whatsapp_kedua ?? DEFAULT_SITE_CONFIG.no_whatsapp_kedua ?? '',
    nama_kontak_utama:
      source.nama_kontak_utama ?? DEFAULT_SITE_CONFIG.nama_kontak_utama ?? '',
    nama_kontak_kedua:
      source.nama_kontak_kedua ?? DEFAULT_SITE_CONFIG.nama_kontak_kedua ?? '',
    akte_notaris:
      source.akte_notaris ?? DEFAULT_SITE_CONFIG.akte_notaris ?? '',
    sk_kemenkumham:
      source.sk_kemenkumham ?? DEFAULT_SITE_CONFIG.sk_kemenkumham ?? '',
    misi: [...(source.misi || DEFAULT_SITE_CONFIG.misi)],
    nilai_lembaga: [
      ...(source.nilai_lembaga || DEFAULT_SITE_CONFIG.nilai_lembaga),
    ],
    units: normalizeUnits(source.units),
    keunggulan: [
      ...(source.keunggulan || DEFAULT_SITE_CONFIG.keunggulan || []),
    ],
    fasilitas: [...(source.fasilitas || DEFAULT_SITE_CONFIG.fasilitas || [])],
    kegiatan_harian: [
      ...(source.kegiatan_harian || DEFAULT_SITE_CONFIG.kegiatan_harian || []),
    ],
    kegiatan_mingguan_bulanan: [
      ...(source.kegiatan_mingguan_bulanan ||
        DEFAULT_SITE_CONFIG.kegiatan_mingguan_bulanan ||
        []),
    ],
    kegiatan_tahunan: [
      ...(source.kegiatan_tahunan || DEFAULT_SITE_CONFIG.kegiatan_tahunan || []),
    ],
    dewan_pengurus: (
      source.dewan_pengurus ||
      DEFAULT_SITE_CONFIG.dewan_pengurus ||
      []
    ).map((m) => ({ ...m })),
    paguyuban_wali: (
      source.paguyuban_wali ||
      DEFAULT_SITE_CONFIG.paguyuban_wali ||
      []
    ).map((m) => ({ ...m })),
    programs: (source.programs || []).map((p) => ({ ...p })),
    schedules: (source.schedules || []).map((s) => ({ ...s })),
  };
}

export function sanitizeUnitsForFirestore(
  unitsInput: LpqUnit[],
  existingUnits?: LpqUnit[],
  extractFormId?: (url: string) => string
): LpqUnit[] {
  return normalizeUnits(unitsInput).map((u) => {
    const cleanUrl = (u.gform_url || '').trim().slice(0, 350);
    const prevUnit = existingUnits?.find((cu) => cu.id === u.id);
    const extracted = extractFormId && cleanUrl ? extractFormId(cleanUrl) : '';
    const derivedId =
      (u.gform_id || '').trim() ||
      (cleanUrl
        ? extracted ||
          (cleanUrl === (prevUnit?.gform_url || '').trim()
            ? prevUnit?.gform_id || ''
            : '')
        : '');
    const derivedEdit =
      (u.gform_edit_url || '').trim() ||
      (cleanUrl
        ? derivedId
          ? `https://docs.google.com/forms/d/${encodeURIComponent(derivedId)}/edit`
          : cleanUrl === (prevUnit?.gform_url || '').trim()
            ? prevUnit?.gform_edit_url || ''
            : ''
        : '');

    return {
      id: u.id,
      nama: u.nama.trim().slice(0, 80),
      kepanjangan: u.kepanjangan.trim().slice(0, 120),
      nspq: u.nspq.trim().slice(0, 40),
      rentang_usia: u.rentang_usia.trim().slice(0, 60),
      deskripsi: u.deskripsi.trim().slice(0, 400),
      gform_url: cleanUrl,
      gform_id: derivedId.slice(0, 128),
      gform_edit_url: derivedEdit.slice(0, 350),
    };
  });
}

export function buildSiteConfigPayload(
  source: SiteConfig,
  updatedByUid: string,
  options?: {
    unitOverrides?: Partial<Record<UnitCode, Partial<LpqUnit>>>;
    existingUnits?: LpqUnit[];
    extractFormId?: (url: string) => string;
  }
) {
  const mergedUnits = normalizeUnits(source.units).map((u) =>
    options?.unitOverrides?.[u.id]
      ? { ...u, ...options.unitOverrides[u.id] }
      : u
  );
  const cleanUnits = sanitizeUnitsForFirestore(
    mergedUnits,
    options?.existingUnits,
    options?.extractFormId
  );
  const primaryUnit =
    cleanUnits.find((u) => u.id === 'TPQ' && u.gform_url) ||
    cleanUnits.find((u) => u.gform_url) ||
    cleanUnits[1];

  const fallbackRawUrl = (
    primaryUnit?.gform_url ||
    source.gform_url ||
    ''
  ).trim();
  const fallbackId = (primaryUnit?.gform_id || source.gform_id || '').trim();
  const fallbackEdit = (
    primaryUnit?.gform_edit_url ||
    source.gform_edit_url ||
    ''
  ).trim();

  const cleanStringList = (
    items: string[] | undefined,
    maxItems: number,
    maxLen: number
  ) =>
    (items || [])
      .map((item) => item.trim().slice(0, maxLen))
      .filter((item) => item.length > 0)
      .slice(0, maxItems);

  const cleanBoardList = (items: BoardMember[] | undefined) =>
    (items || [])
      .map((m) => ({
        jabatan: (m.jabatan || '').trim().slice(0, 80),
        nama: (m.nama || '').trim().slice(0, 160),
      }))
      .filter((m) => m.jabatan.length > 0 || m.nama.length > 0)
      .slice(0, 20);

  return {
    nama_tpq: (source.nama_tpq.trim() || 'LPQ Al Amin Kramas').slice(0, 100),
    nama_yayasan: (
      source.nama_yayasan.trim() || 'Yayasan Bustanul Ulum Al Mubarak Kramas'
    ).slice(0, 160),
    alamat: (
      source.alamat.trim() ||
      'Jl. Mulawarman Utara II RT 001 RW 003, Kel. Kramas, Kec. Tembalang, Kota Semarang 50278'
    ).slice(0, 300),
    kelurahan_kecamatan: source.kelurahan_kecamatan.trim().slice(0, 160),
    penanggung_jawab: source.penanggung_jawab.trim().slice(0, 120),
    tahun_berdiri: source.tahun_berdiri.trim().slice(0, 60),
    sejarah_singkat: source.sejarah_singkat.trim().slice(0, 4000),
    visi: source.visi.trim().slice(0, 1200),
    misi: cleanStringList(source.misi, 12, 300),
    nilai_lembaga: cleanStringList(source.nilai_lembaga, 12, 160),
    sambutan_judul: source.sambutan_judul.trim().slice(0, 160),
    sambutan_subjudul: source.sambutan_subjudul.trim().slice(0, 320),
    sambutan_deskripsi: source.sambutan_deskripsi.trim().slice(0, 1500),
    tujuan_lembaga: source.tujuan_lembaga.trim().slice(0, 800),
    no_whatsapp: source.no_whatsapp.trim().slice(0, 25),
    no_whatsapp_kedua: (source.no_whatsapp_kedua || '').trim().slice(0, 25),
    nama_kontak_utama: (source.nama_kontak_utama || '').trim().slice(0, 120),
    nama_kontak_kedua: (source.nama_kontak_kedua || '').trim().slice(0, 120),
    akte_notaris: (source.akte_notaris || '').trim().slice(0, 160),
    sk_kemenkumham: (source.sk_kemenkumham || '').trim().slice(0, 160),
    jam_pelayanan: source.jam_pelayanan.trim().slice(0, 160),
    periode_pendaftaran: source.periode_pendaftaran.trim().slice(0, 160),
    ketentuan_pendaftaran: source.ketentuan_pendaftaran.trim().slice(0, 1500),
    pendaftaran_dibuka: Boolean(source.pendaftaran_dibuka),
    gform_url: fallbackRawUrl.slice(0, 350),
    gform_id: fallbackId.slice(0, 128),
    gform_edit_url: fallbackEdit.slice(0, 350),
    units: cleanUnits,
    keunggulan: cleanStringList(source.keunggulan, 12, 160),
    fasilitas: cleanStringList(source.fasilitas, 12, 160),
    kegiatan_harian: cleanStringList(source.kegiatan_harian, 15, 200),
    kegiatan_mingguan_bulanan: cleanStringList(
      source.kegiatan_mingguan_bulanan,
      15,
      200
    ),
    kegiatan_tahunan: cleanStringList(source.kegiatan_tahunan, 15, 200),
    dewan_pengurus: cleanBoardList(source.dewan_pengurus),
    paguyuban_wali: cleanBoardList(source.paguyuban_wali),
    maps_query: source.maps_query.trim().slice(0, 250),
    programs: source.programs
      .map((p) => ({
        id: p.id,
        nama: p.nama.trim().slice(0, 80),
        deskripsi: p.deskripsi.trim().slice(0, 300),
        catatan: (p.catatan || '').trim().slice(0, 200),
        aktif: Boolean(p.aktif),
      }))
      .filter((p) => p.nama.length > 0)
      .slice(0, 15),
    schedules: source.schedules
      .map((s) => ({
        id: s.id,
        hari: s.hari.trim().slice(0, 60),
        waktu: s.waktu.trim().slice(0, 60),
        kelas: s.kelas.trim().slice(0, 100),
        pengajar: s.pengajar.trim().slice(0, 100),
      }))
      .filter((s) => s.kelas.length > 0 || s.hari.length > 0)
      .slice(0, 30),
    updated_at: serverTimestamp(),
    updated_by: updatedByUid,
  };
}
