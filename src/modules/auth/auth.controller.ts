import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../common/utils/catchAsync';
import { getMessage } from '../../common/utils/messages';
import * as authService from './auth.service';
import * as userService from '../user/user.service';
import { generateAuthTokens } from '../token/token.service';

export const register = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.createUser(req.body);
  const sessionToken = authService.generateSessionToken();
  await authService.createSession(user.id, sessionToken, req);
  const tokens = await generateAuthTokens(user, sessionToken);

  res.status(httpStatus.CREATED).send({
    user,
    tokens,
    sessionToken,
    message: getMessage('auth.REGISTER_SUCCESS'),
  });
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await authService.loginUserWithEmailAndPassword(email, password);

  const sessionToken = authService.generateSessionToken();
  await authService.createSession(user.id, sessionToken, req);
  const tokens = await generateAuthTokens(user, sessionToken);

  res.status(httpStatus.OK).send({
    user,
    tokens,
    sessionToken,
    message: getMessage('auth.LOGIN_SUCCESS'),
  });
});

export const refreshTokens = catchAsync(async (req: Request, res: Response) => {
  const { user, tokens, sessionToken } = await authService.refreshAuth(req.body.refreshToken, req);
  res.status(httpStatus.OK).send({
    message: getMessage('auth.TOKEN_REFRESHED'),
    user,
    tokens,
    sessionToken,
  });
});

export const authMe = catchAsync(async (req: Request, res: Response) => {
  const user = await userService.getUserById(req.user!.id);
  res.status(httpStatus.OK).send({ user });
});

export const logoutHandler = catchAsync(async (req: Request, res: Response) => {
  const sessionToken = req.user?.sessionToken || req.body?.sessionToken;
  if (sessionToken) {
    await authService.logoutSession(sessionToken);
  }
  res.status(httpStatus.OK).send({
    message: getMessage('auth.LOGOUT_SUCCESS'),
  });
});

export const logoutAll = catchAsync(async (req: Request, res: Response) => {
  await authService.logoutAllSessions(req.user!.id);
  res.status(httpStatus.OK).send({
    message: getMessage('auth.LOGOUT_ALL_SUCCESS'),
  });
});
