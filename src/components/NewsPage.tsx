import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Calendar, Newspaper, X } from 'lucide-react';
import type { NewsCategory, NewsItem, SiteConfig } from '../types/tpq';
import {
  COURTYARD_IMAGE_PATH,
  IQRA_STUDY_IMAGE_PATH,
  LANTERN_ARCH_IMAGE_PATH,
} from '../data/defaultSiteConfig';
import { IslamicPageBanner, SoftReveal } from './IslamicOrnaments';
import { useModalA11y } from '../lib/useModalA11y';

interface NewsPageProps {
  config: SiteConfig;
  newsItems: NewsItem[];
  loading?: boolean;
}

const CATEGORIES: ('Semua' | NewsCategory)[] = [
  'Semua',
  'Pengumuman',
  'Kegiatan',
  'Pendaftaran',
  'Prestasi',
];

function getArticleImage(category: NewsCategory): string {
  switch (category) {
    case 'Pendaftaran':
      return IQRA_STUDY_IMAGE_PATH;
    case 'Kegiatan':
      return LANTERN_ARCH_IMAGE_PATH;
    default:
      return COURTYARD_IMAGE_PATH;
  }
}

export function NewsPage({ config, newsItems, loading = false }: NewsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | NewsCategory>(
    'Semua'
  );
  const [activeArticle, setActiveArticle] = useState<NewsItem | null>(null);
  const prefersReduced = useReducedMotion();
  const readerRef = useModalA11y<HTMLDivElement>(Boolean(activeArticle), () =>
    setActiveArticle(null)
  );

  const publishedNews = useMemo(
    () => newsItems.filter((n) => n.dipublikasikan),
    [newsItems]
  );

  const filteredNews = useMemo(() => {
    if (selectedCategory === 'Semua') return publishedNews;
    return publishedNews.filter((n) => n.kategori === selectedCategory);
  }, [publishedNews, selectedCategory]);

  const [leadArticle, ...restArticles] = filteredNews;

  return (
    <div>
      <IslamicPageBanner
        kicker="Kabar Lembaga · LPQ Al Amin Kramas"
        title={`Berita & Pengumuman ${config.nama_tpq}`}
        subtitle="Informasi kegiatan TKQ, TPQ, TQA, jadwal mengaji Metode Yanbu'a, serta pengumuman resmi dari pengurus & paguyuban."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-14 space-y-8 sm:space-y-10">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-subtle rounded-2xl max-w-full">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center justify-center px-4 py-2 min-h-11 sm:min-h-0 text-xs font-medium rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-forest text-white font-semibold shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <span className="text-xs text-ink-muted tabular-nums">
            {filteredNews.length} berita
          </span>
        </div>

        {/* Articles */}
        {loading && filteredNews.length === 0 ? (
          <div
            role="status"
            aria-live="polite"
            className="card-soft rounded-3xl p-12 text-center space-y-3"
          >
            <span
              aria-hidden="true"
              className="inline-block w-6 h-6 rounded-full border-2 border-forest/25 border-t-[#14532D] animate-spin motion-reduce:animate-none"
            />
            <p className="text-sm font-medium text-ink-muted">
              Memuat berita terbaru…
            </p>
          </div>
        ) : filteredNews.length === 0 ? (
          <div className="card-soft rounded-3xl p-12 text-center space-y-2" role="status" aria-live="polite">
            <Newspaper className="w-8 h-8 text-forest mx-auto" />
            <p className="text-sm font-semibold text-ink">
              {publishedNews.length === 0 || selectedCategory === 'Semua'
                ? 'Belum ada berita atau pengumuman yang ditayangkan'
                : `Belum ada berita pada kategori ${selectedCategory}`}
            </p>
            <p className="text-xs text-ink-muted">
              {publishedNews.length === 0 || selectedCategory === 'Semua'
                ? 'Informasi kegiatan dan pengumuman resmi dari pengurus akan tampil di halaman ini.'
                : 'Pilih kategori lain atau lihat Semua untuk melihat kabar terbaru.'}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Lead Story Feature */}
            {leadArticle && (
              <SoftReveal>
                <article
                  onClick={() => setActiveArticle(leadArticle)}
                  className="card-soft card-soft-hover rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 cursor-pointer group"
                >
                  <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto bg-subtle overflow-hidden">
                    <img
                      src={getArticleImage(leadArticle.kategori)}
                      alt={leadArticle.judul}
                      width={1200}
                      height={896}
                      decoding="async"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-between space-y-5 min-w-0">
                    <div className="space-y-3 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                        <span className="font-semibold text-forest">
                          {leadArticle.kategori}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {leadArticle.tanggal_publikasi}
                        </span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep leading-snug">
                        {leadArticle.judul}
                      </h2>
                      <p className="text-sm sm:text-base text-ink-muted leading-relaxed line-clamp-3">
                        {leadArticle.ringkasan}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-border-hair/70 flex items-center justify-between gap-3">
                      <span className="text-xs text-ink-muted truncate">
                        {leadArticle.penulis}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest shrink-0">
                        Baca Artikel
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              </SoftReveal>
            )}

            {/* Companion Articles Grid */}
            {restArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {restArticles.map((article, idx) => (
                  <SoftReveal key={article.id} delay={idx * 0.05} className="h-full">
                    <article
                      onClick={() => setActiveArticle(article)}
                      className="h-full card-soft card-soft-hover rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer group"
                    >
                      <div className="aspect-[16/10] bg-subtle overflow-hidden">
                        <img
                          src={getArticleImage(article.kategori)}
                          alt={article.judul}
                          width={1200}
                          height={896}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-6 flex-1 flex flex-col justify-between space-y-4 min-w-0">
                        <div className="space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                            <span className="font-semibold text-forest">
                              {article.kategori}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {article.tanggal_publikasi}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-ink leading-snug">
                            {article.judul}
                          </h3>
                          <p className="text-sm text-ink-muted line-clamp-2 leading-relaxed">
                            {article.ringkasan}
                          </p>
                        </div>
                        <div className="pt-3 border-t border-border-hair/70 flex items-center justify-between gap-3 text-xs">
                          <span className="text-ink-muted truncate">
                            {article.penulis}
                          </span>
                          <span className="font-semibold text-forest shrink-0">
                            Baca →
                          </span>
                        </div>
                      </div>
                    </article>
                  </SoftReveal>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Smooth Reader Modal */}
        <AnimatePresence>
          {activeArticle && (
            <motion.div
              ref={readerRef}
              tabIndex={-1}
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 focus:outline-none"
              role="dialog"
              aria-modal="true"
              aria-label={activeArticle.judul}
              onClick={() => setActiveArticle(null)}
            >
              <motion.article
                initial={prefersReduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-7 sm:p-9 space-y-5 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-border-hair/70">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-ink-muted">
                      <span className="font-semibold text-forest">
                        {activeArticle.kategori}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {activeArticle.tanggal_publikasi}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeArticle.penulis}</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep leading-tight">
                      {activeArticle.judul}
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label="Tutup"
                    onClick={() => setActiveArticle(null)}
                    className="p-2.5 rounded-2xl bg-canvas text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-subtle">
                  <img
                    src={getArticleImage(activeArticle.kategori)}
                    alt={activeArticle.judul}
                    width={1200}
                    height={896}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <p className="text-base font-medium text-forest leading-relaxed">
                  {activeArticle.ringkasan}
                </p>

                <div className="text-sm sm:text-base text-ink leading-relaxed whitespace-pre-line">
                  {activeArticle.isi}
                </div>
              </motion.article>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
