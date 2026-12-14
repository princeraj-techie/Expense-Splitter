import httpStatus from 'http-status';
import prisma from '../../config/prisma';
import { ApiError } from '../../common/utils/ApiError';
import { cacheService } from '../../common/cache/cache.service';

const AVATAR_PALETTE = [
  '#4F46E5',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
  '#F97316',
];

const pickAvatarColor = (seed: string) => {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
};

export const listMembers = async (userId: string) => {
  return cacheService.getOrSet(userId, 'members:list', async () => {
    const members = await prisma.member.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            paidExpenses: true,
            expenseShares: true,
          },
        },
      },
    });

    return members.map((member) => ({
      id: member.id,
      userId: member.userId,
      name: member.name,
      email: member.email,
      avatarColor: member.avatarColor,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
      paidExpenseCount: member._count.paidExpenses,
      participatedExpenseCount: member._count.expenseShares,
      isLinkedToExpense: member._count.paidExpenses > 0 || member._count.expenseShares > 0,
    }));
  });
};

export const createMember = async (
  userId: string,
  payload: { name: string; email?: string | null; avatarColor?: string },
) => {
  const trimmedName = payload.name.trim();
  const normalizedEmail = payload.email ? payload.email.trim().toLowerCase() : null;

  const existing = await prisma.member.findFirst({
    where: {
      userId,
      name: { equals: trimmedName, mode: 'insensitive' },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, 'member.NAME_TAKEN');
  }

  const member = await prisma.member.create({
    data: {
      userId,
      name: trimmedName,
      email: normalizedEmail,
      avatarColor: payload.avatarColor || pickAvatarColor(trimmedName),
    },
  });

  await cacheService.invalidateUserCache(userId);
  return {
    ...member,
    paidExpenseCount: 0,
    participatedExpenseCount: 0,
    isLinkedToExpense: false,
  };
};

export const updateMember = async (
  userId: string,
  memberId: string,
  payload: { name?: string; email?: string | null; avatarColor?: string },
) => {
  const existingMember = await prisma.member.findFirst({
    where: { id: memberId, userId },
  });

  if (!existingMember) {
    throw new ApiError(httpStatus.NOT_FOUND, 'member.NOT_FOUND');
  }

  const nextName = payload.name !== undefined ? payload.name.trim() : existingMember.name;

  if (payload.name !== undefined) {
    const duplicate = await prisma.member.findFirst({
      where: {
        userId,
        id: { not: memberId },
        name: { equals: nextName, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ApiError(httpStatus.CONFLICT, 'member.NAME_TAKEN');
    }
  }

  const updated = await prisma.member.update({
    where: { id: memberId },
    data: {
      name: nextName,
      email:
        payload.email !== undefined
          ? payload.email
            ? payload.email.trim().toLowerCase()
            : null
          : existingMember.email,
      avatarColor: payload.avatarColor ?? existingMember.avatarColor,
    },
    include: {
      _count: {
        select: {
          paidExpenses: true,
          expenseShares: true,
        },
      },
    },
  });

  await cacheService.invalidateUserCache(userId);

  return {
    id: updated.id,
    userId: updated.userId,
    name: updated.name,
    email: updated.email,
    avatarColor: updated.avatarColor,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
    paidExpenseCount: updated._count.paidExpenses,
    participatedExpenseCount: updated._count.expenseShares,
    isLinkedToExpense: updated._count.paidExpenses > 0 || updated._count.expenseShares > 0,
  };
};

export const deleteMember = async (userId: string, memberId: string) => {
  const member = await prisma.member.findFirst({
    where: { id: memberId, userId },
    include: {
      _count: {
        select: {
          paidExpenses: true,
          expenseShares: true,
        },
      },
    },
  });

  if (!member) {
    throw new ApiError(httpStatus.NOT_FOUND, 'member.NOT_FOUND');
  }

  if (member._count.paidExpenses > 0 || member._count.expenseShares > 0) {
    throw new ApiError(httpStatus.CONFLICT, 'member.LINKED_TO_EXPENSE');
  }

  await prisma.member.delete({
    where: { id: memberId },
  });

  await cacheService.invalidateUserCache(userId);
};
