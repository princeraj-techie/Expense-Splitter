import httpStatus from 'http-status';
import bcrypt from 'bcryptjs';
import moment from 'moment';
import crypto from 'crypto';
import { Request } from 'express';
import { TokenType } from '@prisma/client';
import prisma from '../../config/prisma';
import config from '../../config/config';
import { ApiError } from '../../common/utils/ApiError';
import { getUserById, getUserWithPasswordByEmail } from '../user/user.service';
import { generateAuthTokens, verifyToken } from '../token';

export const loginUserWithEmailAndPassword = async (email: string, password: string) => {
  const user = await getUserWithPasswordByEmail(email);

  if (!user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'auth.INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'auth.INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new ApiError(httpStatus.FORBIDDEN, 'auth.ACCOUNT_INACTIVE');
  }

  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
};

export const generateSessionToken = () => crypto.randomUUID();

export const createSession = async (userId: string, sessionToken: string, req: Request) => {
  const userAgent = req.headers['user-agent'] || 'Unknown';
  const ipAddress = req.ip || req.socket.remoteAddress || 'Unknown';

  let platform = 'Unknown';
  if (userAgent.includes('Mobile')) platform = 'Mobile';
  else if (userAgent.includes('Tablet')) platform = 'Tablet';
  else if (
    userAgent.includes('Windows') ||
    userAgent.includes('Mac') ||
    userAgent.includes('Linux')
  ) {
    platform = 'Desktop';
  }

  const expirationMinutes = parseInt(String(config.jwt.accessExpirationMinutes), 10) || 60;
  const expiresAt = moment().add(expirationMinutes, 'minutes').toDate();

  return prisma.session.create({
    data: {
      userId,
      sessionToken,
      userAgent: userAgent.slice(0, 512),
      ipAddress: ipAddress.slice(0, 64),
      platform,
      expiresAt,
      isActive: true,
      lastActivity: new Date(),
    },
  });
};

export const validateSession = async (sessionToken: string) => {
  const session = await prisma.session.findFirst({
    where: {
      sessionToken,
      isActive: true,
      expiresAt: { gt: new Date() },
    },
  });

  if (!session) return false;

  // Throttle session sliding-window updates to at most once per minute
  const msSinceLastUpdate = Date.now() - session.lastActivity.getTime();
  if (msSinceLastUpdate > 60_000) {
    const expirationMinutes = parseInt(String(config.jwt.accessExpirationMinutes), 10) || 60;
    const newExpiresAt = moment().add(expirationMinutes, 'minutes').toDate();

    await prisma.session.update({
      where: { id: session.id },
      data: {
        lastActivity: new Date(),
        expiresAt: newExpiresAt,
      },
    });
  }

  return true;
};

export const logoutSession = async (sessionToken: string) => {
  const session = await prisma.session.findFirst({
    where: { sessionToken, isActive: true },
  });

  if (session) {
    await prisma.$transaction([
      prisma.session.update({
        where: { id: session.id },
        data: { isActive: false },
      }),
      prisma.token.updateMany({
        where: { userId: session.userId, type: TokenType.REFRESH, blacklisted: false },
        data: { blacklisted: true },
      }),
    ]);
  }

  return session;
};

export const logoutAllSessions = async (userId: string) => {
  await prisma.$transaction([
    prisma.session.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    }),
    prisma.token.updateMany({
      where: { userId, type: TokenType.REFRESH, blacklisted: false },
      data: { blacklisted: true },
    }),
  ]);
  return true;
};

export const refreshAuth = async (refreshToken: string, req: Request) => {
  try {
    const refreshTokenDoc = await verifyToken(refreshToken, TokenType.REFRESH);
    const user = await getUserById(refreshTokenDoc.userId);
    if (!user || !user.isActive) {
      throw new Error('User unavailable');
    }

    await prisma.token.delete({ where: { id: refreshTokenDoc.id } });
    const sessionToken = generateSessionToken();
    await createSession(user.id, sessionToken, req);
    const tokens = await generateAuthTokens(user, sessionToken);

    return { user, tokens, sessionToken };
  } catch {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'general.AUTHENTICATE');
  }
};

export const authService = {
  loginUserWithEmailAndPassword,
  createSession,
  validateSession,
  logoutSession,
  logoutAllSessions,
  refreshAuth,
  generateSessionToken,
};
