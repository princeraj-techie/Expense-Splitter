import bcrypt from 'bcryptjs';
import httpStatus from 'http-status';
import prisma from '../../config/prisma';
import { ApiError } from '../../common/utils/ApiError';

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const createUser = async (userBody: {
  name: string;
  email: string;
  password: string;
}) => {
  const normalizedEmail = userBody.email.trim().toLowerCase();
  const normalizedName = userBody.name.trim();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, 'user.EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(userBody.password, 10);

  return prisma.user.create({
    data: {
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
    },
    select: publicUserSelect,
  });
};

export const getUserById = async (id: string) => {
  return prisma.user.findUnique({
    where: { id },
    select: publicUserSelect,
  });
};

export const getUserWithPasswordByEmail = async (email: string) => {
  return prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
};

export const userService = {
  createUser,
  getUserById,
  getUserWithPasswordByEmail,
};
