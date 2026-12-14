import httpStatus from 'http-status';
import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { ApiError } from '../../common/utils/ApiError';
import { cacheService } from '../../common/cache/cache.service';
import { calculateEqualSplit, fromCents, toCents } from '../settlement/settlement.calculator';

export interface ExpenseSplitInput {
  memberId: string;
  shareAmount: number;
}

export interface ExpensePayload {
  title: string;
  amount: number;
  category: string;
  expenseDate: Date | string;
  paidById: string;
  participantIds: string[];
  splits?: ExpenseSplitInput[];
  notes?: string | null;
}

export interface ListExpensesQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  paidById?: string;
  startDate?: Date | string;
  endDate?: Date | string;
  sortBy?: 'expenseDate' | 'amount' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

const expenseInclude = {
  paidBy: {
    select: {
      id: true,
      name: true,
      avatarColor: true,
    },
  },
  participants: {
    include: {
      member: {
        select: {
          id: true,
          name: true,
          avatarColor: true,
        },
      },
    },
    orderBy: {
      member: {
        name: 'asc' as const,
      },
    },
  },
} satisfies Prisma.ExpenseInclude;

type ExpenseWithRelations = Prisma.ExpenseGetPayload<{ include: typeof expenseInclude }>;

function serializeExpense(expense: ExpenseWithRelations) {
  return {
    id: expense.id,
    userId: expense.userId,
    title: expense.title,
    amount: Number(expense.amount),
    category: expense.category,
    expenseDate: expense.expenseDate.toISOString().split('T')[0],
    paidById: expense.paidById,
    paidBy: expense.paidBy,
    notes: expense.notes,
    participants: expense.participants.map((p) => ({
      memberId: p.memberId,
      name: p.member.name,
      avatarColor: p.member.avatarColor,
      shareAmount: Number(p.shareAmount),
    })),
    participantCount: expense.participants.length,
    createdAt: expense.createdAt,
    updatedAt: expense.updatedAt,
  };
}

async function validateExpenseMembersOwnership(
  userId: string,
  paidById: string,
  participantIds: string[],
) {
  const uniqueParticipantIds = Array.from(new Set(participantIds));
  if (uniqueParticipantIds.length === 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.MIN_PARTICIPANTS');
  }
  if (uniqueParticipantIds.length !== participantIds.length) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.DUPLICATE_PARTICIPANTS');
  }

  const allNeededMemberIds = Array.from(new Set([paidById, ...uniqueParticipantIds]));
  const ownedMembers = await prisma.member.findMany({
    where: {
      userId,
      id: { in: allNeededMemberIds },
    },
    select: { id: true },
  });

  const ownedIdSet = new Set(ownedMembers.map((m) => m.id));
  if (!ownedIdSet.has(paidById)) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.INVALID_PAYER');
  }

  const allParticipantsValid = uniqueParticipantIds.every((id) => ownedIdSet.has(id));
  if (!allParticipantsValid) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.INVALID_PARTICIPANTS');
  }
}

function normalizeDateOnly(value: Date | string): Date {
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.INVALID_DATE');
  }
  const isoDate = parsed.toISOString().split('T')[0];
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export const listExpenses = async (userId: string, query: ListExpensesQuery) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const sortBy = query.sortBy || 'expenseDate';
  const sortOrder = query.sortOrder || 'desc';

  const cacheScope = `expenses:${JSON.stringify({
    page,
    limit,
    search: query.search || '',
    category: query.category || '',
    paidById: query.paidById || '',
    startDate: query.startDate ? String(query.startDate) : '',
    endDate: query.endDate ? String(query.endDate) : '',
    sortBy,
    sortOrder,
  })}`;

  return cacheService.getOrSet(userId, cacheScope, async () => {
    const where: Prisma.ExpenseWhereInput = { userId };

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { notes: { contains: term, mode: 'insensitive' } },
        { category: { contains: term, mode: 'insensitive' } },
      ];
    }

    if (query.category && query.category.trim()) {
      where.category = query.category.trim();
    }

    if (query.paidById && query.paidById.trim()) {
      where.paidById = query.paidById.trim();
    }

    if (query.startDate || query.endDate) {
      where.expenseDate = {
        ...(query.startDate ? { gte: normalizeDateOnly(query.startDate) } : {}),
        ...(query.endDate ? { lte: normalizeDateOnly(query.endDate) } : {}),
      };
    }

    const orderBy: Prisma.ExpenseOrderByWithRelationInput[] = [
      { [sortBy]: sortOrder },
      { createdAt: 'desc' },
    ];

    const [total, rows] = await Promise.all([
      prisma.expense.count({ where }),
      prisma.expense.findMany({
        where,
        include: expenseInclude,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: rows.map(serializeExpense),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  });
};

export const getExpenseById = async (userId: string, expenseId: string) => {
  const expense = await prisma.expense.findFirst({
    where: { id: expenseId, userId },
    include: expenseInclude,
  });

  if (!expense) {
    throw new ApiError(httpStatus.NOT_FOUND, 'expense.NOT_FOUND');
  }

  return serializeExpense(expense);
};

function resolveExpenseSplits(
  amountCents: number,
  participantIds: string[],
  customSplits?: ExpenseSplitInput[],
) {
  if (!customSplits || customSplits.length === 0) {
    return calculateEqualSplit(amountCents / 100, participantIds);
  }

  const participantSet = new Set(participantIds);
  const splitMemberSet = new Set(customSplits.map((s) => s.memberId));

  if (
    splitMemberSet.size !== customSplits.length ||
    splitMemberSet.size !== participantSet.size ||
    !customSplits.every((s) => participantSet.has(s.memberId))
  ) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.SPLIT_PARTICIPANTS_MISMATCH');
  }

  let sumCents = 0;
  const resolved = customSplits.map((split) => {
    const shareCents = toCents(split.shareAmount);
    if (shareCents < 0) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'expense.INVALID_SPLIT_AMOUNT');
    }
    sumCents += shareCents;
    return {
      memberId: split.memberId,
      shareCents,
      shareAmount: fromCents(shareCents),
    };
  });

  if (sumCents !== amountCents) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.SPLIT_SUM_MISMATCH');
  }

  return resolved;
}

export const createExpense = async (userId: string, payload: ExpensePayload) => {
  const amountCents = toCents(payload.amount);
  if (amountCents <= 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.INVALID_AMOUNT');
  }

  const expenseDate = normalizeDateOnly(payload.expenseDate);
  await validateExpenseMembersOwnership(userId, payload.paidById, payload.participantIds);

  const splits = resolveExpenseSplits(amountCents, payload.participantIds, payload.splits);

  const created = await prisma.$transaction(async (tx) => {
    return tx.expense.create({
      data: {
        userId,
        title: payload.title.trim(),
        amount: new Prisma.Decimal((amountCents / 100).toFixed(2)),
        category: payload.category.trim(),
        expenseDate,
        paidById: payload.paidById,
        notes: payload.notes ? payload.notes.trim() : null,
        participants: {
          create: splits.map((split) => ({
            memberId: split.memberId,
            shareAmount: new Prisma.Decimal(split.shareAmount.toFixed(2)),
          })),
        },
      },
      include: expenseInclude,
    });
  });

  await cacheService.invalidateUserCache(userId);
  return serializeExpense(created);
};

export const updateExpense = async (
  userId: string,
  expenseId: string,
  payload: ExpensePayload,
) => {
  const existing = await prisma.expense.findFirst({
    where: { id: expenseId, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, 'expense.NOT_FOUND');
  }

  const amountCents = toCents(payload.amount);
  if (amountCents <= 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'expense.INVALID_AMOUNT');
  }

  const expenseDate = normalizeDateOnly(payload.expenseDate);
  await validateExpenseMembersOwnership(userId, payload.paidById, payload.participantIds);

  const splits = resolveExpenseSplits(amountCents, payload.participantIds, payload.splits);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.expenseMember.deleteMany({
      where: { expenseId },
    });

    return tx.expense.update({
      where: { id: expenseId },
      data: {
        title: payload.title.trim(),
        amount: new Prisma.Decimal((amountCents / 100).toFixed(2)),
        category: payload.category.trim(),
        expenseDate,
        paidById: payload.paidById,
        notes: payload.notes ? payload.notes.trim() : null,
        participants: {
          create: splits.map((split) => ({
            memberId: split.memberId,
            shareAmount: new Prisma.Decimal(split.shareAmount.toFixed(2)),
          })),
        },
      },
      include: expenseInclude,
    });
  });

  await cacheService.invalidateUserCache(userId);
  return serializeExpense(updated);
};

export const deleteExpense = async (userId: string, expenseId: string) => {
  const existing = await prisma.expense.findFirst({
    where: { id: expenseId, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ApiError(httpStatus.NOT_FOUND, 'expense.NOT_FOUND');
  }

  await prisma.$transaction(async (tx) => {
    await tx.expense.delete({
      where: { id: expenseId },
    });
  });

  await cacheService.invalidateUserCache(userId);
};
