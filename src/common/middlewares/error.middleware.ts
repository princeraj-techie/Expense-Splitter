import { Prisma } from '@prisma/client';
import httpStatus from 'http-status';
import { Request, Response, NextFunction } from 'express';
import config from '../../config/config';
import logger from '../../config/logger';
import { ApiError } from '../utils/ApiError';
import { getMessage } from '../utils/messages';

export const errorConverter = (err: unknown, _req: Request, _res: Response, next: NextFunction) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    const errObj = (err && typeof err === 'object' ? err : {}) as {
      statusCode?: number;
      message?: string;
      stack?: string;
    };
    let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;
    let message = errObj.message || 'Internal Server Error';

    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2002') {
        statusCode = httpStatus.CONFLICT;
        message = 'A record with this unique value already exists';
      } else if (err.code === 'P2003') {
        statusCode = httpStatus.CONFLICT;
        message = 'Cannot modify or delete record because it is referenced by other records';
      } else if (err.code === 'P2025') {
        statusCode = httpStatus.NOT_FOUND;
        message = 'general.NOT_FOUND';
      } else {
        statusCode = httpStatus.BAD_REQUEST;
      }
    } else if (err instanceof Prisma.PrismaClientValidationError) {
      statusCode = httpStatus.BAD_REQUEST;
      message = 'Invalid request data';
    } else if (typeof errObj.statusCode === 'number') {
      statusCode = errObj.statusCode;
    }

    const fallbackText =
      message || String(httpStatus[statusCode as keyof typeof httpStatus] || 'Error');
    error = new ApiError(statusCode, fallbackText, false, errObj.stack);
  }

  next(error);
};

export const errorHandler = (err: ApiError, _req: Request, res: Response, _next: NextFunction) => {
  let { statusCode, message } = err;
  if (config.env === 'production' && !err.isOperational) {
    statusCode = httpStatus.INTERNAL_SERVER_ERROR;
    message = String(httpStatus[httpStatus.INTERNAL_SERVER_ERROR]);
  }

  const resolvedMessage = getMessage(message);
  res.locals.errorMessage = resolvedMessage;

  const response = {
    code: statusCode,
    message: resolvedMessage,
    ...(config.env === 'development' && { stack: err.stack }),
  };

  if (config.env === 'development') {
    logger.error(err);
  }

  res.status(statusCode).send(response);
};
