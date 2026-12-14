import httpStatus from 'http-status';
import passport from 'passport';
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { AuthenticatedUser } from '../types/express';

const verifyCallback =
  (req: Request, resolve: (value?: unknown) => void, reject: (reason?: unknown) => void) =>
  async (err: Error | null, user: AuthenticatedUser | false, info: unknown) => {
    if (err || info || !user) {
      return reject(new ApiError(httpStatus.UNAUTHORIZED, 'general.AUTHENTICATE'));
    }
    req.user = user;
    resolve();
  };

const auth = () => async (req: Request, res: Response, next: NextFunction) => {
  return new Promise((resolve, reject) => {
    passport.authenticate('jwt', { session: false }, verifyCallback(req, resolve, reject))(
      req,
      res,
      next,
    );
  })
    .then(() => next())
    .catch((err) => next(err));
};

export default auth;
