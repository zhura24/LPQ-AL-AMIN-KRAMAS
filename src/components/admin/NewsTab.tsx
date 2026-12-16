import { useState, type FormEvent } from 'react';
import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  Calendar,
  Edit3,
  Eye,
  EyeOff,
  Newspaper,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { NewsCategory, NewsItem } from '../../types/tpq';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useModalA11y } from '../../lib/useModalA11y';

interface NewsTabProps {
  newsItems: NewsItem[];
  adminUser: { uid: string; name: string };
  loading: boolean;
}

const NEWS_CATEGORIES: NewsCategory[] = [
  'Pengumuman',
  'Kegiatan',
  'Pendaftaran',
  'Prestasi',
];

export function NewsTab({ newsItems, adminUser, loading }: NewsTabProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingItem, setEditingItem] = useState<NewsItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState<NewsCategory>('Pengumuman');
  const [tanggalPublikasi, setTanggalPublikasi] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [ringkasan, setRingkasan] = useState('');
  const [isi, setIsi] = useState('');
  const [penulis, setPenulis] = useState(adminUser.name);
  const [dipublikasikan, setDipublikasikan] = useState(true);

  const newsModalRef = useModalA11y<HTMLFormElement>(
    Boolean(modalMode) && !saving,
    () => setModalMode(null)
  );

  const openCreate = () => {
    setEditingItem(null);
    setConfirmDeleteId(null);
    setFormError('');
    setJudul('');
    setKategori('Pengumuman');
    setTanggalPublikasi(new Date().toISOString().slice(0, 10));
    setRingkasan('');
    setIsi('');
    setPenulis(adminUser.name || 'Pengurus LPQ Al Amin Kramas');
    setDipublikasikan(true);
    setModalMode('create');
  };

  const openEdit = (item: NewsItem) => {
    setEditingItem(item);
    setConfirmDeleteId(null);
    setFormError('');
    setJudul(item.judul);
    setKategori(item.kategori);
    setTanggalPublikasi(item.tanggal_publikasi);
    setRingkasan(item.ringkasan);
    setIsi(item.isi);
    setPenulis(item.penulis);
    setDipublikasikan(item.dipublikasikan);
    setModalMode('edit');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (judul.trim().length < 3) {
      setFormError('Judul berita minimal 3 karakter.');
      return;
    }
    if (!tanggalPublikasi.trim()) {
      setFormError('Tanggal pengumuman wajib dipilih.');
      return;
    }
    if (ringkasan.trim().length < 5) {
      setFormError('Ringkasan singkat minimal 5 karakter.');
      return;
    }
    if (isi.trim().length < 10) {
      setFormError('Isi pengumuman lengkap minimal 10 karakter.');
      return;
    }

    setSaving(true);
    try {
      const batch = writeBatch(db);
      if (modalMode === 'create') {
        const newsRef = doc(collection(db, 'news'));
        batch.set(newsRef, {
          judul: judul.trim().slice(0, 160),
          ringkasan: ringkasan.trim().slice(0, 320),
          isi: isi.trim().slice(0, 4000),
          kategori,
          tanggal_publikasi: tanggalPublikasi.slice(0, 20),
          dipublikasikan: Boolean(dipublikasikan),
          penulis: (penulis.trim() || adminUser.name).slice(0, 120),
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });

        const logRef = doc(collection(db, 'audit_logs'));
        batch.set(logRef, {
          tanggal: serverTimestamp(),
          target_id: newsRef.id,
          jenis_perubahan: 'Tambah Berita Website',
          ringkasan: `Menambahkan berita "${judul.trim().slice(0, 80)}" (${dipublikasikan ? 'Terbit' : 'Draf'})`,
          nama_petugas: adminUser.name,
          uid_petugas: adminUser.uid,
        });
      } else if (modalMode === 'edit' && editingItem) {
        const newsRef = doc(db, 'news', editingItem.id);
        batch.update(newsRef, {
          judul: judul.trim().slice(0, 160),
          ringkasan: ringkasan.trim().slice(0, 320),
          isi: isi.trim().slice(0, 4000),
          kategori,
          tanggal_publikasi: tanggalPublikasi.slice(0, 20),
          dipublikasikan: Boolean(dipublikasikan),
          penulis: (penulis.trim() || adminUser.name).slice(0, 120),
          updated_at: serverTimestamp(),
        });

        const logRef = doc(collection(db, 'audit_logs'));
        batch.set(logRef, {
          tanggal: serverTimestamp(),
          target_id: editingItem.id,
          jenis_perubahan: 'Edit Berita Website',
          ringkasan: `Memperbarui berita "${judul.trim().slice(0, 80)}" (${dipublikasikan ? 'Terbit' : 'Draf'})`,
          nama_petugas: adminUser.name,
          uid_petugas: adminUser.uid,
        });
      }

      await batch.commit();
      setModalMode(null);
    } catch (err) {
      setFormError(
        'Gagal menyimpan pengumuman. Periksa koneksi internet lalu coba lagi.'
      );
      handleFirestoreError(err, OperationType.WRITE, 'news');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: NewsItem) => {
    try {
      const batch = writeBatch(db);
      const newsRef = doc(db, 'news', item.id);
      const nextPub = !item.dipublikasikan;
      batch.update(newsRef, {
        dipublikasikan: nextPub,
        updated_at: serverTimestamp(),
      });

      const logRef = doc(collection(db, 'audit_logs'));
      batch.set(logRef, {
        tanggal: serverTimestamp(),
        target_id: item.id,
        jenis_perubahan: 'Status Publikasi Berita',
        ringkasan: `${item.judul.slice(0, 80)} diubah menjadi ${nextPub ? 'Terbit' : 'Draf'}`,
        nama_petugas: adminUser.name,
        uid_petugas: adminUser.uid,
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `news/${item.id}`);
    }
  };

  const handleDelete = async (item: NewsItem) => {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'news', item.id));
      const logRef = doc(collection(db, 'audit_logs'));
      batch.set(logRef, {
        tanggal: serverTimestamp(),
        target_id: item.id,
        jenis_perubahan: 'Hapus Berita Website',
        ringkasan: `Menghapus berita "${item.judul.slice(0, 80)}"`,
        nama_petugas: adminUser.name,
        uid_petugas: adminUser.uid,
      });
      await batch.commit();
      setConfirmDeleteId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `news/${item.id}`);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="card-soft rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-x-clip">
        <div className="space-y-1 min-w-0">
          <h3 className="font-display text-xl font-semibold text-forest-deep">
            Tulis Kabar &amp; Pengumuman LPQ
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            Pengumuman yang ditayangkan di sini otomatis langsung tampil di
            halaman depan website untuk dibaca wali santri.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          Tulis Pengumuman Baru
        </button>
      </div>

      {/* Friendly Card List (Easy to tap on mobile & desktop) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="card-soft rounded-3xl p-6 h-40 animate-pulse bg-white"
            />
          ))}
        </div>
      ) : newsItems.length === 0 ? (
        <div className="card-soft rounded-3xl p-10 text-center space-y-2">
          <Newspaper className="w-8 h-8 text-forest mx-auto" />
          <p className="text-sm font-semibold text-ink">
            Belum ada kabar atau pengumuman
          </p>
          <p className="text-xs text-ink-muted">
            Klik tombol <strong>Tulis Pengumuman Baru</strong> di atas untuk
            mulai menulis.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {newsItems.map((item) => (
            <article
              key={item.id}
              className="card-soft rounded-3xl p-6 flex flex-col justify-between space-y-5 min-w-0"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span className="font-semibold text-forest">
                    {item.kategori}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.tanggal_publikasi}
                  </span>
                </div>
                <h4 className="font-display text-lg font-semibold text-ink leading-snug">
                  {item.judul}
                </h4>
                <p className="text-sm text-ink-muted line-clamp-2 leading-relaxed">
                  {item.ringkasan}
                </p>
              </div>

              <div className="pt-4 border-t border-border-hair/70 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleTogglePublish(item)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full cursor-pointer transition-colors ${
                    item.dipublikasikan
                      ? 'bg-subtle text-forest'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {item.dipublikasikan ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Tayang di Web
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Disembunyikan
                    </>
                  )}
                </button>

                {confirmDeleteId === item.id ? (
                  <span className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="px-3 py-1.5 text-xs font-semibold bg-red-700 text-white rounded-full cursor-pointer"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3 py-1.5 text-xs border border-border-hair rounded-full cursor-pointer"
                    >
                      Batal
                    </button>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-canvas border border-border-hair text-forest rounded-full hover:bg-subtle cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      aria-label="Hapus pengumuman"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="p-2 text-red-700 hover:bg-red-50 rounded-full cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            ref={newsModalRef}
            tabIndex={-1}
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl focus:outline-none"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-border-hair/70">
              <h3 className="font-display text-2xl font-semibold text-forest-deep min-w-0">
                {modalMode === 'create'
                  ? 'Tulis Pengumuman Baru'
                  : 'Ubah Kabar / Pengumuman'}
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setModalMode(null)}
                className="p-2 rounded-2xl bg-canvas text-ink-muted hover:text-ink cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm sm:items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink mb-1">
                  Judul Pengumuman *
                </label>
                <input
                  type="text"
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Jadwal Libur Hari Raya & Masuk Kembali"
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Jenis Kabar
                </label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as NewsCategory)}
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                >
                  {NEWS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={tanggalPublikasi}
                  onChange={(e) => setTanggalPublikasi(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink mb-1">
                  Ringkasan 1 Kalimat *
                </label>
                <input
                  type="text"
                  value={ringkasan}
                  onChange={(e) => setRingkasan(e.target.value)}
                  placeholder="Kalimat pendek yang muncul di halaman depan"
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink mb-1">
                  Isi Lengkap *
                </label>
                <textarea
                  rows={5}
                  value={isi}
                  onChange={(e) => setIsi(e.target.value)}
                  placeholder="Tulis informasi lengkap untuk wali santri..."
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Ditulis Oleh
                </label>
                <input
                  type="text"
                  value={penulis}
                  onChange={(e) => setPenulis(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              <label
                htmlFor="news_publish"
                className="flex items-center gap-2.5 min-h-[42px] cursor-pointer"
              >
                <input
                  id="news_publish"
                  type="checkbox"
                  checked={dipublikasikan}
                  onChange={(e) => setDipublikasikan(e.target.checked)}
                  className="w-4 h-4 accent-forest"
                />
                <span className="text-xs font-medium text-ink">
                  Langsung tampilkan di website
                </span>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-border-hair/70">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-5 py-2.5 text-xs font-medium bg-white border border-border-hair rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 text-xs font-semibold bg-forest text-white rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Pengumuman'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
