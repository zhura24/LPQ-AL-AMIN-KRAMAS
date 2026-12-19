import {
  BROCHURE_GALLERY_ITEMS,
  DEFAULT_MEDIA_SLOTS,
  type BrochureGalleryItem,
  type DefaultMediaSlot,
} from '../data/defaultSiteConfig';
import type { MediaSlotKey, SiteMediaItem } from '../types/tpq';

export interface ResolvedGalleryItem extends BrochureGalleryItem {
  isDefault: boolean;
  isCustomized: boolean;
  isHidden: boolean;
  urutan: number;
  objectPosition: 'top' | 'center';
}

export interface ResolvedSlotPhoto extends DefaultMediaSlot {
  isCustomized: boolean;
}

export function resolveSlotPhoto(
  slotKey: MediaSlotKey,
  mediaItems: SiteMediaItem[]
): ResolvedSlotPhoto {
  const def =
    DEFAULT_MEDIA_SLOTS.find((s) => s.slot_key === slotKey) ||
    DEFAULT_MEDIA_SLOTS[0];
  const override = mediaItems.find(
    (m) => m.kind === 'slot' && m.slot_key === slotKey && m.aktif
  );

  if (!override || !override.image_data.trim()) {
    return { ...def, isCustomized: false };
  }

  return {
    ...def,
    src: override.image_data.trim(),
    title: override.title.trim() || def.title,
    subtitle: override.subtitle.trim() || def.subtitle,
    caption: override.caption.trim() || def.caption,
    isCustomized: true,
  };
}

export function resolveGalleryItems(
  mediaItems: SiteMediaItem[],
  includeHidden = false
): ResolvedGalleryItem[] {
  const byId = new Map<string, SiteMediaItem>();
  for (const item of mediaItems) {
    if (item.kind === 'gallery') {
      byId.set(item.id, item);
    }
  }

  const defaultIds = new Set(BROCHURE_GALLERY_ITEMS.map((d) => d.id));
  const merged: ResolvedGalleryItem[] = [];

  BROCHURE_GALLERY_ITEMS.forEach((def, idx) => {
    const ov = byId.get(def.id);
    const isHidden = ov ? !ov.aktif : false;
    if (isHidden && !includeHidden) return;

    merged.push({
      id: def.id,
      src: ov && ov.image_data.trim() ? ov.image_data.trim() : def.src,
      title: ov && ov.title.trim() ? ov.title.trim() : def.title,
      subtitle: ov ? ov.subtitle.trim() : def.subtitle,
      caption: ov ? ov.caption.trim() : def.caption,
      objectPosition: def.objectPosition || 'center',
      isDefault: true,
      isCustomized: Boolean(ov),
      isHidden,
      urutan: typeof ov?.urutan === 'number' ? ov.urutan : idx * 10,
    });
  });

  // Newly added gallery photos from admin
  const customDocs = mediaItems
    .filter((m) => m.kind === 'gallery' && !defaultIds.has(m.id))
    .sort((a, b) => a.urutan - b.urutan);

  customDocs.forEach((docItem, idx) => {
    if (!docItem.aktif && !includeHidden) return;
    if (!docItem.image_data.trim()) return;
    merged.push({
      id: docItem.id,
      src: docItem.image_data.trim(),
      title: docItem.title.trim() || 'Dokumentasi Kegiatan',
      subtitle: docItem.subtitle.trim(),
      caption: docItem.caption.trim(),
      objectPosition: 'center',
      isDefault: false,
      isCustomized: true,
      isHidden: !docItem.aktif,
      urutan:
        typeof docItem.urutan === 'number'
          ? docItem.urutan
          : (BROCHURE_GALLERY_ITEMS.length + idx) * 10,
    });
  });

  merged.sort((a, b) => a.urutan - b.urutan);
  return merged;
}

export function validateMediaSourceUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'URL foto tidak boleh kosong.';
  if (
    value.startsWith('/gallery/') ||
    value.startsWith('/assets/')
  ) {
    if (value.length > 200 || !/^\/(gallery|assets)\/[a-zA-Z0-9._/\-]+$/.test(value)) {
      return 'Path foto lokal tidak valid.';
    }
    return null;
  }
  if (value.startsWith('https://')) {
    if (value.length > 500 || /\s/.test(value)) {
      return 'URL gambar https:// terlalu panjang atau mengandung spasi.';
    }
    return null;
  }
  if (
    value.startsWith('data:image/webp;base64,') ||
    value.startsWith('data:image/jpeg;base64,') ||
    value.startsWith('data:image/png;base64,')
  ) {
    if (value.length > 450000) {
      return 'Ukuran gambar terlalu besar. Silakan pilih foto lain agar dikompres otomatis.';
    }
    return null;
  }
  return 'Gunakan tombol Pilih File Foto dari HP/komputer, atau masukkan tautan yang diawali https://';
}

export function isAcceptedImageFile(file: File): boolean {
  return ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
}

/**
 * Resize and compress an uploaded image file in the browser so it always fits
 * comfortably inside a single Firestore document (<= 360 KB data URL).
 */
export async function compressImageFile(
  file: File,
  options?: { maxDimension?: number; maxChars?: number }
): Promise<string> {
  if (!isAcceptedImageFile(file)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran file asli maksimal 15 MB.');
  }

  const maxChars = options?.maxChars ?? 360000;
  let maxDim = options?.maxDimension ?? 1200;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('File foto gagal dibaca.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar.');
    }

    const encode = (width: number, height: number, mime: string, q: number) => {
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL(mime, q);
    };

    const qualities = [0.82, 0.72, 0.62, 0.5];
    const dims = [maxDim, Math.round(maxDim * 0.8), Math.round(maxDim * 0.65), 640];

    for (const dim of dims) {
      const scale = Math.min(1, dim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      for (const q of qualities) {
        const webp = encode(w, h, 'image/webp', q);
        if (webp.startsWith('data:image/webp;base64,') && webp.length <= maxChars) {
          return webp;
        }
        const jpeg = encode(w, h, 'image/jpeg', q);
        if (jpeg.startsWith('data:image/jpeg;base64,') && jpeg.length <= maxChars) {
          return jpeg;
        }
      }
    }

    throw new Error('Foto terlalu detail untuk dikompres otomatis. Coba gunakan foto lain yang lebih ringan.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function estimateDataUrlKb(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  if (idx === -1) return 0;
  return Math.round(((dataUrl.length - idx - 1) * 3) / 4 / 1024);
}
