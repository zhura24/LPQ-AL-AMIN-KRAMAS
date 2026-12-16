import type { NewsItem, SiteConfig } from '../types/tpq';

export const HERO_IMAGE_PATH = '/src/assets/images/tpq_hero_learning_1796208075561.webp';
export const COURTYARD_IMAGE_PATH = '/src/assets/images/tpq_courtyard_building_1796208076463.webp';
export const QURAN_DETAIL_IMAGE_PATH = '/src/assets/images/tpq_quran_detail_1796208076935.webp';
export const MIHRAB_SANCTUARY_IMAGE_PATH = '/src/assets/images/tpq_mihrab_sanctuary_1796459736400.webp';
export const IQRA_STUDY_IMAGE_PATH = '/src/assets/images/tpq_iqra_hands_study_1796459736325.webp';
export const LANTERN_ARCH_IMAGE_PATH = '/src/assets/images/tpq_islamic_lantern_arch_1796459736030.webp';

export interface BrochureGalleryItem {
  id: string;
  src: string;
  title: string;
  subtitle: string;
  caption: string;
}

export const BROCHURE_GALLERY_ITEMS: BrochureGalleryItem[] = [
  {
    id: 'galeri-pimpinan',
    src: '/assets/aistudio/image_c20061d4.webp',
    title: 'Pembina, Sesepuh & Pendiri LPQ Al Amin',
    subtitle: 'Bpk H. Supriyono M.M., Kiyai Ngastawam, Bpk Sumarno & Bpk Ramelan Misbachul Munir',
    caption: 'Sejarah berdirinya LPQ Al Amin Kramas sejak 8 Juni 2016 hingga peresmian gedung 2 lantai pada 2023.',
  },
  {
    id: 'galeri-pengurus',
    src: '/assets/aistudio/image_a571129b.webp',
    title: 'Dewan Pengurus LPQ Al Amin Kramas',
    subtitle: 'Sinergi pengurus lembaga, tokoh masyarakat, dan pengurus lingkungan RT/RW Kramas',
    caption: 'Kebersamaan jajaran pengurus dan kegiatan pembelajaran santri di gedung lembaga.',
  },
  {
    id: 'galeri-asatidz',
    src: '/assets/aistudio/image_f0ead7c2.webp',
    title: 'Dewan Asatidz LPQ Al Amin Kramas',
    subtitle: 'Pengajar lulusan pesantren, Hafidz/Hafidzah & bersertifikat Metode Yanbu’a',
    caption: 'Membina santri jenjang TKQ, TPQ, dan TQA dengan metode Yanbu’a.',
  },
  {
    id: 'galeri-khotaman',
    src: '/assets/aistudio/image_68feadea.webp',
    title: 'Peserta Khotaman & Group Rebana',
    subtitle: 'Haflah Khotmil Qur’an, Wisuda BADKO LPQ Kota Semarang & Ekstrakurikuler Rebana',
    caption: 'Kegiatan pembinaan harian, mingguan, bulanan, hingga haflah tahunan santri.',
  },
  {
    id: 'galeri-paguyuban',
    src: '/assets/aistudio/image_45567e5d.webp',
    title: 'Pengurus Paguyuban Wali Santri',
    subtitle: 'Kebersamaan orang tua/wali dalam Kajian Senja Ramadhan & Peringatan 17 Agustus',
    caption: 'Sinergi wali santri bersama pengurus dalam mendukung kenyamanan belajar anak.',
  },
];

export const ENAM_SYARAT_ILMU = [
  {
    arab: "Dzuka'in",
    judul: 'Kecerdasan',
    arti: 'Kemampuan akal yang sehat dan cepat memahami pelajaran.',
  },
  {
    arab: 'Hirzun',
    judul: 'Semangat',
    arti: 'Keinginan yang kuat dan bersungguh-sungguh untuk menyerap ilmu.',
  },
  {
    arab: 'Ijtihad',
    judul: 'Kesungguhan',
    arti: 'Usaha yang serius dan tekun, tidak setengah-setengah.',
  },
  {
    arab: 'Dirhamun',
    judul: 'Sarana / Biaya',
    arti: 'Ketersediaan sarana penunjang proses belajar (kitab, buku, iuran).',
  },
  {
    arab: 'Suhbatu Ustadzin',
    judul: 'Bersahabat dengan Guru',
    arti: 'Belajar langsung di bawah bimbingan guru yang kompeten agar paham mendalam.',
  },
  {
    arab: 'Thulu Zaman',
    judul: 'Waktu yang Panjang',
    arti: 'Kesabaran dan ketekunan dalam menjalani proses belajar yang istiqomah.',
  },
];

export const KUNCI_NGAJI_ARWANI = [
  {
    jawa: 'Ojo nyawang sopo gurune',
    arti: 'Jangan melihat siapa gurunya (hormati ilmu dan pembimbing dengan tawadhu’).',
  },
  {
    jawa: 'Ojo isin karo umur',
    arti: 'Jangan malu karena umur untuk belajar membaca Al-Qur’an.',
  },
  {
    jawa: 'Suwe wektune',
    arti: 'Sabar dan istiqomah menjalani lamanya waktu mengaji.',
  },
];

export const DEFAULT_NEWS_ITEMS: NewsItem[] = [
  {
    id: 'berita-psb-lpq-2026',
    judul: 'Pendaftaran Santri Baru & Pendataan Santri Lama LPQ Al Amin Kramas Dibuka',
    ringkasan:
      'Tersedia 3 formulir resmi untuk jenjang TKQ (4–6 th), TPQ (6–12 th), dan TQA (12–17 th) sekaligus pendataan ulang santri lama.',
    isi: 'Lembaga Pendidikan Al-Qur’an (LPQ) Al Amin Kramas di bawah naungan Yayasan Bustanul Ulum Al Mubarak Kramas membuka Pendaftaran Santri Baru sekaligus Pendataan Santri Lama melalui 3 Google Form sesuai jenjang usia: TKQ Al Amin (4–6 th), TPQ Al Amin (6–12 th), dan TQA Al Amin (12–17 th). Orang tua/wali cukup memilih opsi "Daftar Santri Baru" atau "Pendataan Santri Lama" pada formulir, serta menyiapkan Pas Foto 3x4, fotokopi Akta Kelahiran, dan Kartu Keluarga.',
    kategori: 'Pendaftaran',
    tanggal_publikasi: '2026-12-01',
    dipublikasikan: true,
    penulis: 'Pengurus LPQ Al Amin Kramas',
  },
  {
    id: 'berita-jadwal-yanbua',
    judul: 'Kegiatan Mengaji Metode Yanbu’a Senin–Jumat & Ekstra Rebana Sabtu Sore',
    ringkasan:
      'Pembelajaran berlangsung pukul 16.00 – 17.30 WIB setiap Senin hingga Jumat dan ekstrakurikuler Rebana di hari Sabtu.',
    isi: 'Seluruh santri jenjang TKQ, TPQ, dan TQA Al Amin mengikuti pembelajaran tatap muka dengan Metode Yanbu’a bersama Dewan Asatidz lulusan pesantren, Hafidz/Hafidzah, dan bersertifikat Yanbu’a setiap Senin–Jumat pukul 16.00 – 17.30 WIB di gedung 2 lantai LPQ Al Amin Kramas. Setiap hari Sabtu sore dilaksanakan ekstrakurikuler Rebana.',
    kategori: 'Pengumuman',
    tanggal_publikasi: '2026-11-28',
    dipublikasikan: true,
    penulis: 'Dewan Asatidz LPQ Al Amin',
  },
  {
    id: 'berita-prestasi-fasi-khotaman',
    judul: 'Khotmil Qur’an Bersama BADKO LPQ & Prestasi Santri di Lomba FASI',
    ringkasan:
      'Santri LPQ Al Amin Kramas aktif berpartisipasi dalam Haflah Khotmil Qur’an, Wisuda BADKO LPQ, serta meraih prestasi di Lomba FASI Kec. Tembalang.',
    isi: 'Alhamdulillah, santri LPQ Al Amin Kramas secara rutin mengikuti kegiatan tahunan seperti Haflah Khotmil Qur’an & Haul, Khotmil Qur’an bersama BADKO LPQ Kec. Tembalang, Wisuda Bersama BADKO LPQ Kota Semarang, serta Lomba FASI bersama dukungan penuh Paguyuban Wali Santri LPQ Al Amin Kramas.',
    kategori: 'Prestasi',
    tanggal_publikasi: '2026-11-20',
    dipublikasikan: true,
    penulis: 'Paguyuban & Pengurus LPQ',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  nama_tpq: 'LPQ Al Amin Kramas',
  nama_yayasan: 'Yayasan Bustanul Ulum Al Mubarak Kramas',
  alamat:
    'Jl. Mulawarman Utara II RT 001 RW 003, Kel. Kramas, Kec. Tembalang, Kota Semarang 50278',
  kelurahan_kecamatan: 'Kramas, Kec. Tembalang, Kota Semarang 50278',
  penanggung_jawab:
    'Bpk Sumarno (Ketua Lembaga) · Bpk Ramelan Misbachul Munir (Ketua Yayasan)',
  tahun_berdiri: '8 Juni 2016 / 3 Ramadhan 1437 H',
  akte_notaris: 'Abdul Zaen S.H., M.Kn Nomor 04 Tahun 2021',
  sk_kemenkumham: 'AHU-0021206.AH.01.04 Tahun 2021',
  sejarah_singkat:
    'Berawal dari kepedulian terhadap anak-anak usia TK hingga SD di wilayah RT 01 RW 03 Kelurahan Kramas agar memiliki kegiatan keagamaan yang bermanfaat setiap sore, Bapak H. Supriyono M.M., Bapak Sumarno (selaku Ketua RW 03 saat itu), Pengurus Mushola Al Amin, dan warga sekitar berinisiatif membuka kegiatan mengaji.\n\nDengan ridho Allah SWT dan dukungan takmir Mushola Al Amin, kegiatan mengaji resmi dimulai pada hari Rabu Wage, 8 Juni 2016 M (3 Ramadhan 1437 H) dengan sekitar 20 santri awal dan 2 guru pertama: Bapak Ramelan Misbachul Munir serta Bapak M. Aunur Rofiq. Pada 14 Desember 2018, TPQ Al Amin resmi terdaftar di Kementerian Agama dengan NSPQ 411233740510.\n\nSeiring bertambahnya jumlah santri, pada tahun 2023 Bapak H. Supriyono M.M. membangunkan gedung 2 lantai di lahan pribadi beliau di Jl. Mulawarman Utara II RT 01 RW 03 Kramas yang diresmikan oleh Bapak Drs. Hendrar Prihadi S.E., M.M. (Walikota Semarang 2016–2022) melalui Ibu Krisseptiana (Mbak Tia Hendi).\n\nKini di bawah naungan Yayasan Bustanul Ulum Al Mubarak Kramas (Akta Notaris Abdul Zaen S.H., M.Kn Nomor 04 Tahun 2021 & SK Menkumham RI AHU-0021206.AH.01.04 Tahun 2021), lembaga berkembang memiliki 3 unit resmi Kemenag Kota Semarang—TKQ Al Amin, TPQ Al Amin, dan TQA Al Amin—yang tergabung dalam Lembaga Pendidikan Al-Qur’an (LPQ) Al Amin Kramas.',
  visi: "1. Nasrul 'Ilmi 'alaa Ahlis Sunnah wal Jamaah kepada masyarakat dan atau santri yang ada di lingkungan sekitar.\n2. Mendidik dan mengajarkan cara membaca, menulis Al-Qur'an dengan fasih dan benar serta hukum-hukum dasar agama Islam seperti Aqidah, Akhlaq, Fiqih, Tajwid, dan Hadist serta Doa sehari-hari.",
  misi: [
    "Mengajarkan dan membiasakan santri dalam membaca Al-Qur'an dengan fasih dan benar.",
    'Membiasakan santri bertanggung jawab dalam menjalankan kewajiban ibadah sholat.',
    'Mengajarkan dan membiasakan santri doa harian untuk diamalkan sehari-hari.',
    'Mendidik santri berakhlaqul karimah dan Hafidz Juz 30.',
  ],
  nilai_lembaga: [
    "Pengajaran dengan Metode Yanbu'a",
    'Pengajar Lulusan Pesantren & Bersertifikat',
    'Pengajar Hafidz dan Hafidzah',
    'Pembinaan Akhlaqul Karimah & Juz 30',
  ],
  sambutan_judul: 'Lembaga Pendidikan Al-Qur’an Al Amin Kramas',
  sambutan_subjudul:
    'Menaungi unit TKQ, TPQ, dan TQA Al Amin di bawah Yayasan Bustanul Ulum Al Mubarak Kramas dengan Metode Yanbu’a dan asatidz bersertifikat.',
  sambutan_deskripsi:
    'Lembaga Pendidikan Al-Qur’an (LPQ) Al Amin Kramas hadir mendampingi putra-putri usia 4 hingga 17 tahun di Tembalang, Semarang melalui tiga jenjang pendidikan Al-Qur’an resmi Kementerian Agama: TKQ Al Amin (4–6 th), TPQ Al Amin (6–12 th), dan TQA Al Amin (12–17 th).',
  tujuan_lembaga:
    "Menyebarkan ilmu Islam Ahlis Sunnah wal Jamaah serta mendidik generasi santri yang fasih membaca Al-Qur'an metode Yanbu'a, tekun beribadah, hafidz Juz 30, dan berakhlaqul karimah.",
  no_whatsapp: '085641676614',
  nama_kontak_utama: 'Bpk Misbachul Munir',
  no_whatsapp_kedua: '085740670292',
  nama_kontak_kedua: 'Bpk Aunur Rofiq',
  jam_pelayanan: 'Senin – Jumat, 16.00 – 17.30 WIB (Sabtu: Ekstrakurikuler)',
  periode_pendaftaran: 'Penerimaan Santri Baru & Pendataan Santri Lama LPQ Al Amin',
  ketentuan_pendaftaran:
    'Orang tua/wali mengisi Google Form sesuai jenjang usia santri (TKQ, TPQ, atau TQA) dengan memilih status "Daftar Santri Baru" atau "Pendataan Santri Lama", melampirkan Pas Foto 3x4 (2 lembar), fotokopi Akta Kelahiran 1x, fotokopi KK 1x, sowan ke Kepala Lembaga, serta menyelesaikan administrasi pendaftaran.',
  pendaftaran_dibuka: true,
  gform_url: '',
  gform_id: '',
  gform_edit_url: '',
  units: [
    {
      id: 'TKQ',
      nama: 'TKQ Al Amin',
      kepanjangan: 'Taman Kanak-Kanak Al-Qur’an',
      nspq: '401233740031',
      rentang_usia: 'Umur 4 – 6 tahun',
      deskripsi:
        'Pengenalan huruf hijaiyah metode Yanbu’a secara ramah anak, pembiasaan doa harian, praktik wudhu & sholat, serta penanaman akhlaqul karimah sejak usia dini.',
      gform_url: '',
      gform_id: '',
      gform_edit_url: '',
    },
    {
      id: 'TPQ',
      nama: 'TPQ Al Amin',
      kepanjangan: 'Taman Pendidikan Al-Qur’an',
      nspq: '411233740510',
      rentang_usia: 'Umur 6 – 12 tahun',
      deskripsi:
        'Pembelajaran baca tulis Al-Qur’an bertahap metode Yanbu’a hingga Al-Qur’an tartil, tahfidz Juz 30 (Juz Amma), fiqih ibadah, pelajaran hadist, dan aqidah akhlaq.',
      gform_url: '',
      gform_id: '',
      gform_edit_url: '',
    },
    {
      id: 'TQA',
      nama: 'TQA Al Amin',
      kepanjangan: 'Ta’limul Qur’an Lil Aulad',
      nspq: '421233740048',
      rentang_usia: 'Umur 12 – 17 tahun',
      deskripsi:
        'Pendalaman tajwid dan kelancaran tartil Al-Qur’an, penguatan hafalan Juz Amma & surat pilihan, kajian dasar kitab aqidah-fiqih, serta pembinaan karakter remaja.',
      gform_url: '',
      gform_id: '',
      gform_edit_url: '',
    },
  ],
  keunggulan: [
    "Pengajaran dengan Metode Yanbu'a",
    'Pengajar Lulusan dari Pesantren',
    'Pengajar Hafidz dan Hafidzah',
    "Pengajar Bersertifikat Yanbu'a",
  ],
  fasilitas: [
    'Gedung Baru 2 Lantai yang Nyaman',
    'Halaman Luas untuk Kegiatan Santri',
  ],
  kegiatan_harian: [
    "Tartil Baca Al-Qur'an (Metode Yanbu'a)",
    'Tahfidz Surat Juz 30 (Juz Amma)',
    'Hafalan Doa Harian',
    'Hafalan Doa & Bacaan Sholat',
    'Hafalan Hadist Pendek',
  ],
  kegiatan_mingguan_bulanan: [
    'Ekstra Kurikuler Rebana setiap hari Sabtu sore',
    'Pembacaan Maulid Nabi setiap sebulan sekali',
    'Mujahadah Bersama Walisantri',
  ],
  kegiatan_tahunan: [
    "Pengajian Haflah Khotmil Qur'an dan Haul",
    'Peringatan Hari Besar Islam (PHBI)',
    'Zarkasi / Santunan Yatim Piatu',
    'Pesantren Ramadhan',
    'Kegiatan Paguyuban Wali Santri',
  ],
  dewan_pengurus: [
    {
      jabatan: 'Pelindung',
      nama: 'Kepala Kelurahan Kramas · Ketua RW 03 Kel. Kramas · Ketua RT 01 RW 03 Kel. Kramas',
    },
    { jabatan: 'Sesepuh & Penasehat', nama: 'Kiyai Ngastawam' },
    { jabatan: 'Pembina LPQ Al Amin', nama: 'Bapak H. Supriyono, M.M.' },
    { jabatan: 'Ketua Yayasan', nama: 'Bapak Ramelan Misbachul Munir' },
    { jabatan: 'Ketua Lembaga / TPQ', nama: 'Bapak Sumarno' },
    { jabatan: 'Sekretaris', nama: 'Bapak Kasiono · Bapak Suprayitno' },
    { jabatan: 'Bendahara', nama: 'Ibu Mariyana' },
    { jabatan: 'Humas', nama: 'Bapak Kusno · Ibu Romdanah · Ibu Sri Murtinah' },
    { jabatan: 'Pembantu Umum', nama: 'Bapak Eddy Kurniawan · Bapak Santoso' },
  ],
  paguyuban_wali: [
    { jabatan: 'Ketua', nama: 'Sidik Pramono' },
    { jabatan: 'Sekretaris', nama: 'Agus Purwanto' },
    { jabatan: 'Bendahara', nama: 'Galih Sandra T' },
    { jabatan: 'Sie Humas', nama: 'Maryani · Nuraeny' },
    { jabatan: 'Sie Dokumentasi', nama: 'Ratna Wati · Febri Ardhi Rulyanto' },
    { jabatan: 'Sie Perlengkapan', nama: 'Dwi Kusmawati · Ratih Nurwita' },
  ],
  maps_query:
    'Jl. Mulawarman Utara II RT 001 RW 003, Kramas, Tembalang, Kota Semarang 50278',
  programs: [
    {
      id: 'baca-tulis-quran',
      nama: "Baca Tulis Al-Qur'an (Yanbu'a)",
      deskripsi:
        "Pembelajaran membaca dan menulis huruf Al-Qur'an dengan fasih dan benar menggunakan Metode Yanbu'a.",
      catatan: 'Diajarkan bertahap di jenjang TKQ, TPQ, dan TQA.',
      aktif: true,
    },
    {
      id: 'hafalan-juz-amma',
      nama: 'Hafalan Juz Amma (Juz 30)',
      deskripsi:
        'Program tahfidz harian surat-surat pendek Juz 30 secara murojaah terbimbing.',
      catatan: 'Target hafalan bertahap hingga Hafidz Juz 30.',
      aktif: true,
    },
    {
      id: 'hafalan-doa',
      nama: 'Hafalan Doa Harian',
      deskripsi:
        'Pembiasaan doa sehari-hari agar mudah diingat dan diamalkan santri di rumah maupun sekolah.',
      catatan: 'Meliputi doa harian dan doa ibadah sholat.',
      aktif: true,
    },
    {
      id: 'fiqih-ibadah',
      nama: 'Fiqih Ibadah',
      deskripsi:
        'Pemahaman tata cara bersuci (wudhu), gerakan serta bacaan sholat, dan kewajiban ibadah dasar.',
      catatan: 'Membiasakan santri bertanggung jawab dalam sholat.',
      aktif: true,
    },
    {
      id: 'pelajaran-hadist',
      nama: 'Pelajaran Hadist',
      deskripsi:
        'Pengenalan dan hafalan hadist-hadist pendek pilihan tentang adab, akhlak, dan kehidupan islami.',
      catatan: 'Materi rutin harian pendamping mengaji.',
      aktif: true,
    },
    {
      id: 'aqidah-akhlaq',
      nama: 'Aqidah Akhlaq',
      deskripsi:
        'Penanaman nilai keimanan Ahlis Sunnah wal Jamaah, adab kepada orang tua, guru, dan sesama.',
      catatan: 'Mendidik santri berakhlaqul karimah.',
      aktif: true,
    },
  ],
  schedules: [
    {
      id: 'sched-tkq',
      hari: 'Senin – Jumat',
      waktu: '16.00 – 17.30 WIB',
      kelas: 'Unit TKQ Al Amin (4–6 Th · Jilid Awal & Doa Harian)',
      pengajar: "Dewan Asatidz Bersertifikat Yanbu'a",
    },
    {
      id: 'sched-tpq',
      hari: 'Senin – Jumat',
      waktu: '16.00 – 17.30 WIB',
      kelas: "Unit TPQ Al Amin (6–12 Th · Yanbu'a, Al-Qur'an & Juz 30)",
      pengajar: 'Dewan Asatidz Hafidz / Hafidzah',
    },
    {
      id: 'sched-tqa',
      hari: 'Senin – Jumat',
      waktu: '16.00 – 17.30 WIB',
      kelas: 'Unit TQA Al Amin (12–17 Th · Tartil, Tajwid & Kitab Dasar)',
      pengajar: 'Dewan Asatidz Lulusan Pesantren',
    },
    {
      id: 'sched-sabtu',
      hari: 'Sabtu',
      waktu: 'Sore (Jadwal Khusus)',
      kelas: 'Ekstrakurikuler Rebana & Pembinaan Minat Santri',
      pengajar: 'Pembina Ekstrakurikuler LPQ Al Amin',
    },
    {
      id: 'sched-bulanan',
      hari: 'Bulanan',
      waktu: 'Sesuai Kalender LPQ',
      kelas: 'Pembacaan Maulid Nabi & Mujahadah Bersama Walisantri',
      pengajar: 'Pengurus, Asatidz & Paguyuban Wali Santri',
    },
  ],
};
