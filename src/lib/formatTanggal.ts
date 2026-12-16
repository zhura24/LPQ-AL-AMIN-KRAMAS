const TANGGAL_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * Formats an ISO date (`2026-12-01`) for display. Values that are not valid
 * dates are returned untouched so editors keep seeing what they typed.
 */
export function formatTanggal(value: string | undefined | null): string {
  if (!value) return '';
  const normalized = value.length === 10 ? `${value}T00:00:00` : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return TANGGAL_FORMATTER.format(date);
}
