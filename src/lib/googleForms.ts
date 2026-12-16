import type { LpqUnit, SiteConfig, UnitCode } from '../types/tpq';

const FORMS_API_BASE = 'https://forms.googleapis.com/v1/forms';

export interface CreatedGoogleFormResult {
  unit: UnitCode;
  formId: string;
  title: string;
  responderUri: string;
  editUri: string;
}

export const DEFAULT_UNIT_META: Record<
  UnitCode,
  Pick<LpqUnit, 'id' | 'nama' | 'kepanjangan' | 'nspq' | 'rentang_usia' | 'deskripsi'>
> = {
  TKQ: {
    id: 'TKQ',
    nama: 'TKQ Al Amin',
    kepanjangan: 'Taman Kanak-Kanak Al-Qur’an',
    nspq: '401233740031',
    rentang_usia: 'Usia 4 – 6 tahun',
    deskripsi:
      'Pendidikan Al-Qur’an usia dini dengan pendekatan ramah anak, pengenalan huruf hijaiyah metode Yanbu’a, doa harian, dan adab islami.',
  },
  TPQ: {
    id: 'TPQ',
    nama: 'TPQ Al Amin',
    kepanjangan: 'Taman Pendidikan Al-Qur’an',
    nspq: '411233740510',
    rentang_usia: 'Usia 6 – 12 tahun',
    deskripsi:
      'Pembinaan membaca dan menulis Al-Qur’an metode Yanbu’a, tahfidz Juz 30, fiqih ibadah, aqidah akhlaq, serta hadist pendek.',
  },
  TQA: {
    id: 'TQA',
    nama: 'TQA Al Amin',
    kepanjangan: 'Ta’limul Qur’an Lil Aulad',
    nspq: '421233740048',
    rentang_usia: 'Usia 12 – 17 tahun',
    deskripsi:
      'Pendalaman tartil Al-Qur’an, tajwid lanjutan, penguatan hafalan Juz Amma & ayat pilihan, serta pemahaman hukum dasar Islam.',
  },
};

export class FormsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'FormsApiError';
    this.status = status;
  }
}

export function isFormsAuthError(err: unknown): boolean {
  if (err instanceof FormsApiError && (err.status === 401 || err.status === 403)) {
    return true;
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('invalid authentication') ||
    msg.includes('unauthenticated') ||
    msg.includes('insufficient') ||
    msg.includes('expired')
  );
}

export function extractGoogleFormId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  // Google Form edit/view URL: https://docs.google.com/forms/d/{formId}/edit
  // Avoid matching published responder URLs (/forms/d/e/1FAIpQL...) which are not API formIds
  const match = trimmed.match(/\/forms\/d\/(?!e\/)([a-zA-Z0-9_-]{20,})/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(trimmed)) return trimmed;
  return '';
}

export function validateGoogleFormPublicUrl(input: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }
  if (trimmed.length > 350) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Tautan Google Form terlalu panjang (maksimal 350 karakter).',
    };
  }
  const ok = /^https:\/\/(docs\.google\.com\/forms\/|forms\.gle\/).+$/i.test(
    trimmed
  );
  if (!ok) {
    return {
      valid: false,
      normalized: trimmed,
      error:
        'Masukkan tautan Google Form yang sah, diawali https://docs.google.com/forms/... atau https://forms.gle/...',
    };
  }
  return { valid: true, normalized: trimmed };
}

async function formsFetch<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Permintaan Google Forms gagal (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // Ignore parse failure
    }
    throw new FormsApiError(message, res.status);
  }

  return (await res.json()) as T;
}

interface GoogleFormResource {
  formId: string;
  info?: {
    title?: string;
    documentTitle?: string;
    description?: string;
  };
  responderUri?: string;
}

export async function createUnitRegistrationForm(
  accessToken: string,
  siteConfig: SiteConfig,
  unitCode: UnitCode
): Promise<CreatedGoogleFormResult> {
  const configuredUnit = siteConfig.units?.find((u) => u.id === unitCode);
  const unitMeta = {
    ...DEFAULT_UNIT_META[unitCode],
    ...(configuredUnit || {}),
  };

  const formTitle = `Formulir Pendaftaran & Pendataan Santri — ${unitMeta.nama} (${unitMeta.rentang_usia})`;
  const documentTitle = `LPQ Al Amin Kramas — ${unitMeta.nama} (NSPQ ${unitMeta.nspq})`;

  const created = await formsFetch<GoogleFormResource>(
    FORMS_API_BASE,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        info: {
          title: formTitle,
          documentTitle,
        },
      }),
    }
  );

  const safeFormId = encodeURIComponent(created.formId.trim());
  const activeProgramNames = siteConfig.programs
    .filter((p) => p.aktif && p.nama.trim().length > 0)
    .map((p) => p.nama.trim());
  const programOptions =
    activeProgramNames.length > 0
      ? activeProgramNames
      : [
          "Baca Tulis Al-Qur'an (Yanbu'a)",
          'Hafalan Juz Amma (Juz 30)',
          'Hafalan Doa Harian & Fiqih Ibadah',
          'Pelajaran Hadist & Aqidah Akhlaq',
        ];

  const kontakUtama = siteConfig.nama_kontak_utama || 'Bpk Misbachul Munir';
  const waUtama = siteConfig.no_whatsapp || '0856 4167 6614';
  const kontakKedua = siteConfig.nama_kontak_kedua || 'Bpk Aunur Rofiq';
  const waKedua = siteConfig.no_whatsapp_kedua || '0857 4067 0292';

  const description = [
    `${siteConfig.nama_yayasan.toUpperCase()}`,
    `LEMBAGA PENDIDIKAN AL-QUR'AN (LPQ) AL AMIN KRAMAS`,
    `UNIT: ${unitMeta.nama.toUpperCase()} (${unitMeta.kepanjangan} · ${unitMeta.rentang_usia})`,
    `Terdaftar Kemenag No. NSPQ: ${unitMeta.nspq}`,
    `Akta Notaris: ${siteConfig.akte_notaris || 'Abdul Zaen S.H., M.Kn Nomor 04 Tahun 2021'}`,
    `SK Menkumham RI: ${siteConfig.sk_kemenkumham || 'AHU-0021206.AH.01.04 Tahun 2021'}`,
    `Alamat: ${siteConfig.alamat}`,
    `Info Lanjut (WA): ${kontakUtama} (${waUtama}) / ${kontakKedua} (${waKedua})`,
    ``,
    `Formulir ini digunakan untuk Pendaftaran Santri Baru sekaligus Pendataan Ulang Santri Lama agar seluruh data tercatat rapi di Spreadsheet lembaga.`,
  ].join('\n');

  const itemsToCreate: Array<Record<string, unknown>> = [
    {
      title: 'Role / Jenis Pengisian',
      description:
        'Pilih "Daftar Santri Baru" untuk pendaftar baru, atau "Pendataan Santri Lama" bagi santri yang sudah aktif mengaji. Pilihan ini otomatis masuk ke kolom Role di Spreadsheet.',
      questionItem: {
        question: {
          required: true,
          choiceQuestion: {
            type: 'RADIO',
            options: [
              { value: 'Daftar Santri Baru' },
              { value: 'Pendataan Santri Lama' },
            ],
            shuffle: false,
          },
        },
      },
    },
    {
      title: 'A. DATA SANTRI / WATI',
      description: `Isi identitas lengkap santri/wati unit ${unitMeta.nama} (${unitMeta.rentang_usia}) sesuai Akta Kelahiran / Kartu Keluarga.`,
      textItem: {},
    },
    {
      title: 'Nama Lengkap Santri/Wati',
      description: 'Tulis nama lengkap sesuai Akta Kelahiran / Kartu Keluarga.',
      questionItem: {
        question: {
          required: true,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Tempat, Tanggal Lahir Santri/Wati',
      description: 'Contoh: Semarang, 15 Mei 2018',
      questionItem: {
        question: {
          required: true,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Jenis Kelamin',
      questionItem: {
        question: {
          required: true,
          choiceQuestion: {
            type: 'RADIO',
            options: [{ value: 'Laki-laki' }, { value: 'Perempuan' }],
            shuffle: false,
          },
        },
      },
    },
    {
      title: 'Anak Ke',
      description: 'Contoh: 1 (atau 1 dari 2 bersaudara)',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Cita-Cita',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Alamat Santri/Wati',
      description:
        'Contoh: Jl. Mulawarman Utara II RT 01 RW 03 Kel. Kramas Kec. Tembalang Kota Semarang',
      questionItem: {
        question: {
          required: true,
          textQuestion: { paragraph: true },
        },
      },
    },
    {
      title: 'B. ORANG TUA / WALI SANTRI — 1. Data Ayah',
      description: 'Isi data ayah kandung santri/wati.',
      textItem: {},
    },
    {
      title: 'Nama Ayah',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Tempat, Tanggal Lahir Ayah',
      description: 'Contoh: Semarang, 10 Agustus 1985',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Pendidikan Terakhir Ayah',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Pekerjaan Ayah',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Alamat Sekarang (Ayah)',
      description: 'Kosongkan jika sama dengan alamat santri/wati.',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: true },
        },
      },
    },
    {
      title: 'B. ORANG TUA / WALI SANTRI — 2. Data Ibu',
      description: 'Isi data ibu kandung santri/wati.',
      textItem: {},
    },
    {
      title: 'Nama Ibu',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Tempat, Tanggal Lahir Ibu',
      description: 'Contoh: Semarang, 20 Maret 1988',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Pendidikan Terakhir Ibu',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Pekerjaan Ibu',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Alamat Sekarang (Ibu)',
      description: 'Kosongkan jika sama dengan alamat santri/wati.',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: true },
        },
      },
    },
    {
      title: 'B. ORANG TUA / WALI SANTRI — 3. Data Wali (Pengganti Orang Tua)',
      description:
        'Isi bagian ini apabila anak diwakilkan oleh wali selain Ayah/Ibu.',
      textItem: {},
    },
    {
      title: 'Nama Wali (Pengganti Orang Tua)',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Tempat, Tanggal Lahir Wali',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Pendidikan Terakhir Wali',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Pekerjaan Wali',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Alamat Sekarang (Wali)',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: true },
        },
      },
    },
    {
      title: '4. Kontak & Kemampuan Mengaji',
      description:
        'Nomor WhatsApp aktif digunakan asatidz/pengurus untuk koordinasi jadwal kelas dan paguyuban wali santri.',
      textItem: {},
    },
    {
      title: 'No. Telp / HP / WhatsApp Orang Tua / Wali Santri',
      description: 'Contoh: 085641676614',
      questionItem: {
        question: {
          required: true,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: "Kemampuan Membaca Al-Qur'an / Jilid Yanbu'a Saat Ini",
      questionItem: {
        question: {
          required: true,
          choiceQuestion: {
            type: 'RADIO',
            options: [
              { value: 'Belum pernah mengaji (Pemula)' },
              { value: "Jilid Yanbu'a / Iqra" },
              { value: "Sudah membaca Al-Qur'an" },
              { value: 'Tahfidz / Pendalaman' },
            ],
            shuffle: false,
          },
        },
      },
    },
    {
      title: 'Fokus Program yang Diikuti',
      questionItem: {
        question: {
          required: true,
          choiceQuestion: {
            type: 'RADIO',
            options: programOptions.map((name) => ({ value: name })),
            shuffle: false,
          },
        },
      },
    },
    {
      title: 'C. LAMPIRAN FOTO & BERKAS PERSYARATAN (INPUT GAMBAR)',
      description: [
        'Sesuai ketentuan PSB LPQ Al Amin Kramas: Pas Foto 3x4 (2 lembar), Foto/Fotokopi Akta Kelahiran, dan Foto/Fotokopi Kartu Keluarga (KK).',
        'Berkas diserahkan langsung ke pengurus di kantor lembaga, atau diunggah melalui pertanyaan "Upload file" bila pengurus mengaktifkannya di Google Form ini. Jangan mengirim tautan Google Drive dengan akses publik: dokumen anak berisi data pribadi. Bagi santri lama yang sudah menyerahkan berkas fisik sebelumnya, cukup isi "-" jika tidak ada pembaruan.',
      ].join('\n'),
      textItem: {},
    },
    {
      title: 'Input Gambar 1: Pas Foto Santri 3x4',
      description:
        'Serahkan pas foto 3x4 langsung ke pengurus, atau unggah melalui pertanyaan "Upload file" bila diaktifkan. (Catatan Pengurus: di Editor Google Form Anda bisa mengganti tipe pertanyaan ini menjadi "Upload file"; hindari meminta tautan Drive publik).',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Input Gambar 2: Foto / Scan Akta Kelahiran',
      description:
        'Serahkan fotokopi/foto Akta Kelahiran langsung ke pengurus, atau unggah melalui "Upload file" bila diaktifkan.',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'Input Gambar 3: Foto / Scan Kartu Keluarga (KK)',
      description:
        'Serahkan fotokopi/foto Kartu Keluarga (KK) langsung ke pengurus, atau unggah melalui "Upload file" bila diaktifkan.',
      questionItem: {
        question: {
          required: false,
          textQuestion: { paragraph: false },
        },
      },
    },
    {
      title: 'D. SYARAT – SYARAT PENDAFTARAN LPQ AL AMIN KRAMAS',
      description: [
        '1. Orang tua / wali calon santri baru sowan (memasrahkan kepada Kepala Lembaga).',
        '2. Mengisi formulir pendaftaran selengkap-lengkapnya dan dapat dipertanggungjawabkan kebenarannya.',
        '3. Menyerahkan FotoCopy Akta Kelahiran (1x), FotoCopy Kartu Keluarga / KK (1x), dan Pas Foto 3x4 (2 lembar) ke pengurus.',
        '4. Biaya administrasi pendaftaran santri baru Rp 50.000,- (Rp 10.000 pendaftaran 1x seumur hidup, Rp 20.000 paket buku & kitab awal, Rp 20.000 iuran bulan pertama).',
        '5. Iuran bulanan Rp 20.000,- (paling lambat tanggal 10 awal bulan) serta infaq seikhlasnya untuk operasional & kegiatan LPQ.',
        '6. Orang tua menandatangani surat pernyataan/persetujuan.',
      ].join('\n'),
      textItem: {},
    },
    {
      title: 'Pernyataan & Persetujuan Orang Tua / Wali Santri',
      description:
        'Dengan mencentang kotak ini, saya menyatakan seluruh data di atas benar dan menyetujui ketentuan LPQ Al Amin Kramas.',
      questionItem: {
        question: {
          required: true,
          choiceQuestion: {
            type: 'CHECKBOX',
            options: [
              {
                value:
                  'Ya, data yang saya isi benar dan saya menyetujui Syarat-Syarat LPQ Al Amin Kramas',
              },
            ],
            shuffle: false,
          },
        },
      },
    },
    {
      title: 'Izin Dokumentasi Foto Kegiatan Lembaga (Opsional)',
      description:
        'Apakah mengizinkan dokumentasi foto kegiatan santri digunakan untuk publikasi kegiatan LPQ Al Amin Kramas?',
      questionItem: {
        question: {
          required: false,
          choiceQuestion: {
            type: 'RADIO',
            options: [
              { value: 'Ya, mengizinkan' },
              { value: 'Tidak mengizinkan' },
            ],
            shuffle: false,
          },
        },
      },
    },
  ];

  const requests: Array<Record<string, unknown>> = [
    {
      updateFormInfo: {
        info: {
          description,
        },
        updateMask: 'description',
      },
    },
    ...itemsToCreate.map((item, index) => ({
      createItem: {
        item,
        location: { index },
      },
    })),
  ];

  const updated = await formsFetch<{ form?: GoogleFormResource }>(
    `${FORMS_API_BASE}/${safeFormId}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        includeFormInResponse: true,
        requests,
      }),
    }
  );

  const formMeta = updated.form || created;
  const responderUri =
    formMeta.responderUri ||
    created.responderUri ||
    `https://docs.google.com/forms/d/${safeFormId}/viewform`;
  const editUri = `https://docs.google.com/forms/d/${safeFormId}/edit`;

  return {
    unit: unitCode,
    formId: formMeta.formId || created.formId,
    title: formMeta.info?.title || formTitle,
    responderUri,
    editUri,
  };
}
