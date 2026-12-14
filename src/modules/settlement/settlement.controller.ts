import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../common/utils/catchAsync';
import * as settlementService from './settlement.service';

export const getDashboard = catchAsync(async (req: Request, res: Response) => {
  const { data, cacheStatus } = await settlementService.getDashboardSummary(req.user!.id);
  res.setHeader('X-Cache', cacheStatus);
  res.status(httpStatus.OK).send(data);
});

export const getBalances = catchAsync(async (req: Request, res: Response) => {
  const { data, cacheStatus } = await settlementService.getBalances(req.user!.id);
  res.setHeader('X-Cache', cacheStatus);
  res.status(httpStatus.OK).send(data);
});

export const getSettlements = catchAsync(async (req: Request, res: Response) => {
  const { data, cacheStatus } = await settlementService.getSettlements(req.user!.id);
  res.setHeader('X-Cache', cacheStatus);
  res.status(httpStatus.OK).send(data);
});
