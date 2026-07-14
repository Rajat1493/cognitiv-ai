// =============================================================================
// formatters — shared date helpers for the version-history feature.
// =============================================================================

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${date} · ${time} UTC`;
}

export function formatRelative(iso: string): string {
  const diffSec = (Date.now() - new Date(iso).getTime()) / 1000;
  const DAY = 86_400;
  if (diffSec < DAY)        return 'today';
  if (diffSec < DAY * 2)    return 'yesterday';
  if (diffSec < DAY * 30)   return `${Math.round(diffSec / DAY)} days ago`;
  if (diffSec < DAY * 365)  return `${Math.round(diffSec / (DAY * 30))} months ago`;
  return `${Math.round(diffSec / (DAY * 365))} years ago`;
}

/** Format version number as major.minor (e.g. 2 → "2.0"). */
export function formatVersion(n: number | string): string {
  const s = String(n);
  return s.includes('.') ? s : `${s}.0`;
}
