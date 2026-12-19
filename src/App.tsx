import { lazy, Suspense, useEffect, useState } from 'react';
import type { NewsItem, PublicPage, SiteConfig } from './types/tpq';
import {
  DEFAULT_NEWS_ITEMS,
  DEFAULT_SITE_CONFIG,
} from './data/defaultSiteConfig';
import { usePublicContent } from './lib/usePublicContent';
import { ErrorBoundary } from './components/ErrorBoundary';
import { applyPageMeta, pageFromLocation, pathFor } from './lib/routes';
import { PublicNavbar } from './components/PublicNavbar';
import { PublicFooter } from './components/PublicFooter';
import { PublicHomePage } from './components/PublicHomePage';
import { AboutPage } from './components/AboutPage';
import { ProgramsSchedulePage } from './components/ProgramsSchedulePage';
import { NewsPage } from './components/NewsPage';
import { RegistrationPage } from './components/RegistrationPage';
import { ContactLocationPage } from './components/ContactLocationPage';
// The admin portal (auth, CRUD tables, config editor) is ~4.8k lines that a
// public visitor never uses. Loading it on demand keeps it out of the initial
// bundle while the /admin route still works on a direct load.
const AdminPortal = lazy(() =>
  import('./components/AdminPortal').then((module) => ({ default: module.AdminPortal }))
);

const VALID_PAGES: PublicPage[] = [
  'beranda',
  'tentang',
  'program',
  'berita',
  'pendaftaran',
  'kontak',
  'admin',
];

function getInitialPage(): PublicPage {
  return pageFromLocation(window.location.pathname, window.location.hash);
}

function TpqApplication() {
  const [currentPage, setCurrentPage] = useState<PublicPage>(getInitialPage);
  // Live Firestore content is loaded after the first paint; until then the
  // bundled defaults render, so no state here blocks the shell.
  const {
    siteConfig,
    configInitializedInDb,
    dbNewsItems,
    newsLoading,
    mediaItems,
  } = usePublicContent();


  // One-time cleanup of legacy hash links (#tentang, #berita, ...) so shared
  // URLs from the old build land on the canonical path without a visible hop.
  useEffect(() => {
    if (window.location.hash && window.location.pathname === '/') {
      const legacy = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (VALID_PAGES.includes(legacy as PublicPage)) {
        window.history.replaceState(
          null,
          '',
          pathFor(legacy as PublicPage) + window.location.search
        );
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(getInitialPage());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Keep <title>, description, canonical and social tags on the active route.
  useEffect(() => {
    applyPageMeta(currentPage);
  }, [currentPage]);

  const handleNavigate = (page: PublicPage) => {
    setCurrentPage(page);
    const nextPath = pathFor(page);
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath + window.location.search);
    }
  };

  // Before the first admin visit seeds Firestore, show default example news;
  // once site_config/public exists, Firestore /news is the live source of truth.
  const effectiveNewsItems =
    !configInitializedInDb && dbNewsItems.length === 0
      ? DEFAULT_NEWS_ITEMS
      : dbNewsItems;

  if (currentPage === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-canvas text-forest">
            <p role="status" className="text-sm font-medium">
              Memuat portal pengurus…
            </p>
          </div>
        }
      >
        <AdminPortal config={siteConfig} onNavigate={handleNavigate} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <PublicNavbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        brandName={siteConfig.nama_tpq}
        registrationOpen={siteConfig.pendaftaran_dibuka}
      />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {currentPage === 'beranda' && (
          <PublicHomePage
            config={siteConfig}
            newsItems={effectiveNewsItems}
            mediaItems={mediaItems}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'tentang' && (
          <AboutPage
            config={siteConfig}
            mediaItems={mediaItems}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'program' && (
          <ProgramsSchedulePage
            config={siteConfig}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'berita' && (
          <NewsPage
            config={siteConfig}
            newsItems={effectiveNewsItems}
            loading={newsLoading && dbNewsItems.length === 0}
          />
        )}
        {currentPage === 'pendaftaran' && (
          <RegistrationPage config={siteConfig} />
        )}
        {currentPage === 'kontak' && (
          <ContactLocationPage config={siteConfig} />
        )}
      </main>

      <PublicFooter
        config={siteConfig}
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TpqApplication />
    </ErrorBoundary>
  );
}
