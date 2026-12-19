import type { Timestamp } from 'firebase/firestore';

export type PublicPage =
  | 'beranda'
  | 'tentang'
  | 'program'
  | 'berita'
  | 'pendaftaran'
  | 'kontak'
  | 'admin';

export type NewsCategory =
  | 'Pengumuman'
  | 'Kegiatan'
  | 'Pendaftaran'
  | 'Prestasi';

export interface NewsItem {
  id: string;
  judul: string;
  ringkasan: string;
  isi: string;
  kategori: NewsCategory;
  tanggal_publikasi: string;
  dipublikasikan: boolean;
  penulis: string;
  created_at?: Timestamp | null;
  updated_at?: Timestamp | null;
}

export type RegistrationStatus =
  | 'Baru'
  | 'Perlu Konfirmasi'
  | 'Diverifikasi'
  | 'Diterima'
  | 'Aktif'
  | 'Tidak Dilanjutkan';

export type StudentStatus = 'Aktif' | 'Tidak Aktif';

export type GuardianRelation = 'Ayah' | 'Ibu' | 'Wali' | 'Lainnya';

export type InitialAbility = 'Belum pernah' | 'Iqra' | "Al-Qur'an" | 'Lainnya';

export type AdminRole = 'Penanggung Jawab' | 'Admin Administrasi' | 'Pengelola Website';

export interface ProgramItem {
  id: string;
  nama: string;
  deskripsi: string;
  catatan: string;
  aktif: boolean;
}

export interface ScheduleItem {
  id: string;
  hari: string;
  waktu: string;
  kelas: string;
  pengajar: string;
}

export type UnitCode = 'TKQ' | 'TPQ' | 'TQA';

export interface LpqUnit {
  id: UnitCode;
  nama: string;
  kepanjangan: string;
  nspq: string;
  rentang_usia: string;
  deskripsi: string;
  gform_url: string;
  gform_id: string;
  gform_edit_url: string;
}

export interface BoardMember {
  jabatan: string;
  nama: string;
}

export interface SiteConfig {
  nama_tpq: string;
  nama_yayasan: string;
  alamat: string;
  kelurahan_kecamatan: string;
  penanggung_jawab: string;
  tahun_berdiri: string;
  sejarah_singkat: string;
  visi: string;
  misi: string[];
  nilai_lembaga: string[];
  sambutan_judul: string;
  sambutan_subjudul: string;
  sambutan_deskripsi: string;
  tujuan_lembaga: string;
  no_whatsapp: string;
  no_whatsapp_kedua?: string;
  nama_kontak_utama?: string;
  nama_kontak_kedua?: string;
  akte_notaris?: string;
  sk_kemenkumham?: string;
  jam_pelayanan: string;
  periode_pendaftaran: string;
  ketentuan_pendaftaran: string;
  pendaftaran_dibuka: boolean;
  gform_url?: string;
  gform_id?: string;
  gform_edit_url?: string;
  units?: LpqUnit[];
  keunggulan?: string[];
  fasilitas?: string[];
  kegiatan_harian?: string[];
  kegiatan_mingguan_bulanan?: string[];
  kegiatan_tahunan?: string[];
  dewan_pengurus?: BoardMember[];
  paguyuban_wali?: BoardMember[];
  maps_query: string;
  programs: ProgramItem[];
  schedules: ScheduleItem[];
  updated_at?: Timestamp | null;
  updated_by?: string;
}

export interface Registration {
  id: string;
  timestamp?: Timestamp | null;
  nama_santri: string;
  nama_panggilan: string;
  tanggal_lahir: string;
  jenis_kelamin: '' | 'Laki-laki' | 'Perempuan';
  alamat: string;
  nama_wali: string;
  hubungan_wali: GuardianRelation;
  no_wa_wali: string;
  email_wali: string;
  kemampuan_awal: InitialAbility;
  program_diminati: string;
  preferensi_jadwal: string;
  persetujuan_data: boolean;
  persetujuan_foto: boolean;
  status: RegistrationStatus;
  catatan_admin: string;
  id_santri_terkait: string;
  updated_at?: Timestamp | null;
}

export interface Student {
  id: string;
  id_santri: string;
  tanggal_daftar: string;
  nama_santri: string;
  nama_panggilan: string;
  tanggal_lahir: string;
  jenis_kelamin: '' | 'L' | 'P';
  alamat: string;
  nama_wali: string;
  hubungan_wali: GuardianRelation;
  no_wa_wali: string;
  email_wali: string;
  kemampuan_awal: string;
  kelas_saat_ini: string;
  program: string;
  status_santri: StudentStatus;
  tanggal_mulai: string;
  persetujuan_data: boolean;
  waktu_persetujuan: string;
  persetujuan_foto: boolean;
  catatan_admin: string;
  registration_ref: string;
  created_at?: Timestamp | null;
  updated_at?: Timestamp | null;
}

export interface AuditLog {
  id: string;
  tanggal?: Timestamp | null;
  target_id: string;
  jenis_perubahan: string;
  ringkasan: string;
  nama_petugas: string;
  uid_petugas: string;
}

export interface AdminUser {
  id: string;
  email: string;
  nama: string;
  peran: AdminRole;
  created_at?: Timestamp | null;
}

export type MediaSlotKey =
  | 'hero_main'
  | 'hero_secondary'
  | 'keunggulan'
  | 'berita_lead'
  | 'sejarah_main'
  | 'sejarah_secondary';

export interface SiteMediaItem {
  id: string;
  kind: 'slot' | 'gallery';
  slot_key: '' | MediaSlotKey;
  title: string;
  subtitle: string;
  caption: string;
  image_data: string;
  urutan: number;
  aktif: boolean;
  updated_at?: Timestamp | null;
  updated_by?: string;
}

