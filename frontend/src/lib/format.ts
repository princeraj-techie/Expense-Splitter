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

export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * 100);
}

export function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export function distributeCentsEqually(totalCents: number, participantIds: string[]): Map<string, number> {
  const map = new Map<string, number>();
  if (totalCents < 0 || participantIds.length === 0) {
    return map;
  }
  const count = participantIds.length;
  const baseShare = Math.floor(totalCents / count);
  const remainder = totalCents % count;
  const sorted = [...participantIds].sort((a, b) => a.localeCompare(b));
  sorted.forEach((id, idx) => {
    map.set(id, baseShare + (idx < remainder ? 1 : 0));
  });
  return map;
}

export function previewEqualSplit(totalAmount: number, participantIds: string[]) {
  if (!Number.isFinite(totalAmount) || totalAmount <= 0 || participantIds.length === 0) {
    return new Map<string, number>();
  }
  const centsMap = distributeCentsEqually(toCents(totalAmount), participantIds);
  const map = new Map<string, number>();
  centsMap.forEach((cents, id) => {
    map.set(id, fromCents(cents));
  });
  return map;
}

export function rebalanceSplitsAfterEdit(params: {
  totalCents: number;
  participantIds: string[];
  currentSharesCents: Record<string, number>;
  pinnedOrder: string[];
  editedMemberId: string;
  editedCents: number;
}): { sharesCents: Record<string, number>; pinnedOrder: string[] } {
  const { totalCents, participantIds, currentSharesCents, pinnedOrder, editedMemberId, editedCents } =
    params;

  if (participantIds.length === 0) {
    return { sharesCents: {}, pinnedOrder: [] };
  }

  if (participantIds.length === 1) {
    return {
      sharesCents: { [participantIds[0]]: totalCents },
      pinnedOrder: [],
    };
  }

  const nextPinnedOrder = [
    ...pinnedOrder.filter((id) => id !== editedMemberId && participantIds.includes(id)),
    editedMemberId,
  ];
  const otherPinned = nextPinnedOrder.filter((id) => id !== editedMemberId);
  const unpinned = participantIds.filter((id) => !nextPinnedOrder.includes(id));

  // Ensure at least one other participant can absorb the remainder
  if (unpinned.length === 0 && otherPinned.length > 0) {
    const releasedId = otherPinned.shift()!;
    unpinned.push(releasedId);
  }

  const pinnedSum = (ids: string[]) =>
    ids.reduce((sum, id) => sum + (currentSharesCents[id] ?? 0), 0);

  // Release oldest pinned members if existing pins + edited value exceed total
  while (otherPinned.length > 0 && pinnedSum(otherPinned) + editedCents > totalCents) {
    const releasedId = otherPinned.shift()!;
    unpinned.push(releasedId);
  }

  const remainingCents = Math.max(0, totalCents - editedCents - pinnedSum(otherPinned));
  const distributed = distributeCentsEqually(remainingCents, unpinned);

  const nextSharesCents: Record<string, number> = {
    [editedMemberId]: editedCents,
  };
  for (const id of otherPinned) {
    nextSharesCents[id] = currentSharesCents[id] ?? 0;
  }
  distributed.forEach((cents, id) => {
    nextSharesCents[id] = cents;
  });

  return {
    sharesCents: nextSharesCents,
    pinnedOrder: [...otherPinned, editedMemberId],
  };
}

export function syncSplitsWithAmountAndParticipants(params: {
  totalCents: number;
  participantIds: string[];
  currentSharesCents: Record<string, number>;
  pinnedOrder: string[];
}): { sharesCents: Record<string, number>; pinnedOrder: string[] } {
  const { totalCents, participantIds, currentSharesCents, pinnedOrder } = params;

  if (participantIds.length === 0 || totalCents <= 0) {
    return { sharesCents: {}, pinnedOrder: [] };
  }

  const validPinned = pinnedOrder.filter((id) => participantIds.includes(id));

  if (validPinned.length === 0 || participantIds.length === 1) {
    const equalMap = distributeCentsEqually(totalCents, participantIds);
    const nextSharesCents: Record<string, number> = {};
    equalMap.forEach((cents, id) => {
      nextSharesCents[id] = cents;
    });
    return { sharesCents: nextSharesCents, pinnedOrder: [] };
  }

  const unpinned = participantIds.filter((id) => !validPinned.includes(id));
  const workingPinned = [...validPinned];

  if (unpinned.length === 0) {
    const currentSum = participantIds.reduce((sum, id) => sum + (currentSharesCents[id] ?? 0), 0);
    if (currentSum === totalCents) {
      const preserved: Record<string, number> = {};
      for (const id of participantIds) {
        preserved[id] = currentSharesCents[id] ?? 0;
      }
      return { sharesCents: preserved, pinnedOrder: workingPinned };
    }
    const releasedId = workingPinned.shift()!;
    unpinned.push(releasedId);
  }

  const pinnedSum = (ids: string[]) =>
    ids.reduce((sum, id) => sum + (currentSharesCents[id] ?? 0), 0);

  while (workingPinned.length > 0 && pinnedSum(workingPinned) > totalCents) {
    const releasedId = workingPinned.shift()!;
    unpinned.push(releasedId);
  }

  const remainingCents = Math.max(0, totalCents - pinnedSum(workingPinned));
  const distributed = distributeCentsEqually(remainingCents, unpinned);

  const nextSharesCents: Record<string, number> = {};
  for (const id of workingPinned) {
    nextSharesCents[id] = currentSharesCents[id] ?? 0;
  }
  distributed.forEach((cents, id) => {
    nextSharesCents[id] = cents;
  });

  return { sharesCents: nextSharesCents, pinnedOrder: workingPinned };
}
