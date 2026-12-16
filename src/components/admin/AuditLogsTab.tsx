import { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import type { AuditLog } from '../../types/tpq';
import { formatTimestamp } from '../../lib/validation';

interface AuditLogsTabProps {
  logs: AuditLog[];
  loading: boolean;
}

export function AuditLogsTab({ logs, loading }: AuditLogsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.target_id.toLowerCase().includes(q) ||
        l.jenis_perubahan.toLowerCase().includes(q) ||
        l.ringkasan.toLowerCase().includes(q) ||
        l.nama_petugas.toLowerCase().includes(q)
    );
  }, [logs, searchQuery]);

  return (
    <div className="space-y-5 min-w-0">
      <div className="card-soft rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-subtle text-forest flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="font-display text-lg font-semibold text-forest-deep">
              Riwayat Aktivitas Pengurus
            </h4>
            <p className="text-xs text-ink-muted mt-0.5">
              Semua perubahan penting oleh pengurus tersimpan otomatis agar
              mudah dicek kembali.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama petugas atau aktivitas..."
            className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-canvas border border-border-hair rounded-2xl focus:outline-none focus:border-forest"
          />
        </div>
      </div>

      <div className="card-soft rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/80 border-b border-border-hair/80 text-xs font-semibold text-forest">
                <th className="py-3.5 px-5">Waktu</th>
                <th className="py-3.5 px-4">ID / Target</th>
                <th className="py-3.5 px-4">Aktivitas</th>
                <th className="py-3.5 px-4">Keterangan</th>
                <th className="py-3.5 px-5">Pengurus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hair/70 text-sm">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="py-4 px-5">
                      <div className="h-5 bg-canvas rounded-xl animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-5 text-center text-ink-muted">
                    {searchQuery.trim()
                      ? 'Tidak ada riwayat aktivitas yang cocok dengan pencarian tersebut.'
                      : 'Belum ada riwayat aktivitas yang tercatat.'}
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-canvas/70">
                    <td className="py-3.5 px-5 font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                      {formatTimestamp(log.tanggal)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-forest whitespace-nowrap">
                      {log.target_id}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-ink">
                      {log.jenis_perubahan}
                    </td>
                    <td className="py-3.5 px-4 text-ink-muted">
                      {log.ringkasan}
                    </td>
                    <td className="py-3.5 px-5 text-ink whitespace-nowrap">
                      {log.nama_petugas}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
