import jwt from 'jsonwebtoken';
import moment, { Moment } from 'moment';
import { TokenType as PrismaTokenType } from '@prisma/client';
import config from '../../config/config';
import prisma from '../../config/prisma';
import { tokenTypes, TokenType } from '../../config/tokens';

export const generateToken = (
  userId: string,
  role: string,
  expires: Moment,
  type: TokenType,
  secret = config.jwt.secret,
  sessionToken: string | null = null,
) => {
  const payload: Record<string, unknown> = {
    sub: userId,
    role,
    iat: moment().unix(),
    exp: expires.unix(),
    type,
  };

  if (sessionToken && type === tokenTypes.ACCESS) {
    payload.sessionToken = sessionToken;
  }

  return jwt.sign(payload, secret);
};

export const saveToken = async (
  token: string,
  userId: string,
  expires: Moment,
  type: PrismaTokenType,
  blacklisted = false,
) => {
  return prisma.token.create({
    data: {
      token,
      userId,
      expires: expires.toDate(),
      type,
      blacklisted,
    },
  });
};

export const verifyToken = async (token: string, type: PrismaTokenType) => {
  const payload = jwt.verify(token, config.jwt.secret) as { sub: string };
  const tokenDoc = await prisma.token.findFirst({
    where: {
      token,
      type,
      userId: payload.sub,
      blacklisted: false,
      expires: { gt: new Date() },
    },
  });
  if (!tokenDoc) {
    throw new Error('Token not found or expired');
  }
  return tokenDoc;
};

export const generateAuthTokens = async (
  user: { id: string; role: string },
  sessionToken: string | null = null,
) => {
  const secret = config.jwt.secret;
  const expirationMinutes = parseInt(String(config.jwt.accessExpirationMinutes), 10) || 60;
  const accessTokenExpires = moment().add(expirationMinutes, 'minutes');
  const accessToken = generateToken(
    user.id,
    user.role,
    accessTokenExpires,
    tokenTypes.ACCESS,
    secret,
    sessionToken,
  );

  const refreshTokenExpires = moment().add(config.jwt.refreshExpirationDays, 'days');
  const refreshToken = generateToken(
    user.id,
    user.role,
    refreshTokenExpires,
    tokenTypes.REFRESH,
    secret,
  );
  await saveToken(refreshToken, user.id, refreshTokenExpires, PrismaTokenType.REFRESH);

  return {
    access: {
      token: accessToken,
      expires: accessTokenExpires.toDate(),
    },
    refresh: {
      token: refreshToken,
      expires: refreshTokenExpires.toDate(),
    },
  };
};

export const tokenService = {
  generateToken,
  saveToken,
  verifyToken,
  generateAuthTokens,
};
