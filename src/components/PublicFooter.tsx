import { Lock, MessageCircle } from 'lucide-react';
import type { PublicPage, SiteConfig, UnitCode } from '../types/tpq';
import { formatWhatsAppUrl } from '../lib/validation';
import { pathFor } from '../lib/routes';
import { KhatamDivider, SoftWaveDivider } from './IslamicOrnaments';

interface PublicFooterProps {
  config: SiteConfig;
  currentPage: PublicPage;
  onNavigate: (page: PublicPage) => void;
}

const PAGE_LINKS: { id: Exclude<PublicPage, 'admin' | 'pendaftaran'>; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'tentang', label: 'Profil Lembaga' },
  { id: 'program', label: 'Program & Jadwal' },
  { id: 'berita', label: 'Berita' },
  { id: 'kontak', label: 'Kontak' },
];

const LINK_CLASS =
  'inline-block py-1.5 text-[13px] leading-snug hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light rounded';
const COLUMN_HEADING_CLASS = 'text-[13px] font-semibold text-gold-light';

/** 085641676614 -> +62 856 4167 6614 */
function formatPhoneDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return raw;
  const national = digits.startsWith('62')
    ? digits.slice(2)
    : digits.startsWith('0')
      ? digits.slice(1)
      : digits;
  if (!national) return raw;
  const rest = national.slice(3);
  const groups = [national.slice(0, 3), ...(rest.match(/.{1,4}/g) ?? [])];
  return `+62 ${groups.join(' ')}`;
}

export function PublicFooter({ config, currentPage, onNavigate }: PublicFooterProps) {
  const go = (page: PublicPage) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
    go(page);
  };

  const unitCodes: UnitCode[] =
    config.units && config.units.length > 0
      ? config.units.map((unit) => unit.id)
      : ['TKQ', 'TPQ', 'TQA'];

  const waMessage = `Assalamu’alaikum pengurus ${config.nama_tpq}, saya ingin menanyakan informasi pembelajaran dan pendaftaran/pendataan santri.`;
  const waUrl = formatWhatsAppUrl(config.no_whatsapp, waMessage);
  const isPendaftaran = currentPage === 'pendaftaran';

  return (
    <footer className="relative bg-forest-deep bg-islamic-lattice-dark text-canvas overflow-x-clip">
      <SoftWaveDivider fillColor="#0F3D2E" bgClassName="bg-canvas" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-8 space-y-9">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Left block: display heading, address, phone, NSPQ */}
          <div className="md:col-span-6 space-y-4">
            <h2 className="font-display text-2xl md:text-[28px] lg:text-[32px] font-semibold leading-[1.15] text-white">
              <span className="block">{config.nama_tpq}</span>
              <span className="block">Kramas, Tembalang</span>
            </h2>
            <p className="text-sm text-white/85 leading-relaxed max-w-sm">
              {config.alamat}
            </p>
            <p>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Chat WhatsApp ${formatPhoneDisplay(config.no_whatsapp)}`}
                className="inline-flex min-h-11 items-center text-sm text-white/90 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light rounded"
              >
                {formatPhoneDisplay(config.no_whatsapp)}
              </a>
            </p>
            <p className="text-xs text-gold-light/95 leading-relaxed max-w-md">
              Unit Pendidikan: TKQ Al Amin (401233740031) · TPQ Al Amin
              (411233740510) · TQA Al Amin (421233740048)
            </p>
          </div>

          {/* Right block: two link columns (stacked on phones) + legal line pinned to the block bottom */}
          <div className="md:col-span-6 flex flex-col">
            <nav aria-label="Tautan footer">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8 sm:gap-8">
              <div className="space-y-3 min-w-0">
                <h2 className={COLUMN_HEADING_CLASS}>Halaman</h2>
                <ul className="space-y-1.5">
                  {PAGE_LINKS.map((item) => {
                    const isActive = currentPage === item.id;
                    return (
                      <li key={item.id}>
                        <a
                          href={pathFor(item.id)}
                          onClick={(event) => handleLinkClick(event, item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`${LINK_CLASS} ${
                            isActive
                              ? 'font-semibold text-white'
                              : 'text-white/85 hover:text-white'
                          }`}
                        >
                          {item.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-3 min-w-0">
                <h2 className={COLUMN_HEADING_CLASS}>Pendaftaran</h2>
                <ul className="space-y-1.5">
                  {unitCodes.map((code, idx) => (
                    <li key={code}>
                      <a
                        href={pathFor('pendaftaran')}
                        onClick={(event) => handleLinkClick(event, 'pendaftaran')}
                        aria-current={
                          isPendaftaran && idx === 0 ? 'page' : undefined
                        }
                        className={`${LINK_CLASS} ${
                          isPendaftaran
                            ? 'font-semibold text-white'
                            : 'text-white/85 hover:text-white'
                        }`}
                      >
                        Formulir {code}
                      </a>
                    </li>
                  ))}
                  <li>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${LINK_CLASS} text-white/85 hover:text-white`}
                    >
                      WhatsApp pengurus
                    </a>
                  </li>
                  </ul>
                </div>
              </div>
            </nav>
            {(config.akte_notaris || config.sk_kemenkumham) && (
              <div className="mt-auto pt-6">
                <p className="text-[11px] text-white/70 leading-relaxed max-w-md">
                  {config.akte_notaris ? `Akta Notaris ${config.akte_notaris}` : ''}
                  {config.akte_notaris && config.sk_kemenkumham ? ' · ' : ''}
                  {config.sk_kemenkumham
                    ? `SK Menkumham RI ${config.sk_kemenkumham}`
                    : ''}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Logo row: three peer marks, all 48px — LPQ crest, paguyuban plate, yayasan crest */}
        <div className="flex flex-wrap items-center gap-x-10 gap-y-5 border-t border-white/10 pt-7">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-lpq-al-amin.webp"
              alt=""
              aria-hidden="true"
              width={48}
              height={48}
              loading="lazy"
              decoding="async"
              className="h-12 w-12 object-contain shrink-0"
            />
            <span className="text-sm font-semibold text-white leading-snug min-w-0">
              {config.nama_tpq}
            </span>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-paguyuban.webp"
              alt=""
              aria-hidden="true"
              width={48}
              height={48}
              loading="lazy"
              decoding="async"
              className="h-12 w-12 object-contain rounded-lg shrink-0"
            />
            <span className="text-sm font-semibold text-white leading-snug min-w-0">
              Paguyuban Wali Santri
            </span>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-yayasan.webp"
              alt=""
              aria-hidden="true"
              width={48}
              height={48}
              loading="lazy"
              decoding="async"
              className="h-12 w-12 object-contain shrink-0"
            />
            <span className="text-sm font-semibold text-white leading-snug min-w-0">
              Yayasan Bustanul Ulum Al Mubarak
            </span>
          </div>
        </div>

        <KhatamDivider dark />

        {/* Bottom bar: copyright + WhatsApp + existing admin entry */}
        <div className="flex flex-col gap-4 text-xs text-white/75 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {config.nama_tpq}</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-gold text-forest-deep rounded-full hover:bg-gold-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Chat WhatsApp
            </a>
            <button
              type="button"
              onClick={() => go('admin')}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 text-xs font-medium text-white/90 hover:bg-white/20 hover:text-gold-light transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light"
            >
              <Lock className="w-3.5 h-3.5" />
              Portal Pengurus
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
