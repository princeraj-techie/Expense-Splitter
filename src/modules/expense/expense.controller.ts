import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../common/utils/catchAsync';
import { getMessage } from '../../common/utils/messages';
import * as expenseService from './expense.service';

export const listExpenses = catchAsync(async (req: Request, res: Response) => {
  const { data, cacheStatus } = await expenseService.listExpenses(
    req.user!.id,
    req.query as unknown as expenseService.ListExpensesQuery,
  );
  res.setHeader('X-Cache', cacheStatus);
  res.status(httpStatus.OK).send(data);
});

export const getExpense = catchAsync(async (req: Request, res: Response) => {
  const expense = await expenseService.getExpenseById(req.user!.id, String(req.params.expenseId));
  res.status(httpStatus.OK).send({ expense });
});

export const createExpense = catchAsync(async (req: Request, res: Response) => {
  const expense = await expenseService.createExpense(req.user!.id, req.body);
  res.status(httpStatus.CREATED).send({
    expense,
    message: getMessage('expense.CREATED'),
  });
});

export const updateExpense = catchAsync(async (req: Request, res: Response) => {
  const expense = await expenseService.updateExpense(
    req.user!.id,
    String(req.params.expenseId),
    req.body,
  );
  res.status(httpStatus.OK).send({
    expense,
    message: getMessage('expense.UPDATED'),
  });
});

export const deleteExpense = catchAsync(async (req: Request, res: Response) => {
  await expenseService.deleteExpense(req.user!.id, String(req.params.expenseId));
  res.status(httpStatus.OK).send({
    message: getMessage('expense.DELETED'),
  });
});
