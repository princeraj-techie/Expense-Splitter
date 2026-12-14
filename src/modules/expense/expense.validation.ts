import Joi from 'joi';

export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Travel & Transport',
  'Accommodation & Rent',
  'Utilities & Bills',
  'Entertainment',
  'Shopping',
  'Groceries',
  'Healthcare',
  'Other',
] as const;

const expenseBodyFields = {
  title: Joi.string().trim().min(1).max(200).required().messages({
    'string.empty': 'Expense title is required',
    'string.max': 'Title cannot exceed 200 characters',
  }),
  amount: Joi.number().positive().precision(2).max(999999999.99).required().messages({
    'number.base': 'Amount must be a valid number',
    'number.positive': 'Amount must be greater than zero',
    'any.required': 'Amount is required',
  }),
  category: Joi.string().trim().min(1).max(60).required().messages({
    'string.empty': 'Category is required',
  }),
  expenseDate: Joi.date().iso().required().messages({
    'date.format': 'Please provide a valid expense date (YYYY-MM-DD)',
    'any.required': 'Expense date is required',
  }),
  paidById: Joi.string().uuid().required().messages({
    'string.guid': 'Please select a valid payer',
    'any.required': 'Payer is required',
  }),
  participantIds: Joi.array()
    .items(Joi.string().uuid())
    .min(1)
    .unique()
    .required()
    .messages({
      'array.min': 'Select at least one participant',
      'array.unique': 'Participants must be unique',
      'any.required': 'Participants are required',
    }),
  splits: Joi.array()
    .items(
      Joi.object().keys({
        memberId: Joi.string().uuid().required(),
        shareAmount: Joi.number().min(0).precision(2).max(999999999.99).required(),
      }),
    )
    .min(1)
    .unique('memberId')
    .optional()
    .messages({
      'array.unique': 'Split entries must have unique members',
    }),
  notes: Joi.string().trim().max(500).allow('', null).optional(),
};

export const createExpense = {
  body: Joi.object().keys(expenseBodyFields),
};

export const updateExpense = {
  params: Joi.object().keys({
    expenseId: Joi.string().uuid().required(),
  }),
  body: Joi.object().keys(expenseBodyFields),
};

export const expenseIdParam = {
  params: Joi.object().keys({
    expenseId: Joi.string().uuid().required(),
  }),
};

export const listExpenses = {
  query: Joi.object().keys({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    search: Joi.string().trim().allow('').optional(),
    category: Joi.string().trim().allow('').optional(),
    paidById: Joi.string().uuid().allow('').optional(),
    startDate: Joi.date().iso().allow('').optional(),
    endDate: Joi.date().iso().allow('').optional(),
    sortBy: Joi.string().valid('expenseDate', 'amount', 'createdAt').default('expenseDate'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),
};
