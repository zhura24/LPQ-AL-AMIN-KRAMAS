import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  ClipboardList,
  FileImage,
  FileSpreadsheet,
  HelpCircle,
  Newspaper,
  UserPlus,
} from 'lucide-react';
import type { WebsiteSection } from './SiteContentTab';

interface AdminHelpTabProps {
  onBack: () => void;
  onGoToSantri: () => void;
  onGoToNews: () => void;
  onGoToSection: (section: WebsiteSection) => void;
}

const TOPICS = [
  { id: 'form-upload', label: '1. Siapkan Formulir & Upload Foto', icon: ClipboardList },
  { id: 'santri-role', label: '2. Sambungkan Google Sheet & Status', icon: FileSpreadsheet },
  { id: 'berita-jadwal', label: '3. Kabar, Kontak & Jadwal Mengaji', icon: Newspaper },
  { id: 'admin-pengurus', label: '4. Tambah Admin Pengurus', icon: UserPlus },
];

export function AdminHelpTab({
  onBack,
  onGoToSantri,
  onGoToNews,
  onGoToSection,
}: AdminHelpTabProps) {
  return (
    <div className="space-y-6 min-w-0">
      {/* Header */}
      <section className="bg-forest-deep bg-islamic-lattice-dark text-canvas rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-[0_18px_40px_-20px_rgba(15,61,46,0.45)] overflow-x-clip">
        <div className="space-y-2 max-w-2xl min-w-0">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold-light">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Pusat Bantuan &amp; Panduan Pengurus</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Panduan Singkat Portal Pengurus
          </h2>
          <p className="text-sm text-white/85 leading-relaxed">
            Seluruh panduan mulai dari menyiapkan formulir pendaftaran,
            menyambungkan Google Sheet, hingga menambah admin disatukan di sini
            agar halaman kerja tetap bersih.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 border border-white/25 text-white text-xs sm:text-sm font-semibold rounded-full hover:bg-white/20 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-gold-light shrink-0" />
          Kembali ke Area Kerja
        </button>
      </section>

      {/* Topic Quick Jump */}
      <nav
        aria-label="Daftar topik bantuan"
        className="flex flex-wrap gap-2"
      >
        {TOPICS.map((t) => {
          const Icon = t.icon;
          return (
            <a
              key={t.id}
              href={`#${t.id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-border-hair/80 text-xs font-semibold text-forest-deep rounded-full hover:bg-subtle transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-gold-deep shrink-0" />
              <span>{t.label}</span>
            </a>
          );
        })}
      </nav>

      {/* Guide Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* 1. 3 Google Form & Upload File */}
        <article
          id="form-upload"
          className="card-soft rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center shrink-0">
                <FileImage className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-deep">
                  Panduan 01
                </p>
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Menyiapkan Formulir Unit &amp; Upload Foto
                </h3>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-ink-muted leading-relaxed">
              <div>
                <p className="font-semibold text-forest-deep mb-1">
                  A. Membuat atau Mengganti Formulir Unit (TKQ, TPQ, TQA)
                </p>
                <ol className="list-decimal pl-5 space-y-1">
                  <li>
                    Buka menu <strong>Data Santri &amp; Form</strong> di sebelah kiri, lalu pilih unit (<strong>TKQ</strong>, <strong>TPQ</strong>, atau <strong>TQA</strong>).
                  </li>
                  <li>
                    Jika unit belum punya formulir, klik <strong>Buat Form (1 Klik)</strong> atau tempel link formulir yang sudah ada.
                  </li>
                  <li>
                    Jika unit sudah punya formulir aktif dan Anda perlu mengganti link atau membuat ulang, buka tombol <strong>Opsi Lanjutan</strong> agar tidak salah pencet saat pemakaian harian.
                  </li>
                </ol>
              </div>

              <div className="pt-2 border-t border-border-hair/70">
                <p className="font-semibold text-forest-deep mb-1">
                  B. Mengaktifkan Tombol Upload Foto di Google Form
                </p>
                <ol className="list-decimal pl-5 space-y-1">
                  <li>
                    Klik <strong>Opsi Lanjutan → Buka Editor Form</strong> pada unit tersebut.
                  </li>
                  <li>
                    Gulir ke bagian <strong>C. Lampiran Foto &amp; Berkas</strong> (Pas Foto 3×4, Akta, KK).
                  </li>
                  <li>
                    Ubah tipe pertanyaan menjadi <strong>Upload file</strong> agar wali santri bisa langsung mengunggah foto dari HP.
                  </li>
                </ol>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border-hair/70 flex justify-end">
            <button
              type="button"
              onClick={onGoToSantri}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep cursor-pointer"
            >
              Buka Data Santri &amp; Form
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>

        {/* 2. Data & Status Santri */}
        <article
          id="santri-role"
          className="card-soft rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                  Panduan 02
                </p>
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Menyambungkan Google Sheet &amp; Status Santri
                </h3>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-ink-muted leading-relaxed">
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>
                  Buka <strong>Editor Form</strong> tiap unit → klik tab{' '}
                  <strong>Jawaban</strong> → klik <strong>Link ke Spreadsheet</strong> agar jawaban pendaftar tercatat ke Google Sheet.
                </li>
                <li>
                  Kembali ke menu <strong>Data Santri &amp; Form</strong>, pilih unitnya, lalu klik <strong>Deteksi Otomatis dari Form</strong> (atau tempel link Google Sheet secara manual).
                </li>
                <li>
                  Setelah tersambung, daftar santri langsung tampil. Jika kolom status belum ada di Sheet lama, klik tombol <strong>Tambahkan Kolom Status</strong> di atas tabel.
                </li>
                <li>
                  Untuk mengubah status santri (<em>Santri Aktif</em>, <em>Alumni / Lulus</em>, dll), pilih status baru di baris santri lalu klik <strong>Simpan ke Google Sheet</strong>.
                </li>
              </ol>
            </div>
          </div>

          <div className="pt-3 border-t border-border-hair/70 flex justify-end">
            <button
              type="button"
              onClick={onGoToSantri}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep cursor-pointer"
            >
              Buka Data Santri &amp; Form
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>

        {/* 3. Berita, Kontak & Jadwal */}
        <article
          id="berita-jadwal"
          className="card-soft rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">
                  Panduan 03
                </p>
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Mengatur Kabar, Kontak &amp; Jadwal Mengaji
                </h3>
              </div>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Kabar &amp; Info:</strong> Klik <em>Tulis Kabar Baru</em> untuk membuat pengumuman atau berita kegiatan. Pastikan centang <em>Publikasikan</em> aktif agar tampil di website.
                </li>
                <li>
                  <strong>Kontak &amp; Pendaftaran:</strong> Buka atau tutup pendaftaran sementara serta ubah dua nomor WhatsApp pengurus, jam pelayanan, dan alamat lembaga.
                </li>
                <li>
                  <strong>Jadwal &amp; Kegiatan:</strong> Perbarui jam mengaji Senin–Jumat, ekstra Sabtu, dan agenda kegiatan santri.
                </li>
                <li>
                  Setelah mengedit, selalu tekan tombol <strong>Simpan &amp; Tayangkan ke Website</strong> di bagian bawah halaman.
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-3 border-t border-border-hair/70 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={onGoToNews}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-border-hair text-forest-deep text-xs font-semibold rounded-full hover:bg-canvas cursor-pointer"
            >
              Buka Kabar &amp; Info
            </button>
            <button
              type="button"
              onClick={() => onGoToSection('jadwal')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep cursor-pointer"
            >
              Buka Jadwal &amp; Kegiatan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>

        {/* 4. Tambah Admin Pengurus */}
        <article
          id="admin-pengurus"
          className="card-soft rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-deep">
                  Panduan 04
                </p>
                <h3 className="font-display text-lg font-semibold text-forest-deep">
                  Menambahkan &amp; Mengelola Admin Pengurus
                </h3>
              </div>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>
                  Buka menu <strong>Profil &amp; Admin</strong> di sebelah kiri, lalu gulir ke bagian <strong>Daftar Akun Google Pengurus (Tambah Admin)</strong>.
                </li>
                <li>
                  Masukkan <strong>alamat email Google (Gmail)</strong> pengurus yang ingin diberi akses beserta nama dan tugasnya.
                </li>
                <li>
                  Klik <strong>Tambah</strong>. Pengurus tersebut langsung bisa masuk melalui halaman login admin dengan akun Google-nya.
                </li>
                <li>
                  Akun utama pengelola tidak dapat dihapus agar lembaga tidak pernah kehilangan akses.
                </li>
              </ol>
            </div>
          </div>

          <div className="pt-3 border-t border-border-hair/70 flex justify-end">
            <button
              type="button"
              onClick={() => onGoToSection('profil')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep cursor-pointer"
            >
              Buka Profil &amp; Admin
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
