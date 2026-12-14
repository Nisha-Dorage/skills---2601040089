export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startIso} – ${endIso}`;
  }
  const datePart = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(start);
  const timeFmt = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart}, ${timeFmt.format(start)} – ${timeFmt.format(end)}`;
}

export function formatRelativeHint(iso: string, now: Date = new Date()): string {
  const diffMs = new Date(iso).getTime() - now.getTime();
  const absMins = Math.round(Math.abs(diffMs) / 60000);
  if (absMins < 60) {
    return diffMs >= 0 ? `in ${absMins}m` : `${absMins}m ago`;
  }
  const absHours = Math.floor(absMins / 60);
  const remMins = absMins % 60;
  if (absHours < 24) {
    const label = remMins > 0 ? `${absHours}h ${remMins}m` : `${absHours}h`;
    return diffMs >= 0 ? `in ${label}` : `${label} ago`;
  }
  const absDays = Math.floor(absHours / 24);
  return diffMs >= 0 ? `in ${absDays}d` : `${absDays}d ago`;
}

export function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${y}-${m}-${d}T${h}:${min}`;
}
