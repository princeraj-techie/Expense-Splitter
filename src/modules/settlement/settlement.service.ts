import prisma from '../../config/prisma';
import { cacheService } from '../../common/cache/cache.service';
import {
  computeMemberBalances,
  fromCents,
  simplifySettlements,
  toCents,
} from './settlement.calculator';

export const getDashboardSummary = async (userId: string) => {
  return cacheService.getOrSet(userId, 'dashboard:summary', async () => {
    const [members, expenses] = await Promise.all([
      prisma.member.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          email: true,
          avatarColor: true,
        },
      }),
      prisma.expense.findMany({
        where: { userId },
        orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          paidBy: {
            select: {
              id: true,
              name: true,
              avatarColor: true,
            },
          },
          participants: {
            select: {
              memberId: true,
              shareAmount: true,
              member: {
                select: {
                  id: true,
                  name: true,
                  avatarColor: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const normalizedExpenses = expenses.map((expense) => ({
      id: expense.id,
      amount: Number(expense.amount),
      paidById: expense.paidById,
      participants: expense.participants.map((p) => ({
        memberId: p.memberId,
        shareAmount: Number(p.shareAmount),
      })),
    }));

    const balances = computeMemberBalances(members, normalizedExpenses);
    const settlements = simplifySettlements(balances);

    let totalExpenseCents = 0;
    const categoryTotals = new Map<string, { totalCents: number; count: number }>();

    for (const expense of expenses) {
      const cents = toCents(Number(expense.amount));
      totalExpenseCents += cents;

      const existing = categoryTotals.get(expense.category) ?? { totalCents: 0, count: 0 };
      existing.totalCents += cents;
      existing.count += 1;
      categoryTotals.set(expense.category, existing);
    }

    const categoryBreakdown = Array.from(categoryTotals.entries())
      .map(([category, stats]) => ({
        category,
        totalAmount: fromCents(stats.totalCents),
        count: stats.count,
        percentage:
          totalExpenseCents > 0
            ? Number(((stats.totalCents / totalExpenseCents) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    const recentExpenses = expenses.slice(0, 5).map((expense) => ({
      id: expense.id,
      title: expense.title,
      amount: Number(expense.amount),
      category: expense.category,
      expenseDate: expense.expenseDate.toISOString().split('T')[0],
      paidById: expense.paidById,
      paidBy: expense.paidBy,
      participantCount: expense.participants.length,
      participants: expense.participants.map((p) => ({
        memberId: p.memberId,
        name: p.member.name,
        avatarColor: p.member.avatarColor,
        shareAmount: Number(p.shareAmount),
      })),
    }));

    const expenseCount = expenses.length;
    const averageExpense =
      expenseCount > 0 ? fromCents(Math.round(totalExpenseCents / expenseCount)) : 0;

    return {
      summary: {
        totalExpenseAmount: fromCents(totalExpenseCents),
        expenseCount,
        memberCount: members.length,
        averageExpense,
        settlementCount: settlements.length,
      },
      balances,
      settlements,
      categoryBreakdown,
      recentExpenses,
    };
  });
};

export const getBalances = async (userId: string) => {
  const { data, cacheStatus } = await getDashboardSummary(userId);
  return {
    data: {
      summary: data.summary,
      balances: data.balances,
    },
    cacheStatus,
  };
};

export const getSettlements = async (userId: string) => {
  const { data, cacheStatus } = await getDashboardSummary(userId);
  return {
    data: {
      settlements: data.settlements,
      totalTransfers: data.settlements.length,
    },
    cacheStatus,
  };
};
