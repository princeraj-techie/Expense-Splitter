import express from 'express';
import auth from '../../common/middlewares/auth.middleware';
import validate from '../../common/middlewares/validate.middleware';
import * as expenseValidation from './expense.validation';
import * as expenseController from './expense.controller';

const router = express.Router();

router.use(auth());

router
  .route('/')
  .get(validate(expenseValidation.listExpenses), expenseController.listExpenses)
  .post(validate(expenseValidation.createExpense), expenseController.createExpense);

router
  .route('/:expenseId')
  .get(validate(expenseValidation.expenseIdParam), expenseController.getExpense)
  .put(validate(expenseValidation.updateExpense), expenseController.updateExpense)
  .patch(validate(expenseValidation.updateExpense), expenseController.updateExpense)
  .delete(validate(expenseValidation.expenseIdParam), expenseController.deleteExpense);

export default router;
