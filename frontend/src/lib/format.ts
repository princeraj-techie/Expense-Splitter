const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: number): string {
  return inrFormatter.format(amount || 0);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function previewEqualSplit(totalAmount: number, participantIds: string[]) {
  if (!Number.isFinite(totalAmount) || totalAmount <= 0 || participantIds.length === 0) {
    return new Map<string, number>();
  }
  const totalCents = Math.round((totalAmount + Number.EPSILON) * 100);
  const count = participantIds.length;
  const baseShare = Math.floor(totalCents / count);
  const remainder = totalCents % count;
  const sorted = [...participantIds].sort((a, b) => a.localeCompare(b));
  const map = new Map<string, number>();
  sorted.forEach((id, idx) => {
    map.set(id, Number(((baseShare + (idx < remainder ? 1 : 0)) / 100).toFixed(2)));
  });
  return map;
}
