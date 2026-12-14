export interface SplitAllocation {
  memberId: string;
  shareCents: number;
  shareAmount: number;
}

export interface MemberInput {
  id: string;
  name: string;
  email?: string | null;
  avatarColor: string;
}

export interface ExpenseInput {
  id: string;
  amount: number | string;
  paidById: string;
  participants: Array<{
    memberId: string;
    shareAmount?: number | string;
  }>;
}

export interface MemberBalance {
  memberId: string;
  name: string;
  email: string | null;
  avatarColor: string;
  totalPaid: number;
  totalShare: number;
  netBalance: number;
  paidCents: number;
  shareCents: number;
  netCents: number;
  status: 'owed' | 'owes' | 'settled';
}

export interface SimplifiedSettlement {
  fromMemberId: string;
  fromMemberName: string;
  fromAvatarColor: string;
  toMemberId: string;
  toMemberName: string;
  toAvatarColor: string;
  amount: number;
  amountCents: number;
}

/**
 * Converts a decimal currency value (e.g. 125.50 or "125.50") into integer minor units (paise/cents).
 */
export function toCents(amount: number | string): number {
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(numeric)) {
    throw new Error('Invalid monetary amount');
  }
  return Math.round((numeric + Number.EPSILON) * 100);
}

/**
 * Converts integer minor units back to a 2-decimal number.
 */
export function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

/**
 * Logic 1 - Dynamic expense splitting.
 * Splits an expense equally among only the selected unique participants.
 * Distributes any remainder cents deterministically (sorted by memberId) so that
 * sum(shareCents) === totalCents always holds with zero rounding loss.
 */
export function calculateEqualSplit(
  totalAmount: number | string,
  participantIds: string[],
): SplitAllocation[] {
  if (participantIds.length === 0) {
    throw new Error('At least one participant is required');
  }

  const uniqueSet = new Set(participantIds);
  if (uniqueSet.size !== participantIds.length) {
    throw new Error('Participants must be unique');
  }

  const totalCents = toCents(totalAmount);
  if (totalCents <= 0) {
    throw new Error('Amount must be greater than zero');
  }

  const count = participantIds.length;
  const baseShareCents = Math.floor(totalCents / count);
  const remainderCents = totalCents % count;

  // Deterministic ordering ensures reproducible remainder allocation
  const sortedIds = [...participantIds].sort((a, b) => a.localeCompare(b));
  const allocationById = new Map<string, number>();

  sortedIds.forEach((memberId, index) => {
    const extraCent = index < remainderCents ? 1 : 0;
    allocationById.set(memberId, baseShareCents + extraCent);
  });

  return participantIds.map((memberId) => {
    const shareCents = allocationById.get(memberId)!;
    return {
      memberId,
      shareCents,
      shareAmount: fromCents(shareCents),
    };
  });
}

/**
 * Aggregates paid vs. actual share per member across all expenses in integer cents.
 */
export function computeMemberBalances(
  members: MemberInput[],
  expenses: ExpenseInput[],
): MemberBalance[] {
  const paidByMember = new Map<string, number>();
  const shareByMember = new Map<string, number>();

  for (const member of members) {
    paidByMember.set(member.id, 0);
    shareByMember.set(member.id, 0);
  }

  for (const expense of expenses) {
    const totalCents = toCents(expense.amount);
    paidByMember.set(expense.paidById, (paidByMember.get(expense.paidById) ?? 0) + totalCents);

    const hasPersistedShares = expense.participants.every(
      (p) => p.shareAmount !== undefined && p.shareAmount !== null,
    );

    if (hasPersistedShares && expense.participants.length > 0) {
      for (const participant of expense.participants) {
        const shareCents = toCents(participant.shareAmount!);
        shareByMember.set(
          participant.memberId,
          (shareByMember.get(participant.memberId) ?? 0) + shareCents,
        );
      }
    } else if (expense.participants.length > 0) {
      const splits = calculateEqualSplit(
        expense.amount,
        expense.participants.map((p) => p.memberId),
      );
      for (const split of splits) {
        shareByMember.set(
          split.memberId,
          (shareByMember.get(split.memberId) ?? 0) + split.shareCents,
        );
      }
    }
  }

  return members.map((member) => {
    const paidCents = paidByMember.get(member.id) ?? 0;
    const shareCents = shareByMember.get(member.id) ?? 0;
    const netCents = paidCents - shareCents;

    let status: MemberBalance['status'] = 'settled';
    if (netCents > 0) status = 'owed';
    else if (netCents < 0) status = 'owes';

    return {
      memberId: member.id,
      name: member.name,
      email: member.email ?? null,
      avatarColor: member.avatarColor,
      totalPaid: fromCents(paidCents),
      totalShare: fromCents(shareCents),
      netBalance: fromCents(netCents),
      paidCents,
      shareCents,
      netCents,
      status,
    };
  });
}

/**
 * Logic 2 - Simplified settlement.
 * Matches net debtors directly with net creditors using a greedy two-pointer algorithm.
 * Zero-net intermediaries (e.g., Rahul -> Amit 500, Amit -> Rohit 500 => Amit net = 0)
 * are automatically eliminated so Rahul pays Rohit 500 directly.
 */
export function simplifySettlements(balances: MemberBalance[]): SimplifiedSettlement[] {
  const creditors = balances
    .filter((b) => b.netCents > 0)
    .map((b) => ({
      memberId: b.memberId,
      name: b.name,
      avatarColor: b.avatarColor,
      remainingCents: b.netCents,
    }))
    .sort((a, b) => b.remainingCents - a.remainingCents || a.name.localeCompare(b.name));

  const debtors = balances
    .filter((b) => b.netCents < 0)
    .map((b) => ({
      memberId: b.memberId,
      name: b.name,
      avatarColor: b.avatarColor,
      remainingCents: Math.abs(b.netCents),
    }))
    .sort((a, b) => b.remainingCents - a.remainingCents || a.name.localeCompare(b.name));

  const settlements: SimplifiedSettlement[] = [];
  let debtorIdx = 0;
  let creditorIdx = 0;

  while (debtorIdx < debtors.length && creditorIdx < creditors.length) {
    const debtor = debtors[debtorIdx];
    const creditor = creditors[creditorIdx];
    const transferCents = Math.min(debtor.remainingCents, creditor.remainingCents);

    if (transferCents > 0) {
      settlements.push({
        fromMemberId: debtor.memberId,
        fromMemberName: debtor.name,
        fromAvatarColor: debtor.avatarColor,
        toMemberId: creditor.memberId,
        toMemberName: creditor.name,
        toAvatarColor: creditor.avatarColor,
        amount: fromCents(transferCents),
        amountCents: transferCents,
      });
    }

    debtor.remainingCents -= transferCents;
    creditor.remainingCents -= transferCents;

    if (debtor.remainingCents === 0) debtorIdx += 1;
    if (creditor.remainingCents === 0) creditorIdx += 1;
  }

  return settlements;
}
