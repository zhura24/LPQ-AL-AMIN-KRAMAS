import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Images,
  Link2,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_MEDIA_SLOTS } from '../../data/defaultSiteConfig';
import type { MediaSlotKey, SiteMediaItem } from '../../types/tpq';
import { db } from '../../lib/firebase';
import {
  compressImageFile,
  estimateDataUrlKb,
  resolveGalleryItems,
  resolveSlotPhoto,
  validateMediaSourceUrl,
  type ResolvedGalleryItem,
  type ResolvedSlotPhoto,
} from '../../lib/siteMedia';
import { useModalA11y } from '../../lib/useModalA11y';

interface MediaManagerTabProps {
  mediaItems: SiteMediaItem[];
  adminUser: { uid: string; name: string };
  loading: boolean;
}

type ModalState =
  | { mode: 'slot'; slot: ResolvedSlotPhoto }
  | { mode: 'gallery-edit'; item: ResolvedGalleryItem }
  | { mode: 'gallery-create' }
  | null;

function clampOrder(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(999, Math.max(0, Math.round(value)));
}

function getFriendlyMediaError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (
    message.toLowerCase().includes('permission-denied') ||
    message.toLowerCase().includes('missing or insufficient permissions')
  ) {
    return 'Izin penyimpanan foto belum aktif di server Firebase. Pastikan aturan keamanan terbaru (firestore.rules) sudah di-deploy ke proyek Firebase yang aktif.';
  }
  return 'Gagal menyimpan perubahan foto. Periksa koneksi internet lalu coba lagi.';
}

function makeCustomGalleryId(): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `galeri-custom-${Date.now()}-${rand}`;
}

export function MediaManagerTab({
  mediaItems,
  adminUser,
  loading,
}: MediaManagerTabProps) {
  const [modal, setModal] = useState<ModalState>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pageError, setPageError] = useState('');
  const [pageSuccess, setPageSuccess] = useState('');
  const [confirmActionKey, setConfirmActionKey] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [caption, setCaption] = useState('');
  const [imageData, setImageData] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [showUrlOption, setShowUrlOption] = useState(false);
  const [aktif, setAktif] = useState(true);
  const [compressing, setCompressing] = useState(false);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modalFormRef = useModalA11y<HTMLFormElement>(
    Boolean(modal) && !saving && !compressing,
    () => setModal(null)
  );

  const safeAdminName = (adminUser.name || 'Pengurus LPQ').trim().slice(0, 120);
  const slotPhotos = DEFAULT_MEDIA_SLOTS.map((slot) =>
    resolveSlotPhoto(slot.slot_key, mediaItems)
  );
  const galleryItems = resolveGalleryItems(mediaItems, true);

  const showToast = (msg: string) => {
    setPageError('');
    setPageSuccess(msg);
    window.setTimeout(() => {
      setPageSuccess((curr) => (curr === msg ? '' : curr));
    }, 3500);
  };

  const resetFormFields = () => {
    setFormError('');
    setCompressing(false);
    setShowUrlOption(false);
    setUrlInput('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openSlotModal = (slot: ResolvedSlotPhoto) => {
    resetFormFields();
    setTitle(slot.title);
    setSubtitle(slot.subtitle);
    setCaption(slot.caption);
    setImageData(slot.src);
    setUrlInput(slot.src.startsWith('data:') ? '' : slot.src);
    setAktif(true);
    setConfirmActionKey(null);
    setModal({ mode: 'slot', slot });
  };

  const openGalleryEdit = (item: ResolvedGalleryItem) => {
    resetFormFields();
    setTitle(item.title);
    setSubtitle(item.subtitle);
    setCaption(item.caption);
    setImageData(item.src);
    setUrlInput(item.src.startsWith('data:') ? '' : item.src);
    setAktif(!item.isHidden);
    setConfirmActionKey(null);
    setModal({ mode: 'gallery-edit', item });
  };

  const openGalleryCreate = () => {
    resetFormFields();
    setTitle('');
    setSubtitle('');
    setCaption('');
    setImageData('');
    setAktif(true);
    setConfirmActionKey(null);
    setModal({ mode: 'gallery-create' });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1200,
        maxChars: 360000,
      });
      setImageData(compressed);
      setUrlInput('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Foto gagal diproses. Coba pilih file JPG/PNG/WebP lain.'
      );
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    const validationErr = validateMediaSourceUrl(trimmed);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }
    setFormError('');
    setImageData(trimmed);
  };

  const handleSubmitModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    setFormError('');

    const cleanTitle = title.trim().slice(0, 160);
    const cleanSubtitle = subtitle.trim().slice(0, 240);
    const cleanCaption = caption.trim().slice(0, 400);
    const cleanImage = imageData.trim();

    if (cleanTitle.length < 2) {
      setFormError('Judul foto minimal 2 karakter.');
      return;
    }

    const imgErr = validateMediaSourceUrl(cleanImage);
    if (imgErr) {
      setFormError(imgErr);
      return;
    }

    setSaving(true);
    try {
      const batch = writeBatch(db);
      let docId = '';
      let kind: 'slot' | 'gallery' = 'gallery';
      let slotKey: MediaSlotKey | '' = '';
      let urutan = 0;
      let nextAktif = true;
      let logAction = 'Ubah Foto Website';
      let logSummary = '';

      if (modal.mode === 'slot') {
        docId = modal.slot.id;
        kind = 'slot';
        slotKey = modal.slot.slot_key;
        urutan = 0;
        nextAktif = true;
        logAction = 'Ganti Foto Halaman';
        logSummary = `Mengganti foto slot "${modal.slot.label}" (${cleanTitle.slice(0, 70)})`;
      } else if (modal.mode === 'gallery-edit') {
        docId = modal.item.id;
        kind = 'gallery';
        slotKey = '';
        urutan = clampOrder(modal.item.urutan);
        nextAktif = Boolean(aktif);
        logAction = 'Ubah Foto Galeri';
        logSummary = `Memperbarui foto galeri "${cleanTitle.slice(0, 70)}"`;
      } else {
        docId = makeCustomGalleryId();
        kind = 'gallery';
        slotKey = '';
        const maxOrder = galleryItems.reduce(
          (acc, curr) => Math.max(acc, curr.urutan),
          -10
        );
        urutan = clampOrder(maxOrder + 10);
        nextAktif = Boolean(aktif);
        logAction = 'Tambah Foto Galeri';
        logSummary = `Menambahkan foto galeri baru "${cleanTitle.slice(0, 70)}"`;
      }

      batch.set(doc(db, 'site_media', docId), {
        kind,
        slot_key: slotKey,
        title: cleanTitle,
        subtitle: cleanSubtitle,
        caption: cleanCaption,
        image_data: cleanImage,
        urutan,
        aktif: nextAktif,
        updated_at: serverTimestamp(),
        updated_by: adminUser.uid,
      });

      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: docId,
        jenis_perubahan: logAction,
        ringkasan: logSummary.slice(0, 500),
        nama_petugas: safeAdminName,
        uid_petugas: adminUser.uid,
      });

      await batch.commit();
      setModal(null);
      showToast('Foto berhasil disimpan dan langsung tampil di website.');
    } catch (err) {
      setFormError(getFriendlyMediaError(err));
      console.warn('Save site_media failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async (
    id: string,
    label: string,
    typeLabel: string
  ) => {
    setBusyId(id);
    setPageError('');
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'site_media', id));
      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: id,
        jenis_perubahan: `Kembalikan ${typeLabel}`,
        ringkasan: `Mengembalikan "${label.slice(0, 80)}" ke foto bawaan`,
        nama_petugas: safeAdminName,
        uid_petugas: adminUser.uid,
      });
      await batch.commit();
      setConfirmActionKey(null);
      showToast('Foto dikembalikan ke versi bawaan.');
    } catch (err) {
      setPageError(getFriendlyMediaError(err));
      console.warn('Reset site_media failed:', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCustomGallery = async (item: ResolvedGalleryItem) => {
    setBusyId(item.id);
    setPageError('');
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'site_media', item.id));
      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: item.id,
        jenis_perubahan: 'Hapus Foto Galeri',
        ringkasan: `Menghapus foto galeri "${item.title.slice(0, 80)}"`,
        nama_petugas: safeAdminName,
        uid_petugas: adminUser.uid,
      });
      await batch.commit();
      setConfirmActionKey(null);
      showToast('Foto berhasil dihapus dari galeri.');
    } catch (err) {
      setPageError(getFriendlyMediaError(err));
      console.warn('Delete site_media failed:', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleGalleryVisibility = async (item: ResolvedGalleryItem) => {
    setBusyId(item.id);
    setPageError('');
    try {
      const nextAktif = item.isHidden;
      const batch = writeBatch(db);
      batch.set(doc(db, 'site_media', item.id), {
        kind: 'gallery',
        slot_key: '',
        title: item.title.slice(0, 160),
        subtitle: item.subtitle.slice(0, 240),
        caption: item.caption.slice(0, 400),
        image_data: item.src,
        urutan: clampOrder(item.urutan),
        aktif: nextAktif,
        updated_at: serverTimestamp(),
        updated_by: adminUser.uid,
      });
      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: item.id,
        jenis_perubahan: 'Tampilan Foto Galeri',
        ringkasan: `"${item.title.slice(0, 70)}" diubah menjadi ${
          nextAktif ? 'Ditampilkan' : 'Disembunyikan'
        }`,
        nama_petugas: safeAdminName,
        uid_petugas: adminUser.uid,
      });
      await batch.commit();
      showToast(
        nextAktif
          ? 'Foto kembali ditampilkan di galeri website.'
          : 'Foto disembunyikan dari halaman galeri publik.'
      );
    } catch (err) {
      setPageError(getFriendlyMediaError(err));
      console.warn('Toggle site_media visibility failed:', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveGalleryItem = async (
    index: number,
    direction: 'up' | 'down'
  ) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= galleryItems.length) return;

    const currentItem = galleryItems[index];
    setBusyId(currentItem.id);
    setPageError('');

    try {
      const reordered = [...galleryItems];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, moved);

      const batch = writeBatch(db);
      let changedCount = 0;

      reordered.forEach((item, idx) => {
        const nextOrder = clampOrder(idx * 10);
        if (item.urutan !== nextOrder) {
          changedCount += 1;
          batch.set(doc(db, 'site_media', item.id), {
            kind: 'gallery',
            slot_key: '',
            title: item.title.slice(0, 160),
            subtitle: item.subtitle.slice(0, 240),
            caption: item.caption.slice(0, 400),
            image_data: item.src,
            urutan: nextOrder,
            aktif: !item.isHidden,
            updated_at: serverTimestamp(),
            updated_by: adminUser.uid,
          });
        }
      });

      if (changedCount === 0) return;

      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: currentItem.id,
        jenis_perubahan: 'Urutan Foto Galeri',
        ringkasan: `Mengubah urutan foto galeri "${currentItem.title.slice(0, 70)}"`,
        nama_petugas: safeAdminName,
        uid_petugas: adminUser.uid,
      });

      await batch.commit();
      showToast('Urutan foto galeri berhasil diperbarui.');
    } catch (err) {
      setPageError(getFriendlyMediaError(err));
      console.warn('Reorder site_media failed:', err);
    } finally {
      setBusyId(null);
    }
  };

  const previewIsDataUrl = imageData.startsWith('data:');
  const previewKb = previewIsDataUrl ? estimateDataUrlKb(imageData) : 0;

  return (
    <div className="space-y-6 min-w-0">
      {/* Intro Banner */}
      <section className="card-soft rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-x-clip">
        <div className="space-y-1 min-w-0">
          <h3 className="font-display text-xl font-semibold text-forest-deep">
            Kelola Foto &amp; Galeri Website
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed max-w-2xl">
            Ganti foto halaman utama, profil lembaga, atau galeri dokumentasi
            langsung dari HP atau komputer. Foto yang diunggah akan dikompres
            otomatis agar website tetap ringan dan cepat dibuka wali santri.
          </p>
        </div>

        <button
          type="button"
          onClick={openGalleryCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <ImagePlus className="w-4 h-4 shrink-0" />
          Tambah Foto Baru
        </button>
      </section>

      {pageError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
          {pageError}
        </div>
      )}

      {pageSuccess && (
        <div className="p-4 rounded-2xl bg-subtle border border-forest/20 text-xs font-medium text-forest-deep">
          {pageSuccess}
        </div>
      )}

      {/* Section 1: 6 Main Page Slots */}
      <section className="space-y-4 min-w-0">
        <div>
          <h4 className="font-display text-lg sm:text-xl font-semibold text-forest-deep">
            Foto Halaman Utama &amp; Profil (6 Slot)
          </h4>
          <p className="text-xs text-ink-muted mt-0.5">
            Keenam foto ini tampil pada bagian utama Beranda dan halaman Profil
            Lembaga.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {slotPhotos.map((slot) => {
            const confirmKey = `reset-${slot.id}`;
            const isBusy = busyId === slot.id;
            return (
              <article
                key={slot.id}
                className="card-soft rounded-3xl overflow-hidden flex flex-col justify-between min-w-0"
              >
                <div className="min-w-0">
                  <div className="aspect-[4/3] w-full bg-canvas overflow-hidden">
                    <img
                      src={slot.src}
                      alt={slot.title}
                      className={`w-full h-full object-cover ${
                        slot.objectPosition === 'top'
                          ? 'object-top'
                          : 'object-center'
                      }`}
                    />
                  </div>
                  <div className="p-5 space-y-2 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          slot.isCustomized ? 'text-gold-deep' : 'text-forest'
                        }`}
                      >
                        {slot.isCustomized ? 'Diubah Pengurus' : 'Foto Bawaan'}
                      </span>
                      <span className="text-ink-muted truncate">
                        {slot.ratioHint.replace('Disarankan ', '')}
                      </span>
                    </div>
                    <h5 className="font-display text-base font-semibold text-ink leading-snug">
                      {slot.label}
                    </h5>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {slot.location}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-border-hair/60 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openSlotModal(slot)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-forest text-white rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5 shrink-0" />
                    Ganti Foto
                  </button>

                  {slot.isCustomized &&
                    (confirmActionKey === confirmKey ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleResetToDefault(
                              slot.id,
                              slot.label,
                              'Foto Halaman'
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold bg-gold text-forest-deep rounded-full cursor-pointer whitespace-nowrap"
                        >
                          Ya, Kembalikan
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmActionKey(null)}
                          className="px-3 py-1.5 text-xs border border-border-hair rounded-full cursor-pointer"
                        >
                          Batal
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmActionKey(confirmKey)}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-ink-muted hover:text-forest hover:bg-canvas rounded-full cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        Kembalikan
                      </button>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Galeri Dokumentasi Resmi */}
      <section className="space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h4 className="font-display text-lg sm:text-xl font-semibold text-forest-deep">
              Galeri Dokumentasi Resmi ({galleryItems.length} Foto)
            </h4>
            <p className="text-xs text-ink-muted mt-0.5">
              Tampil pada halaman Profil Lembaga. Atur urutan, sembunyikan
              sementara, ganti gambar, atau tambah dokumentasi baru.
            </p>
          </div>
          <button
            type="button"
            onClick={openGalleryCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-canvas border border-border-hair text-forest text-xs font-semibold rounded-full hover:bg-subtle whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5 shrink-0" />
            Tambah Foto Galeri
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="card-soft rounded-3xl h-72 animate-pulse bg-white"
              />
            ))}
          </div>
        ) : galleryItems.length === 0 ? (
          <div className="card-soft rounded-3xl p-10 text-center space-y-2">
            <Images className="w-8 h-8 text-forest mx-auto" />
            <p className="text-sm font-semibold text-ink">
              Belum ada foto di galeri
            </p>
            <p className="text-xs text-ink-muted">
              Klik <strong>Tambah Foto Baru</strong> untuk mengunggah
              dokumentasi kegiatan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {galleryItems.map((item, idx) => {
              const isBusy = busyId === item.id;
              const resetKey = `reset-gal-${item.id}`;
              const deleteKey = `del-gal-${item.id}`;
              const statusLabel = item.isHidden
                ? 'Disembunyikan'
                : !item.isDefault
                  ? 'Foto Baru'
                  : item.isCustomized
                    ? 'Diubah'
                    : 'Bawaan';
              const statusTone = item.isHidden
                ? 'text-stone-600'
                : !item.isDefault || item.isCustomized
                  ? 'text-gold-deep'
                  : 'text-forest';

              return (
                <article
                  key={item.id}
                  className={`card-soft rounded-3xl overflow-hidden flex flex-col justify-between min-w-0 ${
                    item.isHidden ? 'opacity-75' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="aspect-[4/3] w-full bg-canvas overflow-hidden">
                      <img
                        src={item.src}
                        alt={item.title}
                        className={`w-full h-full object-cover transition-opacity ${
                          item.objectPosition === 'top'
                            ? 'object-top'
                            : 'object-center'
                        } ${item.isHidden ? 'grayscale opacity-60' : ''}`}
                      />
                    </div>
                    <div className="p-5 space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold ${statusTone}`}>
                          {statusLabel}
                        </span>
                        <span className="text-ink-muted tabular-nums">
                          Urutan {idx + 1}
                        </span>
                      </div>
                      <h5 className="font-display text-base font-semibold text-ink leading-snug line-clamp-2">
                        {item.title}
                      </h5>
                      {item.subtitle && (
                        <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-border-hair/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openGalleryEdit(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-canvas border border-border-hair text-forest rounded-full hover:bg-subtle disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5 shrink-0" />
                        Edit / Ganti
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || idx === 0}
                        aria-label="Geser ke atas"
                        title="Geser lebih awal"
                        onClick={() => handleMoveGalleryItem(idx, 'up')}
                        className="p-1.5 rounded-full bg-canvas border border-border-hair/80 text-ink hover:bg-subtle disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || idx === galleryItems.length - 1}
                        aria-label="Geser ke bawah"
                        title="Geser lebih akhir"
                        onClick={() => handleMoveGalleryItem(idx, 'down')}
                        className="p-1.5 rounded-full bg-canvas border border-border-hair/80 text-ink hover:bg-subtle disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-label={
                          item.isHidden
                            ? 'Tampilkan di website'
                            : 'Sembunyikan dari website'
                        }
                        title={
                          item.isHidden
                            ? 'Tampilkan di website'
                            : 'Sembunyikan sementara'
                        }
                        onClick={() => handleToggleGalleryVisibility(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-full cursor-pointer whitespace-nowrap ${
                          item.isHidden
                            ? 'bg-subtle text-forest'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {item.isHidden ? (
                          <>
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            Tampilkan
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 shrink-0" />
                            Sembunyikan
                          </>
                        )}
                      </button>

                      {item.isDefault && item.isCustomized && (
                        confirmActionKey === resetKey ? (
                          <span className="inline-flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleResetToDefault(
                                  item.id,
                                  item.title,
                                  'Foto Galeri'
                                )
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold bg-gold text-forest-deep rounded-full cursor-pointer whitespace-nowrap"
                            >
                              Ya, Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmActionKey(null)}
                              className="px-2 py-1.5 text-xs border border-border-hair rounded-full cursor-pointer"
                            >
                              Batal
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label="Kembalikan ke foto bawaan"
                            title="Kembalikan ke bawaan"
                            onClick={() => setConfirmActionKey(resetKey)}
                            className="p-1.5 text-ink-muted hover:text-forest hover:bg-canvas rounded-full cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}

                      {!item.isDefault && (
                        confirmActionKey === deleteKey ? (
                          <span className="inline-flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteCustomGallery(item)}
                              className="px-2.5 py-1.5 text-xs font-semibold bg-red-700 text-white rounded-full cursor-pointer whitespace-nowrap"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmActionKey(null)}
                              className="px-2 py-1.5 text-xs border border-border-hair rounded-full cursor-pointer"
                            >
                              Batal
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label="Hapus foto galeri"
                            title="Hapus foto"
                            onClick={() => setConfirmActionKey(deleteKey)}
                            className="p-1.5 text-red-700 hover:bg-red-50 rounded-full cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Photo Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            ref={modalFormRef}
            tabIndex={-1}
            onSubmit={handleSubmitModal}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl focus:outline-none"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-border-hair/70">
              <div className="min-w-0 space-y-0.5">
                <h3 className="font-display text-2xl font-semibold text-forest-deep">
                  {modal.mode === 'slot'
                    ? 'Ganti Foto Halaman'
                    : modal.mode === 'gallery-create'
                      ? 'Tambah Foto Galeri Baru'
                      : 'Edit / Ganti Foto Galeri'}
                </h3>
                {modal.mode === 'slot' && (
                  <p className="text-xs text-ink-muted">
                    {modal.slot.label} · {modal.slot.ratioHint}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setModal(null)}
                className="p-2 rounded-2xl bg-canvas text-ink-muted hover:text-ink cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
                {formError}
              </div>
            )}

            {/* Live Preview + Upload Picker */}
            <div className="space-y-3">
              <div className="aspect-[16/10] w-full rounded-2xl bg-canvas overflow-hidden flex items-center justify-center">
                {imageData ? (
                  <img
                    src={imageData}
                    alt={title || 'Pratinjau foto'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center space-y-2 p-6 text-ink-muted">
                    <Images className="w-8 h-8 mx-auto text-forest/60" />
                    <p className="text-xs">
                      Belum ada foto dipilih. Pilih file dari HP/komputer di
                      bawah.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    {compressing
                      ? 'Mengompres foto...'
                      : imageData
                        ? 'Pilih Foto Lain'
                        : 'Pilih File Foto (JPG/PNG/WebP)'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowUrlOption((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-canvas border border-border-hair text-ink text-xs font-medium rounded-full hover:bg-subtle cursor-pointer whitespace-nowrap"
                  >
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    Atau Pakai Tautan
                    {showUrlOption ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                </div>

                {previewIsDataUrl && (
                  <span className="text-xs font-medium text-forest tabular-nums">
                    Terkompres: ~{previewKb} KB
                  </span>
                )}
              </div>

              {showUrlOption && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://... atau /gallery/nama-file.webp"
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-xs bg-canvas border border-border-hair rounded-2xl"
                  />
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="px-4 py-2.5 text-xs font-semibold bg-gold text-forest-deep rounded-full hover:bg-gold-hover cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    Terapkan Tautan
                  </button>
                </div>
              )}
            </div>

            {/* Metadata Fields */}
            <div className="grid grid-cols-1 gap-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Judul Foto *
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Peringatan Maulid Nabi Bersama Santri"
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Subjudul / Lokasi / Waktu{' '}
                  {modal.mode === 'slot' ? '(Opsional)' : ''}
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Contoh: Gedung Lantai 2 LPQ Al Amin Kramas"
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Keterangan Singkat
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Cerita singkat mengenai kegiatan di foto ini..."
                  className="w-full px-3.5 py-2.5 bg-canvas border border-border-hair rounded-2xl"
                />
              </div>

              {modal.mode !== 'slot' && (
                <label
                  htmlFor="media_aktif"
                  className="flex items-center gap-2.5 cursor-pointer pt-1"
                >
                  <input
                    id="media_aktif"
                    type="checkbox"
                    checked={aktif}
                    onChange={(e) => setAktif(e.target.checked)}
                    className="w-4 h-4 accent-forest"
                  />
                  <span className="text-xs font-medium text-ink">
                    Tampilkan foto ini di halaman Galeri Website
                  </span>
                </label>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-border-hair/70">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModal(null)}
                className="px-5 py-2.5 text-xs font-medium bg-white border border-border-hair rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || compressing}
                className="px-6 py-2.5 text-xs font-semibold bg-forest text-white rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Foto'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
