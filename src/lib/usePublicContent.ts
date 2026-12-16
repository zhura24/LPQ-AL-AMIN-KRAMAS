import { useEffect, useState } from 'react';
import type { NewsItem, SiteConfig } from '../types/tpq';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';

/**
 * Loads the published site config and news feed from Firestore.
 *
 * The first render already has DEFAULT_SITE_CONFIG, so the page paints before
 * any network work. The SDK itself is imported dynamically: it is the largest
 * dependency in the app and must not gate the first paint.
 */
export function usePublicContent() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [configInitializedInDb, setConfigInitializedInDb] = useState(false);
  const [dbNewsItems, setDbNewsItems] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let teardown: (() => void) | undefined;

    void (async () => {
      // Firestore is a ~490 KB module. Importing it inside the effect means the
      // prerendered shell and the default content paint first, then live data
      // arrives — instead of the first paint waiting on the whole SDK.
      const [firebaseModule, store] = await Promise.all([
        import('./firebase'),
        import('firebase/firestore'),
      ]);
      if (cancelled) return;

      const { db, handleFirestoreError, OperationType, testConnection } =
        firebaseModule;
      const { collection, doc, onSnapshot, query, where } = store;

      testConnection();

      const unsubConfig = onSnapshot(
      doc(db, 'site_config', 'public'),
      (snap) => {
        if (snap.exists()) {
          if (!cancelled) setConfigInitializedInDb(true);
          const data = snap.data() as Partial<SiteConfig>;
          const hasMultiUnit =
            Array.isArray(data.units) && data.units.length > 0;

          if (!hasMultiUnit) {
            // Upgrade legacy single-TPQ document view seamlessly to LPQ Al Amin Kramas
            // while preserving any existing Google Form URL inside the TPQ unit slot.
            const legacyUrl = (data.gform_url || '').trim();
            const legacyId = (data.gform_id || '').trim();
            const legacyEdit = (data.gform_edit_url || '').trim();
            const upgradedUnits = (DEFAULT_SITE_CONFIG.units || []).map((u) =>
              u.id === 'TPQ' && legacyUrl
                ? {
                    ...u,
                    gform_url: legacyUrl,
                    gform_id: legacyId,
                    gform_edit_url: legacyEdit,
                  }
                : u
            );
            if (!cancelled) setSiteConfig({
              ...DEFAULT_SITE_CONFIG,
              pendaftaran_dibuka:
                data.pendaftaran_dibuka ?? DEFAULT_SITE_CONFIG.pendaftaran_dibuka,
              gform_url: legacyUrl,
              gform_id: legacyId,
              gform_edit_url: legacyEdit,
              units: upgradedUnits,
            });
          } else {
            if (!cancelled) setSiteConfig({
              ...DEFAULT_SITE_CONFIG,
              ...data,
              misi:
                Array.isArray(data.misi) && data.misi.length > 0
                  ? data.misi
                  : DEFAULT_SITE_CONFIG.misi,
              nilai_lembaga:
                Array.isArray(data.nilai_lembaga) &&
                data.nilai_lembaga.length > 0
                  ? data.nilai_lembaga
                  : DEFAULT_SITE_CONFIG.nilai_lembaga,
              units: data.units,
              programs:
                Array.isArray(data.programs) && data.programs.length > 0
                  ? data.programs
                  : DEFAULT_SITE_CONFIG.programs,
              schedules:
                Array.isArray(data.schedules) && data.schedules.length > 0
                  ? data.schedules
                  : DEFAULT_SITE_CONFIG.schedules,
            });
          }
        } else {
          setConfigInitializedInDb(false);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'site_config/public');
      }
    );

      const unsubNews = onSnapshot(
      query(collection(db, 'news'), where('dipublikasikan', '==', true)),
      (snap) => {
        const items = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as NewsItem
        );
        items.sort((a, b) =>
          (b.tanggal_publikasi || '').localeCompare(a.tanggal_publikasi || '')
        );
        if (!cancelled) setDbNewsItems(items);
        if (!cancelled) setNewsLoading(false);
      },
      (err) => {
        if (!cancelled) setNewsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'news');
      }
    );

      teardown = () => {
        unsubConfig();
        unsubNews();
      };
    })();

    return () => {
      cancelled = true;
      teardown?.();
    };
  }, []);

  return { siteConfig, configInitializedInDb, dbNewsItems, newsLoading };
}
