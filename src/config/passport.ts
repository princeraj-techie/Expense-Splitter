import { Strategy as JwtStrategy, ExtractJwt, StrategyOptions } from 'passport-jwt';
import config from './config';
import prisma from './prisma';
import { tokenTypes } from './tokens';
import { validateSession } from '../modules/auth/auth.service';
import { getMessage } from '../common/utils/messages';

const jwtOptions: StrategyOptions = {
  secretOrKey: config.jwt.secret,
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
};

const jwtVerify = async (
  payload: { type: string; sub: string; sessionToken?: string },
  done: (error: Error | null, user?: unknown, info?: object) => void,
) => {
  try {
    if (payload.type !== tokenTypes.ACCESS) {
      return done(null, false, { message: 'Invalid token type' });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return done(null, false);
    }

    if (!user.isActive) {
      return done(null, false, { message: getMessage('auth.ACCOUNT_INACTIVE') });
    }

    if (payload.sessionToken) {
      const isSessionValid = await validateSession(payload.sessionToken);
      if (!isSessionValid) {
        return done(null, false, { message: getMessage('auth.SESSION_EXPIRED') });
      }
      return done(null, { ...user, sessionToken: payload.sessionToken });
    }

    return done(null, user);
  } catch (error) {
    return done(error as Error, false);
  }
};

export const jwtStrategy = new JwtStrategy(jwtOptions, jwtVerify);
