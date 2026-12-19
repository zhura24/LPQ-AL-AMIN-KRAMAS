import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  FileSpreadsheet,
  HelpCircle,
  Home,
  Images,
  Lock,
  LogOut,
  MessageCircle,
  Newspaper,
  ShieldAlert,
} from 'lucide-react';
import type {
  AdminUser,
  AuditLog,
  NewsItem,
  PublicPage,
  SiteConfig,
  SiteMediaItem,
} from '../types/tpq';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  auth,
  clearWorkspaceAccessToken,
  getGoogleSignInErrorInfo,
  getWorkspaceAccessToken,
  signInAdminBasic,
  signInWithGoogleWorkspace,
  signOutAdmin,
} from '../lib/firebaseAuth';
import { DEFAULT_NEWS_ITEMS, DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import { RubElHizbEmblem } from './IslamicOrnaments';
import { AdminHelpTab } from './admin/AdminHelpTab';
import { AdminHomeOverview } from './admin/AdminHomeOverview';
import { MediaManagerTab } from './admin/MediaManagerTab';
import { NewsTab } from './admin/NewsTab';
import { SantriSheetTab } from './admin/SantriSheetTab';
import { SiteContentTab, type WebsiteSection } from './admin/SiteContentTab';

interface AdminPortalProps {
  config: SiteConfig;
  onNavigate: (page: PublicPage) => void;
}

export type AdminMenu =
  | 'home'
  | 'santri'
  | 'news'
  | 'media'
  | 'kontak'
  | 'jadwal'
  | 'profil'
  | 'help';
type WorkspaceMenu = Exclude<AdminMenu, 'help'>;

export function AdminPortal({ config, onNavigate }: AdminPortalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checkingAuthz, setCheckingAuthz] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeMenu, setActiveMenu] = useState<AdminMenu>('home');
  const [lastWorkspaceMenu, setLastWorkspaceMenu] =
    useState<WorkspaceMenu>('home');

  const navigateAdminMenu = (menu: AdminMenu) => {
    if (menu !== 'help') {
      setLastWorkspaceMenu(menu);
    }
    setActiveMenu(menu);
  };

  const toggleHelpPage = () => {
    if (activeMenu === 'help') {
      setActiveMenu(lastWorkspaceMenu);
    } else {
      setActiveMenu('help');
    }
  };

  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [mediaItems, setMediaItems] = useState<SiteMediaItem[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [workspaceAccessToken, setWorkspaceAccessToken] = useState<string | null>(
    () => getWorkspaceAccessToken()
  );
  const [connectingWorkspace, setConnectingWorkspace] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setIsAuthorized(false);
        setCheckingAuthz(false);
        setWorkspaceAccessToken(null);
        return;
      }

      setCheckingAuthz(true);
      setAuthError('');

      try {
        const email = (currentUser.email || '').toLowerCase();
        if (currentUser.emailVerified && email === BOOTSTRAPPED_ADMIN_EMAIL) {
          setIsAuthorized(true);
          setCheckingAuthz(false);
          return;
        }

        if (!currentUser.emailVerified) {
          setIsAuthorized(false);
          setCheckingAuthz(false);
          return;
        }

        const [byUid, byEmail] = await Promise.all([
          getDoc(doc(db, 'admins', currentUser.uid)),
          email ? getDoc(doc(db, 'admins', email)) : Promise.resolve(null),
        ]);

        setIsAuthorized(Boolean(byUid.exists() || byEmail?.exists()));
      } catch (err) {
        console.error('Admin verification failed:', err);
        setIsAuthorized(false);
      } finally {
        setCheckingAuthz(false);
      }
    });

    return () => unsub();
  }, []);

  // Auto-seed initial site_config and example news on first admin entry
  useEffect(() => {
    if (!authReady || !user || !isAuthorized) return;

    const bootstrapInitialContent = async () => {
      try {
        const configSnap = await getDoc(doc(db, 'site_config', 'public'));
        if (!configSnap.exists()) {
          const newsSnap = await getDocs(collection(db, 'news'));
          const batch = writeBatch(db);
          batch.set(doc(db, 'site_config', 'public'), {
            ...DEFAULT_SITE_CONFIG,
            updated_at: serverTimestamp(),
            updated_by: user.uid,
          });
          if (newsSnap.empty) {
            for (const item of DEFAULT_NEWS_ITEMS) {
              batch.set(doc(db, 'news', item.id), {
                judul: item.judul,
                ringkasan: item.ringkasan,
                isi: item.isi,
                kategori: item.kategori,
                tanggal_publikasi: item.tanggal_publikasi,
                dipublikasikan: item.dipublikasikan,
                penulis: item.penulis,
                created_at: serverTimestamp(),
                updated_at: serverTimestamp(),
              });
            }
          }
          await batch.commit();
        }
      } catch (err) {
        console.error('Bootstrap initial content failed:', err);
      }
    };

    bootstrapInitialContent();
  }, [authReady, user, isAuthorized]);

  useEffect(() => {
    if (!authReady || !user || !isAuthorized) {
      setNewsItems([]);
      setMediaItems([]);
      setLogs([]);
      setAdmins([]);
      return;
    }

    setDataLoading(true);

    const unsubNews = onSnapshot(
      query(collection(db, 'news'), orderBy('tanggal_publikasi', 'desc')),
      (snap) => {
        setNewsItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as NewsItem));
        setDataLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'news')
    );

    const unsubMedia = onSnapshot(
      query(collection(db, 'site_media'), limit(60)),
      (snap) => {
        setMediaItems(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SiteMediaItem)
        );
      },
      (err) => {
        console.warn('site_media admin listener unavailable:', err);
        setMediaItems([]);
      }
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'audit_logs'), orderBy('tanggal', 'desc')),
      (snap) => {
        setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditLog));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        setAdmins(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AdminUser));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
    );

    return () => {
      unsubNews();
      unsubMedia();
      unsubLogs();
      unsubAdmins();
    };
  }, [authReady, user, isAuthorized]);

  const handleGoogleSignIn = async (withFormsScope = true) => {
    if (signingIn) return;
    setAuthError('');
    setSigningIn(true);
    try {
      if (withFormsScope) {
        const res = await signInWithGoogleWorkspace();
        setWorkspaceAccessToken(res.accessToken);
      } else {
        await signInAdminBasic();
        setWorkspaceAccessToken(null);
      }
    } catch (err) {
      const info = getGoogleSignInErrorInfo(err);
      if (!info.isExpectedCancellation) {
        console.warn('Google Sign-In failed:', err);
      }
      setAuthError(info.message);
    } finally {
      setSigningIn(false);
    }
  };

  const handleConnectWorkspaceSession = async (): Promise<string | null> => {
    if (connectingWorkspace) return workspaceAccessToken;
    setConnectingWorkspace(true);
    try {
      const res = await signInWithGoogleWorkspace();
      setWorkspaceAccessToken(res.accessToken);
      return res.accessToken;
    } catch (err) {
      const info = getGoogleSignInErrorInfo(err);
      if (!info.isExpectedCancellation) {
        console.warn('Google Forms reconnect failed:', err);
      }
      setAuthError(info.message);
      return null;
    } finally {
      setConnectingWorkspace(false);
    }
  };

  const handleSignOut = async () => {
    setWorkspaceAccessToken(null);
    await signOutAdmin();
  };

  if (!authReady || checkingAuthz) {
    return (
      <main className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="card-soft rounded-3xl p-8 max-w-sm w-full text-center space-y-3">
          <div className="w-8 h-8 border-2 border-forest border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-ink-muted">Memeriksa akses pengurus...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-canvas bg-islamic-lattice-light flex items-center justify-center p-6">
        <div className="card-soft rounded-3xl p-8 sm:p-10 max-w-md w-full space-y-6">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('beranda')}
              className="inline-flex items-center gap-1.5 py-2 text-xs font-medium text-ink-muted hover:text-forest cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Website Publik
            </button>
            <div className="pt-2 flex items-center gap-2 text-gold-deep">
              <Lock className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Khusus Pengurus LPQ
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-forest-deep">
              Portal Pengurus {config.nama_tpq}
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Masuk dengan akun Google pengurus untuk mengelola data santri,
              formulir pendaftaran, kabar kegiatan, jadwal mengaji, dan profil
              lembaga.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => handleGoogleSignIn(true)}
              className="w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 bg-white border border-[#747775] text-[#1F1F1F] text-sm font-medium rounded-full hover:bg-[#F8FAFD] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-xs"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-5 h-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>
                {signingIn
                  ? 'Menunggu jendela login Google...'
                  : 'Masuk dengan Google'}
              </span>
            </button>

            <button
              type="button"
              disabled={signingIn}
              onClick={() => handleGoogleSignIn(false)}
              className="w-full text-center text-xs text-ink-muted hover:text-forest py-1 cursor-pointer"
            >
              Atau masuk portal tanpa izin Google Form &amp; Sheets
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="card-soft rounded-3xl p-8 max-w-md w-full space-y-5 text-center">
          <ShieldAlert className="w-10 h-10 text-gold mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-forest-deep">
            Akun Belum Terdaftar Sebagai Pengurus
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Anda masuk sebagai{' '}
            <span className="font-semibold text-ink">{user.email}</span>,
            namun email ini belum mendapat izin portal pengurus. Minta
            penanggung jawab lembaga menambahkan email Anda di menu{' '}
            <strong>Profil &amp; Admin</strong>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="px-5 py-2.5 text-xs font-semibold bg-white border border-border-hair text-ink rounded-full hover:bg-canvas cursor-pointer"
            >
              Ganti Akun Google
            </button>
            <button
              type="button"
              onClick={() => onNavigate('beranda')}
              className="px-5 py-2.5 text-xs font-semibold bg-forest text-white rounded-full hover:bg-forest-deep cursor-pointer"
            >
              Ke Website Publik
            </button>
          </div>
        </div>
      </main>
    );
  }

  const publishedNewsCount = newsItems.filter((n) => n.dipublikasikan).length;

  const navItems: {
    id: WorkspaceMenu;
    label: string;
    icon: typeof Home;
  }[] = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'santri', label: 'Data Santri & Form', icon: FileSpreadsheet },
    { id: 'news', label: 'Kabar & Info', icon: Newspaper },
    { id: 'media', label: 'Foto & Galeri', icon: Images },
    { id: 'kontak', label: 'Kontak & Pendaftaran', icon: MessageCircle },
    { id: 'jadwal', label: 'Jadwal & Kegiatan', icon: CalendarClock },
    { id: 'profil', label: 'Profil & Admin', icon: BookOpen },
  ];

  const activeTabLabel =
    activeMenu === 'help'
      ? 'Bantuan & Tutorial'
      : navItems.find((item) => item.id === activeMenu)?.label || 'Beranda';

  const isWebsiteSection = (menu: AdminMenu): menu is WebsiteSection =>
    menu === 'kontak' || menu === 'jadwal' || menu === 'profil';

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row overflow-x-clip">
      {/* Direct Single-Level Sidebar */}
      <aside className="lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-border-hair/80 flex flex-col justify-between shrink-0">
        <div className="p-4 sm:p-5 space-y-4 lg:space-y-6">
          <div className="flex items-center justify-between gap-2 pb-3 lg:pb-4 border-b border-border-hair/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <RubElHizbEmblem className="w-5 h-5 text-gold shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-forest-deep leading-tight truncate">
                  {config.nama_tpq}
                </p>
                <p className="text-xs text-ink-muted">Portal Pengurus</p>
              </div>
            </div>
          </div>

          <nav
            aria-label="Menu Portal Pengurus"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateAdminMenu(item.id)}
                  className={`flex items-center gap-3 px-4 py-2.5 lg:py-3 rounded-2xl text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-forest text-white shadow-xs'
                      : 'text-ink-muted hover:bg-subtle hover:text-ink'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-5 border-t border-border-hair/70 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink truncate">
              {user.displayName || 'Pengurus LPQ'}
            </p>
            <p className="text-xs text-ink-muted truncate">{user.email}</p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigate('beranda')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-canvas border border-border-hair/80 text-ink rounded-2xl hover:bg-subtle cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              Lihat Website Publik
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-2xl cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white/90 backdrop-blur-md border-b border-border-hair/80 px-4 sm:px-8 min-h-16 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-ink-muted min-w-0">
            <span className="hidden sm:inline shrink-0">Portal Pengurus</span>
            <span aria-hidden="true" className="hidden sm:inline mx-0.5 shrink-0">
              /
            </span>
            <span className="font-semibold text-forest-deep truncate">
              {activeTabLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => onNavigate('beranda')}
                className="px-3 py-1.5 text-xs font-medium border border-border-hair rounded-full cursor-pointer whitespace-nowrap"
              >
                Lihat Web
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-full cursor-pointer whitespace-nowrap"
              >
                Keluar
              </button>
            </div>

            <button
              type="button"
              onClick={toggleHelpPage}
              aria-label="Bantuan dan Tutorial Pengurus"
              aria-pressed={activeMenu === 'help'}
              title="Bantuan & Tutorial Pengurus"
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                activeMenu === 'help'
                  ? 'bg-forest text-white border-forest shadow-xs'
                  : 'bg-canvas border-border-hair text-forest-deep hover:bg-subtle'
              }`}
            >
              <HelpCircle className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6 min-w-0">
          {activeMenu === 'home' && (
            <AdminHomeOverview
              adminName={user.displayName || user.email || 'Pengurus'}
              config={config}
              publishedNewsCount={publishedNewsCount}
              adminsCount={admins.length + 1}
              onGoToSantri={() => navigateAdminMenu('santri')}
              onGoToNews={() => navigateAdminMenu('news')}
              onGoToMedia={() => navigateAdminMenu('media')}
              onGoToSection={(sec) => navigateAdminMenu(sec)}
            />
          )}

          {activeMenu === 'santri' && (
            <SantriSheetTab
              config={config}
              accessToken={workspaceAccessToken}
              connectingWorkspace={connectingWorkspace}
              onConnectWorkspace={handleConnectWorkspaceSession}
              onClearWorkspaceToken={() => {
                clearWorkspaceAccessToken();
                setWorkspaceAccessToken(null);
              }}
              onGoToHelp={() => navigateAdminMenu('help')}
              adminUser={{
                uid: user.uid,
                email: user.email || '',
                name: user.displayName || user.email || 'Pengurus',
              }}
            />
          )}

          {activeMenu === 'news' && (
            <NewsTab
              newsItems={newsItems}
              adminUser={{
                uid: user.uid,
                name: user.displayName || user.email || 'Pengurus',
              }}
              loading={dataLoading}
            />
          )}

          {activeMenu === 'media' && (
            <MediaManagerTab
              mediaItems={mediaItems}
              adminUser={{
                uid: user.uid,
                name: user.displayName || user.email || 'Pengurus',
              }}
              loading={dataLoading}
            />
          )}

          {isWebsiteSection(activeMenu) && (
            <SiteContentTab
              config={config}
              admins={admins}
              logs={logs}
              logsLoading={dataLoading}
              section={activeMenu}
              adminUser={{
                uid: user.uid,
                email: user.email || '',
                name: user.displayName || user.email || 'Pengurus',
              }}
            />
          )}

          {activeMenu === 'help' && (
            <AdminHelpTab
              onBack={() => setActiveMenu(lastWorkspaceMenu)}
              onGoToSantri={() => navigateAdminMenu('santri')}
              onGoToNews={() => navigateAdminMenu('news')}
              onGoToSection={(sec) => navigateAdminMenu(sec)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
