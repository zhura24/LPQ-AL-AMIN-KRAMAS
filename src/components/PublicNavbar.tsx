import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import type { PublicPage } from '../types/tpq';
import { pathFor } from '../lib/routes';

interface PublicNavbarProps {
  currentPage: PublicPage;
  onNavigate: (page: PublicPage) => void;
  brandName: string;
  registrationOpen?: boolean;
}

const NAV_ITEMS: { id: Exclude<PublicPage, 'admin'>; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'tentang', label: 'Profil Lembaga' },
  { id: 'program', label: 'Program & Jadwal' },
  { id: 'berita', label: 'Berita' },
  { id: 'kontak', label: 'Kontak' },
];

export function PublicNavbar({
  currentPage,
  onNavigate,
  brandName,
  registrationOpen = true,
}: PublicNavbarProps) {
  const ctaLabel = registrationOpen ? 'Daftar / Pendataan' : 'Info Pendaftaran';
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const prefersReduced = useReducedMotion();

  // Drawer behaves like a disclosure: Escape closes it and returns focus to
  // the toggle so keyboard users are never stranded inside the panel.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setMobileOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleSelect = (page: PublicPage) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Real anchors: crawlable, openable in a new tab, middle-clickable. Only a
  // plain left click is intercepted for the in-app transition.
  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    page: PublicPage
  ) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    handleSelect(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-canvas/90 backdrop-blur-lg border-b border-border-hair/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[72px] md:h-[88px] flex items-center justify-between gap-4 sm:gap-6 md:gap-8">
        {/* Zone 1: Brand lockup — crest + stacked wordmark */}
        <a
          href={pathFor('beranda')}
          onClick={(event) => handleLinkClick(event, 'beranda')}
          aria-current={currentPage === 'beranda' ? 'page' : undefined}
          className="inline-flex items-center gap-2.5 min-h-11 min-w-0 max-w-[calc(100%-3.75rem)] sm:max-w-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
        >
          <img
            src="/logo-lpq-al-amin.webp"
            alt=""
            aria-hidden="true"
            width={56}
            height={56}
            loading="eager"
            decoding="async"
            className="h-10 w-10 md:h-14 md:w-14 object-contain shrink-0"
          />
          <span className="min-w-0 flex flex-col justify-center leading-[1.15]">
            <span className="font-display text-[17px] sm:text-[18px] md:text-[22px] font-semibold text-forest-deep truncate">
              {brandName}
            </span>
            <span className="text-[11px] md:text-xs text-ink-muted leading-[1.25] truncate">
              Yayasan Bustanul Ulum Al Mubarak
            </span>
          </span>
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-ink-muted"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <a
                key={item.id}
                href={pathFor(item.id)}
                onClick={(event) => handleLinkClick(event, item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex items-center min-h-11 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-forest-deep font-semibold'
                    : 'hover:text-forest-deep'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId={prefersReduced ? undefined : 'nav-underline'}
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-gold"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={pathFor('pendaftaran')}
            onClick={(event) => handleLinkClick(event, 'pendaftaran')}
            aria-current={currentPage === 'pendaftaran' ? 'page' : undefined}
            className="hidden sm:inline-flex items-center justify-center min-h-11 px-5 py-2.5 text-xs font-semibold text-white bg-forest rounded-full hover:bg-forest-deep shadow-sm transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ctaLabel}
          </a>

          <button
            ref={toggleRef}
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-white border border-border-hair/80 text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Smooth Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={prefersReduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden bg-white/95 backdrop-blur-md border-t border-border-hair/70 px-4 py-4 space-y-1.5 shadow-lg"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <a
                  key={item.id}
                  href={pathFor(item.id)}
                  onClick={(event) => handleLinkClick(event, item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`block w-full text-left px-4 py-3 rounded-2xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-subtle text-forest-deep font-semibold'
                      : 'text-ink hover:bg-canvas'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <div className="pt-3">
              <a
                href={pathFor('pendaftaran')}
                onClick={(event) => handleLinkClick(event, 'pendaftaran')}
                aria-current={currentPage === 'pendaftaran' ? 'page' : undefined}
                className="block w-full py-3.5 px-4 text-center bg-forest text-white text-sm font-semibold rounded-2xl hover:bg-forest-deep transition-colors cursor-pointer"
              >
                {ctaLabel}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
