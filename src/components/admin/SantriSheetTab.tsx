import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  ExternalLink,
  Eye,
  FileImage,
  FileSpreadsheet,
  Link2,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { LpqUnit, SiteConfig, UnitCode } from '../../types/tpq';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  createUnitRegistrationForm,
  DEFAULT_UNIT_META,
  extractGoogleFormId,
  isFormsAuthError,
  validateGoogleFormPublicUrl,
} from '../../lib/googleForms';
import {
  fetchFormLinkedSheetId,
  fetchSheetSantriRows,
  fetchSpreadsheetMetadata,
  appendRoleColumnHeader,
  extractSpreadsheetId,
  isSheetsAuthError,
  SANTRI_ROLE_OPTIONS,
  updateSheetRoleCells,
  type SheetSantriRow,
  type SpreadsheetTabInfo,
  type UnitSheetLinkConfig,
  type UnitSheetsMap,
} from '../../lib/googleSheets';
import {
  buildSiteConfigPayload,
  normalizeUnits,
} from '../../lib/siteConfigPayload';
import { formatWhatsAppUrl } from '../../lib/validation';
import { useModalA11y } from '../../lib/useModalA11y';

interface SantriSheetTabProps {
  config: SiteConfig;
  accessToken: string | null;
  connectingWorkspace?: boolean;
  onConnectWorkspace: () => Promise<string | null>;
  onClearWorkspaceToken: () => void;
  onGoToHelp?: () => void;
  adminUser: { uid: string; email: string; name: string };
}

const ROLE_BADGE_STYLES: Record<string, string> = {
  'Daftar Santri Baru': 'bg-gold-soft text-gold-deep border-gold/30',
  'Pendataan Santri Lama': 'bg-sky-50 text-sky-800 border-sky-200',
  'Santri Aktif': 'bg-subtle text-forest border-forest/20',
  'Alumni / Lulus': 'bg-stone-100 text-stone-700 border-stone-300',
  'Tidak Aktif': 'bg-red-50 text-red-700 border-red-200',
};

export function SantriSheetTab({
  config,
  accessToken,
  connectingWorkspace = false,
  onConnectWorkspace,
  onClearWorkspaceToken,
  onGoToHelp,
  adminUser,
}: SantriSheetTabProps) {
  const units = useMemo(() => normalizeUnits(config.units), [config.units]);
  const anyUnitHasForm = useMemo(
    () => units.some((u) => u.gform_url.trim().length > 0),
    [units]
  );

  const [selectedUnitId, setSelectedUnitId] = useState<UnitCode>('TPQ');
  const [unitSheets, setUnitSheets] = useState<UnitSheetsMap>({});
  const [loadingSettings, setLoadingSettings] = useState(true);

  const [manualSheetInput, setManualSheetInput] = useState('');
  const [manualFormInput, setManualFormInput] = useState('');
  const [showManualFormInput, setShowManualFormInput] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [availableTabs, setAvailableTabs] = useState<SpreadsheetTabInfo[]>([]);

  const [headers, setHeaders] = useState<string[]>([]);
  const [roleColumnIndex, setRoleColumnIndex] = useState<number>(-1);
  const [rows, setRows] = useState<SheetSantriRow[]>([]);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [detectingSheet, setDetectingSheet] = useState(false);
  const [savingFormUrl, setSavingFormUrl] = useState(false);

  const [confirmFormTarget, setConfirmFormTarget] = useState<
    UnitCode | 'ALL' | null
  >(null);
  const [creatingForm, setCreatingForm] = useState(false);
  const [creatingStatusText, setCreatingStatusText] = useState('');
  const [pendingFormToken, setPendingFormToken] = useState<string | null>(null);
  const [copiedUnitId, setCopiedUnitId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('Semua');

  const [pendingRoles, setPendingRoles] = useState<Record<number, string>>({});
  const [showConfirmSaveRoles, setShowConfirmSaveRoles] = useState(false);
  const [showConfirmAddRoleCol, setShowConfirmAddRoleCol] = useState(false);
  const [savingRoles, setSavingRoles] = useState(false);

  const [detailRow, setDetailRow] = useState<SheetSantriRow | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const activeUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) || units[0],
    [units, selectedUnitId]
  );
  const activeSheetLink = unitSheets[selectedUnitId];
  const hasActiveForm = Boolean(activeUnit?.gform_url.trim());
  const hasActiveSheet = Boolean(activeSheetLink?.spreadsheetId);

  const detailModalRef = useModalA11y<HTMLDivElement>(Boolean(detailRow), () =>
    setDetailRow(null)
  );
  const confirmFormModalRef = useModalA11y<HTMLDivElement>(
    Boolean(confirmFormTarget) && !creatingForm,
    () => {
      setConfirmFormTarget(null);
      setPendingFormToken(null);
    }
  );
  const saveRolesModalRef = useModalA11y<HTMLDivElement>(
    showConfirmSaveRoles && !savingRoles,
    () => setShowConfirmSaveRoles(false)
  );
  const addRoleColModalRef = useModalA11y<HTMLDivElement>(
    showConfirmAddRoleCol && !savingRoles,
    () => setShowConfirmAddRoleCol(false)
  );

  // Keep manual form input synced when switching units or after config updates
  useEffect(() => {
    setManualFormInput(activeUnit?.gform_url || '');
    setShowAdvancedSettings(false);
    setShowManualFormInput(false);
  }, [selectedUnitId, activeUnit?.gform_url]);

  // Load saved spreadsheet connections from admin_settings/sheets
  useEffect(() => {
    let mounted = true;
    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'admin_settings', 'sheets'));
        if (!mounted) return;
        if (snap.exists()) {
          const data = snap.data() as {
            sync_hashes_json?: string;
          };
          const parsed: UnitSheetsMap = {};
          if (data.sync_hashes_json) {
            try {
              const raw = JSON.parse(data.sync_hashes_json) as Record<
                string,
                unknown
              >;
              for (const code of ['TKQ', 'TPQ', 'TQA'] as UnitCode[]) {
                const entry = raw[code] as Partial<UnitSheetLinkConfig> | undefined;
                if (entry?.spreadsheetId) {
                  parsed[code] = {
                    spreadsheetId: entry.spreadsheetId,
                    spreadsheetTitle:
                      entry.spreadsheetTitle || `Google Sheet ${code}`,
                    spreadsheetUrl:
                      entry.spreadsheetUrl ||
                      `https://docs.google.com/spreadsheets/d/${entry.spreadsheetId}/edit`,
                    sheetTitle: entry.sheetTitle || 'Form Responses 1',
                    lastSyncedAt: entry.lastSyncedAt || '',
                  };
                }
              }
            } catch {
              // Ignore malformed JSON
            }
          }
          setUnitSheets(parsed);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'admin_settings/sheets');
      } finally {
        if (mounted) setLoadingSettings(false);
      }
    };
    loadSettings();
    return () => {
      mounted = false;
    };
  }, []);

  const persistUnitSheetsMap = useCallback(
    async (nextMap: UnitSheetsMap, activeCode: UnitCode) => {
      const activeEntry =
        nextMap[activeCode] ||
        nextMap.TPQ ||
        nextMap.TKQ ||
        nextMap.TQA;
      const nowIso = new Date().toISOString().slice(0, 30);

      await setDoc(doc(db, 'admin_settings', 'sheets'), {
        spreadsheet_id: (activeEntry?.spreadsheetId || '').slice(0, 128),
        spreadsheet_title: (
          activeEntry?.spreadsheetTitle || 'Spreadsheet LPQ Al Amin'
        ).slice(0, 160),
        spreadsheet_url: (activeEntry?.spreadsheetUrl || '').slice(0, 300),
        registrations_sheet: (
          activeEntry?.sheetTitle || 'Form Responses 1'
        ).slice(0, 80),
        students_sheet: (activeEntry?.sheetTitle || 'Form Responses 1').slice(
          0,
          80
        ),
        last_synced_at: nowIso,
        sync_hashes_json: JSON.stringify(nextMap).slice(0, 99000),
        updated_at: serverTimestamp(),
        updated_by: adminUser.uid.slice(0, 128),
      });
    },
    [adminUser.uid]
  );

  const loadSheetData = useCallback(
    async (
      token: string,
      link: UnitSheetLinkConfig,
      unitCode: UnitCode,
      persistTimestamp = false
    ) => {
      setLoadingSheet(true);
      setFeedback(null);
      try {
        const meta = await fetchSpreadsheetMetadata(token, link.spreadsheetId);
        setAvailableTabs(meta.sheets);

        const targetTab =
          meta.sheets.find((s) => s.title === link.sheetTitle)?.title ||
          meta.sheets[0]?.title ||
          link.sheetTitle;

        const parsed = await fetchSheetSantriRows(
          token,
          meta.spreadsheetId,
          targetTab
        );

        setHeaders(parsed.headers);
        setRoleColumnIndex(parsed.roleColumnIndex);
        setRows(parsed.rows);
        setPendingRoles({});

        const updatedEntry: UnitSheetLinkConfig = {
          spreadsheetId: meta.spreadsheetId,
          spreadsheetTitle: meta.title,
          spreadsheetUrl: meta.spreadsheetUrl,
          sheetTitle: targetTab,
          lastSyncedAt: new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };

        setUnitSheets((prev) => {
          const next = { ...prev, [unitCode]: updatedEntry };
          if (
            persistTimestamp ||
            prev[unitCode]?.sheetTitle !== targetTab ||
            prev[unitCode]?.spreadsheetTitle !== meta.title
          ) {
            persistUnitSheetsMap(next, unitCode).catch((err) =>
              console.warn('Could not persist updated tab metadata:', err)
            );
          }
          return next;
        });
      } catch (err) {
        if (isSheetsAuthError(err)) {
          onClearWorkspaceToken();
          setFeedback({
            type: 'error',
            text: 'Izin baca Google Sheet belum aktif atau sudah habis. Klik tombol Hubungkan Akun Google.',
          });
        } else {
          setFeedback({
            type: 'error',
            text:
              err instanceof Error
                ? `Gagal membaca Google Sheet: ${err.message}`
                : 'Gagal membaca data dari Google Sheet.',
          });
        }
      } finally {
        setLoadingSheet(false);
      }
    },
    [onClearWorkspaceToken, persistUnitSheetsMap]
  );

  // When switching unit or connecting Workspace token, auto-load if linked
  useEffect(() => {
    setRows([]);
    setHeaders([]);
    setAvailableTabs([]);
    setPendingRoles({});
    setSearchTerm('');
    setRoleFilter('Semua');
    setManualSheetInput(activeSheetLink?.spreadsheetUrl || '');

    if (!loadingSettings && accessToken && activeSheetLink?.spreadsheetId) {
      loadSheetData(accessToken, activeSheetLink, selectedUnitId, false);
    }
  }, [
    selectedUnitId,
    loadingSettings,
    accessToken,
    activeSheetLink?.spreadsheetId,
  ]);

  const ensureWorkspaceToken = async (): Promise<string | null> => {
    if (accessToken) return accessToken;
    const token = await onConnectWorkspace();
    if (!token) {
      setFeedback({
        type: 'error',
        text: 'Hubungkan akun Google dan centang izin Google Forms serta Google Sheets agar data bisa diakses.',
      });
    }
    return token;
  };

  // Save manual Google Form URL for the active unit
  const handleSaveUnitFormUrl = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const check = validateGoogleFormPublicUrl(manualFormInput);
    if (!check.valid) {
      setFeedback({
        type: 'error',
        text: check.error || 'Link Google Form tidak valid.',
      });
      return;
    }

    setSavingFormUrl(true);
    try {
      const normalizedUrl = check.normalized;
      const derivedId = normalizedUrl
        ? extractGoogleFormId(normalizedUrl) ||
          (normalizedUrl === activeUnit.gform_url.trim()
            ? activeUnit.gform_id || ''
            : '')
        : '';
      const derivedEdit = normalizedUrl
        ? derivedId
          ? `https://docs.google.com/forms/d/${encodeURIComponent(derivedId)}/edit`
          : normalizedUrl === activeUnit.gform_url.trim()
            ? activeUnit.gform_edit_url || ''
            : ''
        : '';

      const unitOverrides: Partial<Record<UnitCode, Partial<LpqUnit>>> = {
        [selectedUnitId]: {
          gform_url: normalizedUrl,
          gform_id: derivedId,
          gform_edit_url: derivedEdit,
        },
      };

      const payload = buildSiteConfigPayload(config, adminUser.uid, {
        unitOverrides,
        existingUnits: units,
        extractFormId: extractGoogleFormId,
      });

      const batch = writeBatch(db);
      batch.set(doc(db, 'site_config', 'public'), payload);
      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: selectedUnitId,
        jenis_perubahan: `Atur Link Formulir (${selectedUnitId})`,
        ringkasan: normalizedUrl
          ? `Memperbarui link Google Form unit ${activeUnit.nama}`
          : `Mengosongkan link Google Form unit ${activeUnit.nama}`,
        nama_petugas: adminUser.name,
        uid_petugas: adminUser.uid,
      });
      await batch.commit();

      setShowManualFormInput(false);
      setFeedback({
        type: 'success',
        text: normalizedUrl
          ? `Link Google Form ${activeUnit.nama} tersimpan dan langsung tayang di halaman Pendaftaran.`
          : `Link Google Form ${activeUnit.nama} dikosongkan.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: 'Gagal menyimpan link Google Form. Pastikan akun Anda masih terhubung.',
      });
      handleFirestoreError(err, OperationType.WRITE, 'site_config/public');
    } finally {
      setSavingFormUrl(false);
    }
  };

  const handleRequestCreateForm = async (target: UnitCode | 'ALL') => {
    setFeedback(null);
    const token = await ensureWorkspaceToken();
    if (!token) return;
    setPendingFormToken(token);
    setConfirmFormTarget(target);
  };

  const handleConfirmCreateForm = async () => {
    const token = pendingFormToken || accessToken;
    if (!token || !confirmFormTarget) {
      setConfirmFormTarget(null);
      return;
    }

    const targets: UnitCode[] =
      confirmFormTarget === 'ALL'
        ? (['TKQ', 'TPQ', 'TQA'] as UnitCode[])
        : [confirmFormTarget];

    setCreatingForm(true);
    setFeedback(null);

    try {
      const unitOverrides: Partial<Record<UnitCode, Partial<LpqUnit>>> = {};
      const createdTitles: string[] = [];

      for (const unitCode of targets) {
        setCreatingStatusText(`Membuat Google Form unit ${unitCode}...`);
        const created = await createUnitRegistrationForm(token, config, unitCode);
        unitOverrides[unitCode] = {
          gform_url: created.responderUri,
          gform_id: created.formId,
          gform_edit_url: created.editUri,
        };
        createdTitles.push(`${unitCode}: ${created.title}`);
      }

      setCreatingStatusText('Menyimpan link formulir ke website...');
      const payload = buildSiteConfigPayload(config, adminUser.uid, {
        unitOverrides,
        existingUnits: units,
        extractFormId: extractGoogleFormId,
      });

      const batch = writeBatch(db);
      batch.set(doc(db, 'site_config', 'public'), payload);
      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: targets.join(','),
        jenis_perubahan: 'Pembuatan Google Form LPQ',
        ringkasan: `Membuat ${targets.length} Google Form (${createdTitles.join(' | ').slice(0, 380)})`,
        nama_petugas: adminUser.name,
        uid_petugas: adminUser.uid,
      });
      await batch.commit();

      setConfirmFormTarget(null);
      setPendingFormToken(null);
      setShowAdvancedSettings(false);
      setFeedback({
        type: 'success',
        text:
          targets.length === 3
            ? 'Semua 3 Google Form (TKQ, TPQ, dan TQA) berhasil dibuat dan terpasang di website. Lanjutkan Langkah 2 di bawah untuk menyambungkan Google Sheet-nya.'
            : `Google Form ${targets[0]} berhasil dibuat dan langsung terpasang di website.`,
      });
    } catch (err) {
      if (isFormsAuthError(err)) {
        onClearWorkspaceToken();
      }
      setConfirmFormTarget(null);
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal membuat Google Form: ${err.message}`
            : 'Gagal membuat Google Form. Coba hubungkan ulang akun Google Anda.',
      });
    } finally {
      setCreatingForm(false);
      setCreatingStatusText('');
    }
  };

  const handleCopyUnitUrl = async (unitId: string, urlToCopy: string) => {
    if (!urlToCopy) return;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedUnitId(unitId);
      setTimeout(() => setCopiedUnitId(null), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleAutoDetectFromForm = async () => {
    setFeedback(null);
    if (!activeUnit?.gform_id) {
      setFeedback({
        type: 'info',
        text: `Form ${activeUnit.nama} dipasang lewat link manual. Tempel link Google Sheet-nya langsung di kolom di bawah.`,
      });
      return;
    }

    const token = await ensureWorkspaceToken();
    if (!token) return;

    setDetectingSheet(true);
    try {
      const linkedId = await fetchFormLinkedSheetId(token, activeUnit.gform_id);
      if (!linkedId) {
        setFeedback({
          type: 'info',
          text: `Formulir ${activeUnit.nama} belum ditautkan ke Google Sheet. Klik "Buka Editor Form" -> tab Jawaban -> "Link ke Spreadsheet", lalu klik "Deteksi Otomatis" lagi.`,
        });
        return;
      }

      const meta = await fetchSpreadsheetMetadata(token, linkedId);
      const firstTab = meta.sheets[0]?.title || 'Form Responses 1';
      const entry: UnitSheetLinkConfig = {
        spreadsheetId: meta.spreadsheetId,
        spreadsheetTitle: meta.title,
        spreadsheetUrl: meta.spreadsheetUrl,
        sheetTitle: firstTab,
        lastSyncedAt: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      const nextMap = { ...unitSheets, [selectedUnitId]: entry };
      setUnitSheets(nextMap);
      setManualSheetInput(meta.spreadsheetUrl);
      await persistUnitSheetsMap(nextMap, selectedUnitId);
      await loadSheetData(token, entry, selectedUnitId, false);

      setFeedback({
        type: 'success',
        text: `Google Sheet "${meta.title}" berhasil tersambung untuk unit ${activeUnit.nama}.`,
      });
    } catch (err) {
      if (isSheetsAuthError(err)) {
        onClearWorkspaceToken();
      }
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal mendeteksi Google Sheet dari Formulir: ${err.message}`
            : 'Gagal mendeteksi Google Sheet dari Formulir.',
      });
    } finally {
      setDetectingSheet(false);
    }
  };

  const handleConnectManualSheet = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const extractedId = extractSpreadsheetId(manualSheetInput);
    if (!extractedId) {
      setFeedback({
        type: 'error',
        text: 'Masukkan link Google Sheet yang valid (contoh: https://docs.google.com/spreadsheets/d/...).',
      });
      return;
    }

    const token = await ensureWorkspaceToken();
    if (!token) return;

    setDetectingSheet(true);
    try {
      const meta = await fetchSpreadsheetMetadata(token, extractedId);
      const firstTab = meta.sheets[0]?.title || 'Form Responses 1';
      const entry: UnitSheetLinkConfig = {
        spreadsheetId: meta.spreadsheetId,
        spreadsheetTitle: meta.title,
        spreadsheetUrl: meta.spreadsheetUrl,
        sheetTitle: firstTab,
        lastSyncedAt: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      const nextMap = { ...unitSheets, [selectedUnitId]: entry };
      setUnitSheets(nextMap);
      setManualSheetInput(meta.spreadsheetUrl);
      await persistUnitSheetsMap(nextMap, selectedUnitId);
      await loadSheetData(token, entry, selectedUnitId, false);

      setFeedback({
        type: 'success',
        text: `Google Sheet "${meta.title}" tersambung untuk unit ${activeUnit.nama}.`,
      });
    } catch (err) {
      if (isSheetsAuthError(err)) {
        onClearWorkspaceToken();
      }
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal membuka Google Sheet: ${err.message}`
            : 'Gagal membuka Google Sheet tersebut. Pastikan akun Google Anda memiliki izin buka/edit.',
      });
    } finally {
      setDetectingSheet(false);
    }
  };

  const handleSwitchSheetTab = async (newTabTitle: string) => {
    if (!activeSheetLink || !accessToken) return;
    const updatedEntry: UnitSheetLinkConfig = {
      ...activeSheetLink,
      sheetTitle: newTabTitle,
    };
    const nextMap = { ...unitSheets, [selectedUnitId]: updatedEntry };
    setUnitSheets(nextMap);
    await persistUnitSheetsMap(nextMap, selectedUnitId);
    await loadSheetData(accessToken, updatedEntry, selectedUnitId, false);
  };

  const handleStageRoleChange = (
    rowNumber: number,
    originalRole: string,
    nextRole: string
  ) => {
    setPendingRoles((prev) => {
      const copy = { ...prev };
      if (nextRole === originalRole) {
        delete copy[rowNumber];
      } else {
        copy[rowNumber] = nextRole;
      }
      return copy;
    });
  };

  const pendingUpdatesList = useMemo(() => {
    return Object.entries(pendingRoles)
      .map(([rowStr, newRole]) => {
        const rowNumber = Number(rowStr);
        const row = rows.find((r) => r.rowNumber === rowNumber);
        if (!row) return null;
        return {
          rowNumber,
          namaSantri: row.namaSantri,
          oldRole: row.role,
          newRole,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [pendingRoles, rows]);

  const handleConfirmSaveRoles = async () => {
    if (!activeSheetLink || roleColumnIndex < 0 || pendingUpdatesList.length === 0) {
      setShowConfirmSaveRoles(false);
      return;
    }

    const token = await ensureWorkspaceToken();
    if (!token) {
      setShowConfirmSaveRoles(false);
      return;
    }

    setSavingRoles(true);
    setFeedback(null);

    try {
      await updateSheetRoleCells(
        token,
        activeSheetLink.spreadsheetId,
        activeSheetLink.sheetTitle,
        pendingUpdatesList.map((u) => ({
          rowNumber: u.rowNumber,
          colIndex: roleColumnIndex,
          newRole: u.newRole,
        }))
      );

      const batch = writeBatch(db);
      batch.set(doc(collection(db, 'audit_logs')), {
        tanggal: serverTimestamp(),
        target_id: activeSheetLink.spreadsheetId.slice(0, 128),
        jenis_perubahan: `Ubah Status Santri (${selectedUnitId})`,
        ringkasan: `Memperbarui ${pendingUpdatesList.length} status santri di ${activeSheetLink.spreadsheetTitle}: ${pendingUpdatesList
          .slice(0, 3)
          .map((u) => `${u.namaSantri} -> ${u.newRole}`)
          .join(', ')}`.slice(0, 480),
        nama_petugas: adminUser.name,
        uid_petugas: adminUser.uid,
      });
      await batch.commit();

      setShowConfirmSaveRoles(false);
      await loadSheetData(token, activeSheetLink, selectedUnitId, true);
      setFeedback({
        type: 'success',
        text: `${pendingUpdatesList.length} perubahan status santri berhasil disimpan ke Google Sheet.`,
      });
    } catch (err) {
      if (isSheetsAuthError(err)) {
        onClearWorkspaceToken();
      }
      setShowConfirmSaveRoles(false);
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal menyimpan ke Google Sheet: ${err.message}`
            : 'Gagal menyimpan perubahan status santri ke Google Sheet.',
      });
    } finally {
      setSavingRoles(false);
    }
  };

  const handleConfirmAddRoleColumn = async () => {
    if (!activeSheetLink) {
      setShowConfirmAddRoleCol(false);
      return;
    }
    const token = await ensureWorkspaceToken();
    if (!token) {
      setShowConfirmAddRoleCol(false);
      return;
    }

    setSavingRoles(true);
    try {
      const nextIndex = headers.length;
      await appendRoleColumnHeader(
        token,
        activeSheetLink.spreadsheetId,
        activeSheetLink.sheetTitle,
        nextIndex
      );
      setShowConfirmAddRoleCol(false);
      await loadSheetData(token, activeSheetLink, selectedUnitId, true);
      setFeedback({
        type: 'success',
        text: 'Kolom status santri berhasil ditambahkan ke Google Sheet.',
      });
    } catch (err) {
      if (isSheetsAuthError(err)) {
        onClearWorkspaceToken();
      }
      setShowConfirmAddRoleCol(false);
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal menambahkan kolom status: ${err.message}`
            : 'Gagal menambahkan kolom status ke Google Sheet.',
      });
    } finally {
      setSavingRoles(false);
    }
  };

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Semua: rows.length,
      'Daftar Santri Baru': 0,
      'Pendataan Santri Lama': 0,
      'Santri Aktif': 0,
      'Alumni / Lulus': 0,
      'Tidak Aktif': 0,
    };
    for (const r of rows) {
      const effectiveRole = pendingRoles[r.rowNumber] ?? r.role;
      counts[effectiveRole] = (counts[effectiveRole] || 0) + 1;
    }
    return counts;
  }, [rows, pendingRoles]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((r) => {
      const effectiveRole = pendingRoles[r.rowNumber] ?? r.role;
      if (roleFilter !== 'Semua' && effectiveRole !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.namaSantri.toLowerCase().includes(q) ||
        r.namaOrangTua.toLowerCase().includes(q) ||
        r.noWa.toLowerCase().includes(q) ||
        r.alamat.toLowerCase().includes(q) ||
        effectiveRole.toLowerCase().includes(q)
      );
    });
  }, [rows, searchTerm, roleFilter, pendingRoles]);

  const copiedActive = copiedUnitId === activeUnit.id;

  return (
    <div className="space-y-6 min-w-0">
      {/* Page Intro + Google Account Connection */}
      <section className="card-soft rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-x-clip">
        <div className="space-y-1 max-w-2xl min-w-0">
          <h2 className="font-display text-2xl font-semibold text-forest-deep">
            Data Santri &amp; Formulir Unit
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Pilih unit <strong>TKQ</strong>, <strong>TPQ</strong>, atau{' '}
            <strong>TQA</strong> di bawah untuk melihat data santri, mengatur
            formulir pendaftaran, atau menyambungkan Google Sheet.{' '}
            {onGoToHelp && (
              <button
                type="button"
                onClick={onGoToHelp}
                className="font-semibold text-forest hover:underline cursor-pointer"
              >
                Lihat panduan (?)
              </button>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
          {!accessToken ? (
            <button
              type="button"
              disabled={connectingWorkspace}
              onClick={ensureWorkspaceToken}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap shadow-xs"
            >
              <Link2 className="w-4 h-4 text-gold-light shrink-0" />
              {connectingWorkspace
                ? 'Menghubungkan Google...'
                : 'Hubungkan Akun Google'}
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Akun Google terhubung</span>
            </div>
          )}
        </div>
      </section>

      {/* Unit Switcher (TKQ / TPQ / TQA) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {units.map((u) => {
          const isSelected = u.id === selectedUnitId;
          const hasForm = Boolean(u.gform_url.trim());
          const hasSheet = Boolean(unitSheets[u.id]?.spreadsheetId);
          const allReady = hasForm && hasSheet;

          const statusSummary = allReady
            ? 'Formulir & Sheet siap'
            : hasForm
              ? 'Formulir siap · Sheet belum tersambung'
              : hasSheet
                ? 'Sheet siap · Formulir belum dibuat'
                : 'Belum disiapkan';

          return (
            <button
              key={u.id}
              type="button"
              onClick={() => setSelectedUnitId(u.id)}
              className={`rounded-3xl p-5 sm:p-6 text-left transition-all cursor-pointer border min-w-0 flex flex-col justify-between ${
                isSelected
                  ? 'bg-forest-deep text-white border-forest-deep shadow-md'
                  : 'bg-white text-ink border-border-hair/80 hover:border-forest/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs w-full">
                <span
                  className={`font-semibold ${
                    isSelected ? 'text-gold-light' : 'text-gold-deep'
                  }`}
                >
                  {u.id} · {u.rentang_usia}
                </span>
                <span
                  className={`font-semibold whitespace-nowrap ${
                    allReady
                      ? isSelected
                        ? 'text-white/95'
                        : 'text-forest'
                      : isSelected
                        ? 'text-white/75'
                        : 'text-ink-muted'
                  }`}
                >
                  {allReady ? 'Siap' : 'Perlu atur'}
                </span>
              </div>
              <div className="mt-2 min-w-0">
                <p className="font-display text-xl font-semibold">
                  {u.nama}
                </p>
                <p
                  className={`text-xs mt-1 truncate ${
                    isSelected ? 'text-white/80' : 'text-ink-muted'
                  }`}
                >
                  {statusSummary}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm ${
            feedback.type === 'success'
              ? 'bg-subtle border-forest/20 text-forest'
              : feedback.type === 'info'
                ? 'bg-gold-soft border-gold/30 text-[#7B5B1A]'
                : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Unified Form & Sheet Control Area for Active Unit */}
      <section className="card-soft rounded-3xl p-5 sm:p-6 space-y-5 overflow-x-clip">
        {/* Everyday Clean Header when BOTH Form & Sheet are Ready */}
        {hasActiveForm && activeSheetLink ? (
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                <span className="font-semibold text-forest">
                  Formulir &amp; Google Sheet aktif
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-full sm:max-w-md">
                  {activeSheetLink.spreadsheetTitle} ({activeSheetLink.sheetTitle})
                </span>
                {activeSheetLink.lastSyncedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums whitespace-nowrap">
                      Update {activeSheetLink.lastSyncedAt}
                    </span>
                  </>
                )}
              </div>
              <h3 className="font-display text-xl font-semibold text-forest-deep">
                {activeUnit.nama}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              {accessToken ? (
                <button
                  type="button"
                  disabled={loadingSheet}
                  onClick={() =>
                    loadSheetData(accessToken, activeSheetLink, selectedUnitId, true)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 shrink-0 ${loadingSheet ? 'animate-spin' : ''}`}
                  />
                  Muat Ulang Data
                </button>
              ) : (
                <button
                  type="button"
                  disabled={connectingWorkspace}
                  onClick={ensureWorkspaceToken}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Link2 className="w-3.5 h-3.5 text-gold-light shrink-0" />
                  Tampilkan Data Santri
                </button>
              )}

              <a
                href={activeSheetLink.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-canvas border border-border-hair text-forest-deep text-xs font-semibold rounded-full hover:bg-subtle whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                Lihat Google Sheet
              </a>

              <a
                href={activeUnit.gform_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-canvas border border-border-hair text-forest-deep text-xs font-semibold rounded-full hover:bg-subtle whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                Buka Formulir
              </a>

              <button
                type="button"
                aria-expanded={showAdvancedSettings}
                onClick={() => setShowAdvancedSettings((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                  showAdvancedSettings
                    ? 'bg-subtle border-forest/30 text-forest-deep'
                    : 'bg-white border-border-hair text-ink-muted hover:text-forest-deep hover:bg-canvas'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5 shrink-0" />
                Opsi Lanjutan
                {showAdvancedSettings ? (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Guided Step-by-Step Setup when Form OR Sheet is not yet ready */
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-hair/70">
              <div className="min-w-0">
                <h3 className="font-display text-xl font-semibold text-forest-deep">
                  Siapkan {activeUnit.nama}
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Ikuti 2 langkah singkat di bawah agar pendaftaran dan daftar
                  santri unit ini siap dipakai.
                </p>
              </div>
              {hasActiveForm && (
                <button
                  type="button"
                  aria-expanded={showAdvancedSettings}
                  onClick={() => setShowAdvancedSettings((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border border-border-hair bg-white text-ink-muted hover:text-forest-deep cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <Settings2 className="w-3.5 h-3.5 shrink-0" />
                  Opsi Lanjutan
                  {showAdvancedSettings ? (
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              )}
            </div>

            {/* Step 1: Google Form Setup */}
            {!hasActiveForm ? (
              <div className="p-5 rounded-2xl bg-canvas space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-gold-deep">
                      Langkah 1 · Formulir Pendaftaran
                    </p>
                    <h4 className="font-display text-lg font-semibold text-forest-deep">
                      Buat Google Form {activeUnit.nama}
                    </h4>
                    <p className="text-xs text-ink-muted max-w-xl leading-relaxed">
                      Aplikasi akan membuatkan Google Form resmi beserta daftar
                      pertanyaan lengkap dan langsung menayangkannya di website.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                    <button
                      type="button"
                      disabled={creatingForm || connectingWorkspace}
                      onClick={() => handleRequestCreateForm(activeUnit.id)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-gold-light shrink-0" />
                      {creatingForm
                        ? creatingStatusText || 'Membuat...'
                        : `Buat Form ${activeUnit.id} (1 Klik)`}
                    </button>

                    {!anyUnitHasForm && (
                      <button
                        type="button"
                        disabled={creatingForm || connectingWorkspace}
                        onClick={() => handleRequestCreateForm('ALL')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-forest/25 text-forest text-xs font-semibold rounded-full hover:bg-subtle disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                        Buat Semua 3 Form Sekaligus
                      </button>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-border-hair/70">
                  {!showManualFormInput ? (
                    <button
                      type="button"
                      onClick={() => setShowManualFormInput(true)}
                      className="text-xs font-medium text-ink-muted hover:text-forest cursor-pointer"
                    >
                      Sudah punya Google Form sendiri? Klik untuk tempel link manual →
                    </button>
                  ) : (
                    <form
                      onSubmit={handleSaveUnitFormUrl}
                      className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center pt-1"
                    >
                      <input
                        type="url"
                        value={manualFormInput}
                        onChange={(e) => setManualFormInput(e.target.value)}
                        placeholder={`Tempel link Google Form ${activeUnit.id} (https://docs.google.com/forms/d/...)`}
                        className="flex-1 min-w-0 px-4 py-2 text-xs font-mono bg-white border border-border-hair rounded-2xl focus:outline-none focus:border-forest"
                      />
                      <button
                        type="submit"
                        disabled={savingFormUrl}
                        className="px-4 py-2 bg-forest-deep text-white text-xs font-semibold rounded-2xl hover:bg-forest disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        {savingFormUrl ? 'Menyimpan...' : 'Pasang Link Form'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <div className="px-4 py-3.5 rounded-2xl bg-subtle/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="inline-flex items-center gap-2 font-semibold text-forest min-w-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Langkah 1 selesai · Formulir {activeUnit.nama} sudah tayang</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <a
                    href={activeUnit.gform_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-border-hair text-forest-deep font-semibold rounded-full hover:bg-canvas whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    Buka Formulir
                  </a>
                  {activeUnit.gform_edit_url && (
                    <a
                      href={activeUnit.gform_edit_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-border-hair text-forest-deep font-semibold rounded-full hover:bg-canvas whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      Buka Editor Form
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Connect Spreadsheet */}
            {!hasActiveSheet ? (
              <div className="p-5 rounded-2xl bg-canvas space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-gold-deep">
                      Langkah 2 · Sambungkan Google Sheet
                    </p>
                    <h4 className="font-display text-lg font-semibold text-forest-deep">
                      Hubungkan Tabel Data Santri {activeUnit.nama}
                    </h4>
                    <p className="text-xs text-ink-muted max-w-2xl leading-relaxed">
                      Jika belum pernah dibuat: buka <strong>Editor Form</strong>{' '}
                      unit ini → klik tab <strong>Jawaban</strong> → pilih{' '}
                      <strong>Link ke Spreadsheet</strong>. Setelah itu klik
                      tombol sambungkan di bawah.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                    {!accessToken ? (
                      <button
                        type="button"
                        disabled={connectingWorkspace}
                        onClick={ensureWorkspaceToken}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        <Link2 className="w-3.5 h-3.5 text-gold-light shrink-0" />
                        {connectingWorkspace
                          ? 'Menghubungkan...'
                          : 'Hubungkan Akun Google'}
                      </button>
                    ) : activeUnit.gform_id ? (
                      <button
                        type="button"
                        disabled={detectingSheet || loadingSheet}
                        onClick={handleAutoDetectFromForm}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-gold-light shrink-0" />
                        {detectingSheet
                          ? 'Mencari Sheet...'
                          : 'Deteksi Otomatis dari Form'}
                      </button>
                    ) : null}

                    {activeUnit.gform_edit_url && (
                      <a
                        href={activeUnit.gform_edit_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-border-hair text-forest-deep text-xs font-semibold rounded-full hover:bg-subtle whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        Buka Editor Form
                      </a>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={handleConnectManualSheet}
                  className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center pt-3 border-t border-border-hair/70"
                >
                  <input
                    type="text"
                    value={manualSheetInput}
                    onChange={(e) => setManualSheetInput(e.target.value)}
                    placeholder="Atau tempel langsung link Google Sheet unit ini (https://docs.google.com/spreadsheets/d/...)"
                    className="flex-1 min-w-0 px-4 py-2 text-xs font-mono bg-white border border-border-hair rounded-2xl focus:outline-none focus:border-forest"
                  />
                  <button
                    type="submit"
                    disabled={detectingSheet || loadingSheet}
                    className="px-5 py-2 bg-forest-deep text-white text-xs font-semibold rounded-2xl hover:bg-forest disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    Sambungkan Sheet
                  </button>
                </form>
              </div>
            ) : activeSheetLink ? (
              <div className="px-4 py-3.5 rounded-2xl bg-subtle/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="inline-flex items-center gap-2 font-semibold text-forest min-w-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Langkah 2 selesai · Terhubung ke {activeSheetLink.spreadsheetTitle}
                  </span>
                </div>
                <a
                  href={activeSheetLink.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-border-hair text-forest-deep font-semibold rounded-full hover:bg-canvas whitespace-nowrap"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  Lihat Google Sheet
                </a>
              </div>
            ) : null}
          </div>
        )}

        {/* Collapsible Advanced Panel: Edit Links, Tabs & Hidden "Buat Form Baru" */}
        {showAdvancedSettings && (
          <div className="pt-5 border-t border-border-hair/80 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Advanced A: Google Form Link & Replace */}
              <div className="p-5 rounded-2xl bg-canvas space-y-4 flex flex-col justify-between min-w-0">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-display text-base font-semibold text-forest-deep">
                      Pengaturan Formulir {activeUnit.nama}
                    </h4>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Ubah link formulir, buka editor pertanyaan, atau salin link
                      untuk dibagikan ke wali santri.
                    </p>
                  </div>

                  <form onSubmit={handleSaveUnitFormUrl} className="space-y-2.5">
                    <label className="block text-[11px] font-medium text-ink-muted">
                      Link Publik Google Form {activeUnit.id}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={manualFormInput}
                        onChange={(e) => setManualFormInput(e.target.value)}
                        placeholder="https://docs.google.com/forms/d/..."
                        className="flex-1 min-w-0 px-3.5 py-2 bg-white border border-border-hair rounded-xl font-mono text-xs focus:outline-none focus:border-forest"
                      />
                      <button
                        type="submit"
                        disabled={savingFormUrl}
                        className="px-4 py-2 bg-forest text-white text-xs font-semibold rounded-xl hover:bg-forest-deep disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        {savingFormUrl ? 'Menyimpan...' : 'Simpan Link'}
                      </button>
                    </div>
                  </form>

                  {hasActiveForm && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {activeUnit.gform_edit_url && (
                        <a
                          href={activeUnit.gform_edit_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-border-hair text-forest-deep text-xs font-semibold rounded-full hover:bg-subtle whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          Buka Editor Form
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyUnitUrl(activeUnit.id, activeUnit.gform_url)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-border-hair text-ink text-xs font-semibold rounded-full hover:bg-subtle cursor-pointer whitespace-nowrap"
                      >
                        {copiedActive ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-forest shrink-0" />
                            Link Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                            Salin Link Form
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Guarded Replace/Create Form Action — safely tucked away */}
                <div className="pt-3 border-t border-border-hair/70 space-y-2.5">
                  <p className="text-[11px] text-ink-muted leading-relaxed">
                    <strong>Ganti dengan Formulir Baru:</strong> Gunakan hanya
                    jika Anda memang ingin membuat Google Form baru dan mengganti
                    tautan formulir lama.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={creatingForm || connectingWorkspace}
                      onClick={() => handleRequestCreateForm(activeUnit.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gold/50 text-gold-deep text-xs font-semibold rounded-full hover:bg-gold-soft disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      {creatingForm
                        ? creatingStatusText || 'Membuat...'
                        : `Buat Form ${activeUnit.id} Baru`}
                    </button>
                    <button
                      type="button"
                      disabled={creatingForm || connectingWorkspace}
                      onClick={() => handleRequestCreateForm('ALL')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-border-hair text-ink-muted text-xs font-semibold rounded-full hover:bg-white hover:text-ink disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      Buat Ulang Semua 3 Form
                    </button>
                  </div>
                </div>
              </div>

              {/* Advanced B: Google Sheet Link & Tab */}
              <div className="p-5 rounded-2xl bg-canvas space-y-4 flex flex-col justify-between min-w-0">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-display text-base font-semibold text-forest-deep">
                        Sambungan Google Sheet {activeUnit.nama}
                      </h4>
                      <p className="text-xs text-ink-muted mt-0.5">
                        Ganti file Google Sheet atau pilih tab halaman di dalamnya.
                      </p>
                    </div>
                    {activeUnit.gform_id && (
                      <button
                        type="button"
                        disabled={detectingSheet || loadingSheet}
                        onClick={handleAutoDetectFromForm}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-subtle text-forest text-xs font-semibold rounded-full hover:bg-[#dfece2] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        {detectingSheet ? 'Mendeteksi...' : 'Deteksi dari Form'}
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleConnectManualSheet} className="space-y-2.5">
                    <label className="block text-[11px] font-medium text-ink-muted">
                      Link Google Sheet {activeUnit.id}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={manualSheetInput}
                        onChange={(e) => setManualSheetInput(e.target.value)}
                        placeholder="https://docs.google.com/spreadsheets/d/..."
                        className="flex-1 min-w-0 px-3.5 py-2 bg-white border border-border-hair rounded-xl font-mono text-xs focus:outline-none focus:border-forest"
                      />
                      <button
                        type="submit"
                        disabled={detectingSheet || loadingSheet}
                        className="px-4 py-2 bg-forest-deep text-white text-xs font-semibold rounded-xl hover:bg-forest disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        Simpan Sheet
                      </button>
                    </div>
                  </form>
                </div>

                {activeSheetLink && availableTabs.length > 0 && (
                  <div className="pt-3 border-t border-border-hair/70 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-ink-muted">Tab yang dibaca:</span>
                    <select
                      value={activeSheetLink.sheetTitle}
                      onChange={(e) => handleSwitchSheetTab(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-border-hair rounded-xl font-medium text-ink max-w-full"
                    >
                      {availableTabs.map((tab) => (
                        <option key={tab.sheetId} value={tab.title}>
                          {tab.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main Santri List & Status Manager */}
      {!accessToken ? (
        hasActiveSheet ? (
          <div className="card-soft rounded-3xl p-8 sm:p-10 text-center space-y-4">
            <FileSpreadsheet className="w-9 h-9 text-forest mx-auto" />
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="font-display text-xl font-semibold text-forest-deep">
                Tampilkan Daftar Santri {activeUnit.nama}
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Klik tombol di bawah untuk mengizinkan akses baca data dari
                Google Sheet unit ini.
              </p>
            </div>
            <button
              type="button"
              disabled={connectingWorkspace}
              onClick={ensureWorkspaceToken}
              className="inline-flex items-center gap-2 px-6 py-3 bg-forest text-white text-xs sm:text-sm font-semibold rounded-full hover:bg-forest-deep cursor-pointer"
            >
              <Link2 className="w-4 h-4 text-gold-light" />
              {connectingWorkspace
                ? 'Menghubungkan Google...'
                : 'Hubungkan Akun Google'}
            </button>
          </div>
        ) : null
      ) : !hasActiveSheet ? null : loadingSheet ? (
        <div className="card-soft rounded-3xl p-12 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-forest border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-ink-muted">
            Memuat daftar santri dari Google Sheet...
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Missing Status/Role Column Helper */}
          {headers.length > 0 && roleColumnIndex === -1 && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gold-soft border border-gold/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold text-forest-deep">
                  Kolom Status Santri belum ada di Google Sheet ini
                </p>
                <p className="text-xs text-ink-muted">
                  Tambahkan kolom status otomatis agar pengurus bisa menandai
                  Santri Aktif, Santri Baru, atau Alumni langsung dari tabel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmAddRoleCol(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-forest text-white text-xs font-semibold rounded-full hover:bg-forest-deep cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                Tambahkan Kolom Status
              </button>
            </div>
          )}

          {/* Pending Role Changes Action Bar */}
          {pendingUpdatesList.length > 0 && (
            <div className="sticky top-4 z-20 p-4 rounded-2xl bg-forest-deep text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm min-w-0">
                <strong className="text-gold-light">
                  {pendingUpdatesList.length} perubahan status
                </strong>{' '}
                siap disimpan ke Google Sheet ({activeSheetLink?.spreadsheetTitle}).
              </div>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setPendingRoles({})}
                  className="px-4 py-2 text-xs font-semibold bg-white/10 text-white rounded-full hover:bg-white/20 cursor-pointer whitespace-nowrap"
                >
                  Batalkan
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirmSaveRoles(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-gold text-forest-deep rounded-full hover:bg-gold-hover cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5 shrink-0" />
                  Simpan ke Google Sheet
                </button>
              </div>
            </div>
          )}

          {/* Filter & Search Bar */}
          <div className="card-soft rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari nama santri, orang tua, nomor WA, atau alamat..."
                  className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-canvas border border-border-hair rounded-2xl focus:outline-none focus:border-forest"
                />
              </div>

              <p className="text-xs text-ink-muted tabular-nums">
                Menampilkan <strong>{filteredRows.length}</strong> dari{' '}
                <strong>{rows.length}</strong> santri
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['Semua', ...SANTRI_ROLE_OPTIONS].map((roleOpt) => {
                const count = roleCounts[roleOpt] || 0;
                const active = roleFilter === roleOpt;
                return (
                  <button
                    key={roleOpt}
                    type="button"
                    onClick={() => setRoleFilter(roleOpt)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all cursor-pointer tabular-nums ${
                      active
                        ? 'bg-forest text-white font-semibold'
                        : 'bg-canvas text-ink-muted hover:bg-subtle hover:text-ink'
                    }`}
                  >
                    {roleOpt} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Santri Table List */}
          {filteredRows.length === 0 ? (
            <div className="card-soft rounded-3xl p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-forest mx-auto" />
              <p className="text-sm font-semibold text-ink">
                {rows.length === 0
                  ? 'Belum ada data santri di Google Sheet ini'
                  : 'Tidak ada data santri yang cocok dengan pencarian'}
              </p>
              <p className="text-xs text-ink-muted">
                {rows.length === 0
                  ? 'Data otomatis masuk saat wali santri mengisi formulir.'
                  : 'Coba pilih filter status Semua atau ubah kata kunci pencarian.'}
              </p>
            </div>
          ) : (
            <div className="card-soft rounded-3xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-canvas border-b border-border-hair/80 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="py-3.5 px-4">No</th>
                      <th className="py-3.5 px-4">Nama Santri / Wati</th>
                      <th className="py-3.5 px-4">Orang Tua &amp; WhatsApp</th>
                      <th className="py-3.5 px-4">Program / Bacaan</th>
                      <th className="py-3.5 px-4">Berkas</th>
                      <th className="py-3.5 px-4">Status Santri</th>
                      <th className="py-3.5 px-4 text-right">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-hair/60 text-xs sm:text-sm">
                    {filteredRows.map((row) => {
                      const stagedRole = pendingRoles[row.rowNumber];
                      const effectiveRole = stagedRole ?? row.role;
                      const isEdited = stagedRole !== undefined;
                      const badgeStyle =
                        ROLE_BADGE_STYLES[effectiveRole] ||
                        'bg-stone-100 text-stone-700 border-stone-200';
                      const selectOptions = SANTRI_ROLE_OPTIONS.includes(
                        effectiveRole as (typeof SANTRI_ROLE_OPTIONS)[number]
                      )
                        ? [...SANTRI_ROLE_OPTIONS]
                        : [effectiveRole, ...SANTRI_ROLE_OPTIONS];

                      return (
                        <tr
                          key={row.rowNumber}
                          className={
                            isEdited
                              ? 'bg-gold-soft/65'
                              : 'hover:bg-canvas/70 transition-colors'
                          }
                        >
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <p className="font-mono text-xs font-semibold text-forest-deep tabular-nums">
                              #{row.rowNumber}
                            </p>
                            {row.timestamp && (
                              <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                                {row.timestamp.split(' ')[0]}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top max-w-[220px]">
                            <p className="font-semibold text-ink">
                              {row.namaSantri}
                            </p>
                            <p className="text-xs text-ink-muted mt-0.5">
                              {[row.jenisKelamin, row.ttl]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </p>
                            {row.alamat && (
                              <p className="text-[11px] text-ink-muted line-clamp-1 mt-0.5">
                                {row.alamat}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top max-w-[210px]">
                            <p className="text-xs font-medium text-ink line-clamp-2">
                              {row.namaOrangTua}
                            </p>
                            {row.noWa && (
                              <a
                                href={formatWhatsAppUrl(
                                  row.noWa,
                                  `Assalamu'alaikum wali santri ${row.namaSantri}, kami dari pengurus ${config.nama_tpq}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-mono text-forest hover:underline mt-1"
                              >
                                <MessageCircle className="w-3 h-3" />
                                {row.noWa}
                              </a>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top max-w-[190px]">
                            <p className="text-xs font-medium text-ink">
                              {row.program || '—'}
                            </p>
                            {row.kemampuan && (
                              <p className="text-[11px] text-ink-muted mt-0.5">
                                {row.kemampuan}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            {row.fotoUrls.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => setDetailRow(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-subtle text-forest text-xs font-semibold hover:bg-forest hover:text-white transition-colors cursor-pointer"
                              >
                                <FileImage className="w-3.5 h-3.5" />
                                {row.fotoUrls.length} Berkas
                              </button>
                            ) : (
                              <span className="text-xs text-ink-muted">—</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top">
                            {roleColumnIndex >= 0 ? (
                              <div className="space-y-1">
                                <select
                                  value={effectiveRole}
                                  onChange={(e) =>
                                    handleStageRoleChange(
                                      row.rowNumber,
                                      row.role,
                                      e.target.value
                                    )
                                  }
                                  aria-label={`Ubah status untuk ${row.namaSantri}`}
                                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-xl border focus:outline-none focus:ring-2 focus:ring-forest/30 cursor-pointer ${badgeStyle}`}
                                >
                                  {selectOptions.map((opt) => (
                                    <option
                                      key={opt}
                                      value={opt}
                                      className="bg-white text-ink"
                                    >
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                                {isEdited && (
                                  <p className="text-[10px] font-semibold text-gold-deep">
                                    Belum disimpan
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-ink-muted">
                                Kolom belum ada
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setDetailRow(row)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-canvas border border-border-hair text-forest-deep text-xs font-semibold rounded-full hover:bg-subtle cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Student Detail Modal */}
      {detailRow && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailRow(null)}
        >
          <div
            ref={detailModalRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl focus:outline-none"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-border-hair/70">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-gold-deep">
                  Data Santri Baris #{detailRow.rowNumber} · {activeUnit.nama}
                </p>
                <h3 className="font-display text-2xl font-semibold text-forest-deep">
                  {detailRow.namaSantri}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setDetailRow(null)}
                className="p-2 rounded-2xl bg-canvas text-ink-muted hover:text-ink cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailRow.fotoUrls.length > 0 && (
              <div className="p-4 rounded-2xl bg-subtle/80 space-y-2.5">
                <p className="text-xs font-semibold text-forest flex items-center gap-1.5">
                  <FileImage className="w-4 h-4" />
                  Lampiran Foto &amp; Berkas
                </p>
                <div className="flex flex-wrap gap-2">
                  {detailRow.fotoUrls.map((f, idx) => {
                    const isUrl = /^https?:\/\//i.test(f.value);
                    return isUrl ? (
                      <a
                        key={idx}
                        href={f.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-forest/20 text-forest text-xs font-semibold rounded-full hover:bg-forest hover:text-white transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {f.label}
                      </a>
                    ) : (
                      <span
                        key={idx}
                        className="px-3 py-1.5 bg-white border border-border-hair text-xs text-ink rounded-xl"
                      >
                        <strong>{f.label}:</strong> {f.value}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {detailRow.rawCells.map((cell, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl bg-canvas space-y-0.5 min-w-0"
                >
                  <dt className="text-[11px] font-medium text-ink-muted">
                    {cell.header}
                  </dt>
                  <dd className="text-xs sm:text-sm font-semibold text-ink break-words">
                    {cell.value || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {/* Confirmation Modal Before Creating Google Form(s) */}
      {confirmFormTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            ref={confirmFormModalRef}
            tabIndex={-1}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl focus:outline-none"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-gold-deep" />
              </div>
              <div className="space-y-2 min-w-0 flex-1">
                <h4 className="font-display text-lg font-semibold text-forest-deep">
                  {confirmFormTarget === 'ALL'
                    ? 'Buat 3 Google Form (TKQ, TPQ, TQA) Baru?'
                    : `Buat Google Form Unit ${confirmFormTarget} Baru?`}
                </h4>
                <p className="text-sm text-ink-muted leading-relaxed">
                  {confirmFormTarget === 'ALL'
                    ? 'Aplikasi akan membuat 3 Google Form baru di akun Google Anda dan memasangkannya ke website:'
                    : 'Aplikasi akan membuat 1 Google Form baru dan memasangkannya ke halaman Pendaftaran:'}
                </p>
                <ul className="text-xs text-ink space-y-1 bg-canvas rounded-2xl p-3">
                  {(confirmFormTarget === 'ALL'
                    ? (['TKQ', 'TPQ', 'TQA'] as UnitCode[])
                    : [confirmFormTarget]
                  ).map((code) => {
                    const meta =
                      units.find((u) => u.id === code) ||
                      DEFAULT_UNIT_META[code];
                    return (
                      <li key={code} className="font-medium">
                        • {meta.nama} ({meta.rentang_usia})
                      </li>
                    );
                  })}
                </ul>
                {anyUnitHasForm && (
                  <p className="text-xs text-red-700 leading-relaxed">
                    Perhatian: Formulir lama pada unit tersebut akan diganti oleh
                    link formulir yang baru ini.
                  </p>
                )}
                {creatingForm && creatingStatusText && (
                  <p className="text-xs font-semibold text-forest">
                    {creatingStatusText}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-border-hair/70">
              <button
                type="button"
                disabled={creatingForm}
                onClick={() => {
                  setConfirmFormTarget(null);
                  setPendingFormToken(null);
                }}
                className="px-5 py-2.5 text-xs font-medium bg-white border border-border-hair rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={creatingForm}
                onClick={handleConfirmCreateForm}
                className="px-5 py-2.5 text-xs font-semibold bg-forest text-white rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer"
              >
                {creatingForm ? 'Sedang Membuat...' : 'Ya, Buatkan Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal Before Updating Role Cells in Google Sheets */}
      {showConfirmSaveRoles && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            ref={saveRolesModalRef}
            tabIndex={-1}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl focus:outline-none"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-gold-deep" />
              </div>
              <div className="space-y-2 flex-1 min-w-0">
                <h4 className="font-display text-lg font-semibold text-forest-deep">
                  Simpan Perubahan Status Santri ke Google Sheet?
                </h4>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  Aplikasi akan memperbarui{' '}
                  <strong>{pendingUpdatesList.length} baris</strong> pada{' '}
                  <strong className="text-ink">
                    {activeSheetLink?.spreadsheetTitle}
                  </strong>{' '}
                  (tab <strong>{activeSheetLink?.sheetTitle}</strong>):
                </p>

                <ul className="max-h-44 overflow-y-auto space-y-1.5 bg-canvas rounded-2xl p-3 text-xs">
                  {pendingUpdatesList.map((u) => (
                    <li key={u.rowNumber} className="text-ink">
                      • Baris #{u.rowNumber} <strong>{u.namaSantri}</strong>:{' '}
                      <span className="text-ink-muted">{u.oldRole}</span> →{' '}
                      <strong className="text-forest">{u.newRole}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-border-hair/70">
              <button
                type="button"
                disabled={savingRoles}
                onClick={() => setShowConfirmSaveRoles(false)}
                className="px-5 py-2.5 text-xs font-medium bg-white border border-border-hair rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingRoles}
                onClick={handleConfirmSaveRoles}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold bg-forest text-white rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                {savingRoles ? 'Menyimpan...' : 'Ya, Simpan ke Google Sheet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal Before Appending Role Column Header */}
      {showConfirmAddRoleCol && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            ref={addRoleColModalRef}
            tabIndex={-1}
            className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl focus:outline-none"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gold-soft text-gold-deep flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 min-w-0 flex-1">
                <h4 className="font-display text-lg font-semibold text-forest-deep">
                  Tambahkan Kolom Status ke Google Sheet?
                </h4>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  Aplikasi akan menambahkan header{' '}
                  <strong>&ldquo;Role / Jenis Pengisian&rdquo;</strong> pada
                  baris pertama tab <strong>{activeSheetLink?.sheetTitle}</strong>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-border-hair/70">
              <button
                type="button"
                disabled={savingRoles}
                onClick={() => setShowConfirmAddRoleCol(false)}
                className="px-5 py-2.5 text-xs font-medium bg-white border border-border-hair rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingRoles}
                onClick={handleConfirmAddRoleColumn}
                className="px-5 py-2.5 text-xs font-semibold bg-forest text-white rounded-full hover:bg-forest-deep disabled:opacity-60 cursor-pointer"
              >
                {savingRoles ? 'Menambahkan...' : 'Ya, Tambahkan Kolom'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
