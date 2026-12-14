import { EXPENSE_CATEGORIES } from '../modules/expense/expense.validation';

const errorSchema = {
  type: 'object',
  properties: {
    code: { type: 'integer', example: 400 },
    message: { type: 'string', example: 'Validation error' },
  },
  required: ['code', 'message'],
};

const userSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'SplitFlow Master Showcase' },
    email: { type: 'string', format: 'email', example: 'splitflow1@yopmail.com' },
    role: { type: 'string', enum: ['USER', 'ADMIN'], example: 'USER' },
    isActive: { type: 'boolean', example: true },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const tokensSchema = {
  type: 'object',
  properties: {
    access: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        expires: { type: 'string', format: 'date-time' },
      },
    },
    refresh: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        expires: { type: 'string', format: 'date-time' },
      },
    },
  },
};

const memberSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    userId: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Rahul Sharma' },
    email: { type: 'string', format: 'email', nullable: true, example: 'rahul.member@yopmail.com' },
    avatarColor: { type: 'string', example: '#4F46E5' },
    paidExpenseCount: { type: 'integer', example: 3 },
    participatedExpenseCount: { type: 'integer', example: 6 },
    isLinkedToExpense: { type: 'boolean', example: true },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const expenseParticipantSchema = {
  type: 'object',
  properties: {
    memberId: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Rahul Sharma' },
    avatarColor: { type: 'string', example: '#4F46E5' },
    shareAmount: { type: 'number', example: 33.34 },
  },
};

const expenseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    userId: { type: 'string', format: 'uuid' },
    title: { type: 'string', example: 'Goa Dinner' },
    amount: { type: 'number', example: 100 },
    category: { type: 'string', enum: [...EXPENSE_CATEGORIES], example: 'Food & Dining' },
    expenseDate: { type: 'string', format: 'date', example: '2026-12-14' },
    paidById: { type: 'string', format: 'uuid' },
    paidBy: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string', example: 'Rahul Sharma' },
        avatarColor: { type: 'string', example: '#4F46E5' },
      },
    },
    notes: { type: 'string', nullable: true, example: 'Split equally among 3' },
    participants: { type: 'array', items: expenseParticipantSchema },
    participantCount: { type: 'integer', example: 3 },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const memberBalanceSchema = {
  type: 'object',
  properties: {
    memberId: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Rahul Sharma' },
    email: { type: 'string', nullable: true },
    avatarColor: { type: 'string', example: '#4F46E5' },
    totalPaid: { type: 'number', example: 1500 },
    totalShare: { type: 'number', example: 1000 },
    netBalance: { type: 'number', example: 500 },
    paidCents: { type: 'integer', example: 150000 },
    shareCents: { type: 'integer', example: 100000 },
    netCents: { type: 'integer', example: 50000 },
    status: { type: 'string', enum: ['owed', 'owes', 'settled'], example: 'owed' },
  },
};

const settlementSchema = {
  type: 'object',
  properties: {
    fromMemberId: { type: 'string', format: 'uuid' },
    fromMemberName: { type: 'string', example: 'Amit Verma' },
    fromAvatarColor: { type: 'string', example: '#0EA5E9' },
    toMemberId: { type: 'string', format: 'uuid' },
    toMemberName: { type: 'string', example: 'Rahul Sharma' },
    toAvatarColor: { type: 'string', example: '#4F46E5' },
    amount: { type: 'number', example: 500 },
    amountCents: { type: 'integer', example: 50000 },
  },
};

const healthResponse = {
  description: 'Service health status',
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['ok', 'degraded'], example: 'ok' },
          services: {
            type: 'object',
            properties: {
              postgres: { type: 'string', enum: ['up', 'down'], example: 'up' },
              redis: { type: 'string', enum: ['up', 'offline'], example: 'offline' },
            },
          },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
};

const expenseRequestBody = {
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['title', 'amount', 'category', 'expenseDate', 'paidById', 'participantIds'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 200, example: 'Goa Dinner' },
          amount: { type: 'number', exclusiveMinimum: 0, maximum: 999999999.99, example: 100 },
          category: { type: 'string', minLength: 1, maxLength: 60, enum: [...EXPENSE_CATEGORIES], example: 'Food & Dining' },
          expenseDate: { type: 'string', format: 'date', example: '2026-12-14' },
          paidById: { type: 'string', format: 'uuid' },
          participantIds: {
            type: 'array',
            minItems: 1,
            uniqueItems: true,
            items: { type: 'string', format: 'uuid' },
          },
          splits: {
            type: 'array',
            description:
              'Optional custom per-participant share amounts. When omitted, amount is split equally. When provided, must match participantIds and sum to amount.',
            items: {
              type: 'object',
              required: ['memberId', 'shareAmount'],
              properties: {
                memberId: { type: 'string', format: 'uuid' },
                shareAmount: { type: 'number', minimum: 0, example: 600 },
              },
            },
          },
          notes: { type: 'string', maxLength: 500, nullable: true, example: 'Indivisible 3-way split' },
        },
      },
    },
  },
};

const memberUpdateBody = {
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        minProperties: 1,
        properties: {
          name: { type: 'string', minLength: 1, maxLength: 120, example: 'Rahul Verma' },
          email: { type: 'string', format: 'email', nullable: true, example: 'rahul.verma@yopmail.com' },
          avatarColor: { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$', example: '#0EA5E9' },
        },
      },
    },
  },
};

const bearerAuth = [{ bearerAuth: [] }];

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SplitFlow — Expense Splitter API',
    version: '1.0.0',
    description:
      'REST API documentation for the Expense Splitter (Mini Splitwise) backend built with Express, TypeScript, Prisma, PostgreSQL, and optional Redis caching.\n\n' +
      '**Seeded test accounts** (`Password@123`): `splitflow1@yopmail.com` through `splitflow11@yopmail.com` (`splitflow12@yopmail.com` is intentionally inactive).',
  },
  servers: [{ url: '/', description: 'Current server' }],
  tags: [
    { name: 'Health', description: 'Service readiness and dependency checks' },
    { name: 'Auth', description: 'Registration, login, token refresh, and session management' },
    { name: 'Members', description: 'Group member management and linked-expense deletion guards' },
    { name: 'Expenses', description: 'Atomic expense CRUD, dynamic equal splitting, filtering, and pagination' },
    { name: 'Settlements & Dashboard', description: 'Aggregated balances, dashboard analytics, and simplified settlements' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste the `tokens.access.token` returned by `/v1/auth/login` or `/v1/auth/register`.',
      },
    },
    schemas: {
      Error: errorSchema,
      User: userSchema,
      Tokens: tokensSchema,
      Member: memberSchema,
      ExpenseParticipant: expenseParticipantSchema,
      Expense: expenseSchema,
      MemberBalance: memberBalanceSchema,
      Settlement: settlementSchema,
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Root health check',
        responses: { '200': healthResponse, '503': healthResponse },
      },
    },
    '/v1/health': {
      get: {
        tags: ['Health'],
        summary: 'Versioned health check (PostgreSQL & Redis)',
        responses: { '200': healthResponse, '503': healthResponse },
      },
    },
    '/v1/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', minLength: 2, maxLength: 120, example: 'New Tester' },
                  email: { type: 'string', format: 'email', maxLength: 255, example: 'tester@yopmail.com' },
                  password: { type: 'string', minLength: 6, maxLength: 128, example: 'Password@123' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Account created with JWT tokens',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    user: { $ref: '#/components/schemas/User' },
                    tokens: { $ref: '#/components/schemas/Tokens' },
                    sessionToken: { type: 'string' },
                    message: { type: 'string' },
                  },
                },
              },
            },
          },
          '400': { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '409': { description: 'Email already registered', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in with email & password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'splitflow1@yopmail.com' },
                  password: { type: 'string', example: 'Password@123' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Authenticated successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    user: { $ref: '#/components/schemas/User' },
                    tokens: { $ref: '#/components/schemas/Tokens' },
                    sessionToken: { type: 'string' },
                    message: { type: 'string' },
                  },
                },
              },
            },
          },
          '401': { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '403': { description: 'Account inactive', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/auth/refresh-tokens': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and obtain new JWT pair',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Tokens refreshed',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    user: { $ref: '#/components/schemas/User' },
                    tokens: { $ref: '#/components/schemas/Tokens' },
                    sessionToken: { type: 'string' },
                  },
                },
              },
            },
          },
          '401': { description: 'Invalid or expired refresh token', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user',
        security: bearerAuth,
        responses: {
          '200': {
            description: 'Current user profile',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Log out current session',
        security: bearerAuth,
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { sessionToken: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Logged out', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' } } } } } },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/auth/logout-all': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke all active sessions for current user',
        security: bearerAuth,
        responses: {
          '200': { description: 'All sessions revoked', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' } } } } } },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/members': {
      get: {
        tags: ['Members'],
        summary: 'List all members for current user (cached, returns X-Cache header)',
        security: bearerAuth,
        responses: {
          '200': {
            description: 'List of members',
            headers: {
              'X-Cache': { schema: { type: 'string', enum: ['HIT', 'MISS', 'BYPASS'] } },
            },
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    members: { type: 'array', items: { $ref: '#/components/schemas/Member' } },
                    total: { type: 'integer' },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      post: {
        tags: ['Members'],
        summary: 'Create a group member',
        security: bearerAuth,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', minLength: 1, maxLength: 120, example: 'Vikram Singh' },
                  email: { type: 'string', format: 'email', nullable: true, example: 'vikram@yopmail.com' },
                  avatarColor: { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$', example: '#4F46E5' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Member created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    member: { $ref: '#/components/schemas/Member' },
                    message: { type: 'string' },
                  },
                },
              },
            },
          },
          '400': { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '409': { description: 'Duplicate member name', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/members/{memberId}': {
      put: {
        tags: ['Members'],
        summary: 'Update a member (PUT)',
        security: bearerAuth,
        parameters: [{ name: 'memberId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: memberUpdateBody,
        responses: {
          '200': { description: 'Member updated', content: { 'application/json': { schema: { type: 'object', properties: { member: { $ref: '#/components/schemas/Member' }, message: { type: 'string' } } } } } },
          '404': { description: 'Member not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '409': { description: 'Duplicate member name', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      patch: {
        tags: ['Members'],
        summary: 'Update a member (PATCH)',
        security: bearerAuth,
        parameters: [{ name: 'memberId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: memberUpdateBody,
        responses: {
          '200': { description: 'Member updated', content: { 'application/json': { schema: { type: 'object', properties: { member: { $ref: '#/components/schemas/Member' }, message: { type: 'string' } } } } } },
          '404': { description: 'Member not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '409': { description: 'Duplicate member name', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      delete: {
        tags: ['Members'],
        summary: 'Delete an unlinked member',
        security: bearerAuth,
        parameters: [{ name: 'memberId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Member deleted', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' } } } } } },
          '404': { description: 'Member not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '409': { description: 'Member is linked to an expense', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/expenses': {
      get: {
        tags: ['Expenses'],
        summary: 'List expenses with pagination, search, filters, and sorting',
        security: bearerAuth,
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string', enum: [...EXPENSE_CATEGORIES] } },
          { name: 'paidById', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['expenseDate', 'amount', 'createdAt'], default: 'expenseDate' } },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
        ],
        responses: {
          '200': {
            description: 'Paginated expense list',
            headers: {
              'X-Cache': { schema: { type: 'string', enum: ['HIT', 'MISS', 'BYPASS'] } },
            },
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/Expense' } },
                    pagination: {
                      type: 'object',
                      properties: {
                        page: { type: 'integer' },
                        limit: { type: 'integer' },
                        total: { type: 'integer' },
                        totalPages: { type: 'integer' },
                      },
                    },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      post: {
        tags: ['Expenses'],
        summary: 'Create an expense and compute equal split shares atomically',
        security: bearerAuth,
        requestBody: expenseRequestBody,
        responses: {
          '201': {
            description: 'Expense created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    expense: { $ref: '#/components/schemas/Expense' },
                    message: { type: 'string' },
                  },
                },
              },
            },
          },
          '400': { description: 'Validation or ownership error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/expenses/{expenseId}': {
      get: {
        tags: ['Expenses'],
        summary: 'Get a single expense by ID',
        security: bearerAuth,
        parameters: [{ name: 'expenseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Expense details', content: { 'application/json': { schema: { type: 'object', properties: { expense: { $ref: '#/components/schemas/Expense' } } } } } },
          '404': { description: 'Expense not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      put: {
        tags: ['Expenses'],
        summary: 'Update an expense and recalculate splits (PUT)',
        security: bearerAuth,
        parameters: [{ name: 'expenseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: expenseRequestBody,
        responses: {
          '200': { description: 'Expense updated', content: { 'application/json': { schema: { type: 'object', properties: { expense: { $ref: '#/components/schemas/Expense' }, message: { type: 'string' } } } } } },
          '400': { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '404': { description: 'Expense not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      patch: {
        tags: ['Expenses'],
        summary: 'Update an expense and recalculate splits (PATCH)',
        security: bearerAuth,
        parameters: [{ name: 'expenseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: expenseRequestBody,
        responses: {
          '200': { description: 'Expense updated', content: { 'application/json': { schema: { type: 'object', properties: { expense: { $ref: '#/components/schemas/Expense' }, message: { type: 'string' } } } } } },
          '400': { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '404': { description: 'Expense not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      delete: {
        tags: ['Expenses'],
        summary: 'Delete an expense and recalculate balances',
        security: bearerAuth,
        parameters: [{ name: 'expenseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Expense deleted', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' } } } } } },
          '404': { description: 'Expense not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/dashboard': {
      get: {
        tags: ['Settlements & Dashboard'],
        summary: 'Get dashboard summary, balances, simplified settlements, category breakdown, and recent expenses',
        security: bearerAuth,
        responses: {
          '200': {
            description: 'Dashboard payload',
            headers: {
              'X-Cache': { schema: { type: 'string', enum: ['HIT', 'MISS', 'BYPASS'] } },
            },
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    summary: {
                      type: 'object',
                      properties: {
                        totalExpenseAmount: { type: 'number' },
                        expenseCount: { type: 'integer' },
                        memberCount: { type: 'integer' },
                        averageExpense: { type: 'number' },
                        settlementCount: { type: 'integer' },
                      },
                    },
                    balances: { type: 'array', items: { $ref: '#/components/schemas/MemberBalance' } },
                    settlements: { type: 'array', items: { $ref: '#/components/schemas/Settlement' } },
                    categoryBreakdown: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          category: { type: 'string' },
                          totalAmount: { type: 'number' },
                          count: { type: 'integer' },
                          percentage: { type: 'number' },
                        },
                      },
                    },
                    recentExpenses: { type: 'array', items: { $ref: '#/components/schemas/Expense' } },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/balances': {
      get: {
        tags: ['Settlements & Dashboard'],
        summary: 'Get per-member paid, share, and net balances',
        security: bearerAuth,
        responses: {
          '200': {
            description: 'Balances payload',
            headers: {
              'X-Cache': { schema: { type: 'string', enum: ['HIT', 'MISS', 'BYPASS'] } },
            },
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    summary: { type: 'object' },
                    balances: { type: 'array', items: { $ref: '#/components/schemas/MemberBalance' } },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/v1/settlements': {
      get: {
        tags: ['Settlements & Dashboard'],
        summary: 'Get simplified minimum-transfer settlement suggestions',
        security: bearerAuth,
        responses: {
          '200': {
            description: 'Settlements payload',
            headers: {
              'X-Cache': { schema: { type: 'string', enum: ['HIT', 'MISS', 'BYPASS'] } },
            },
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    settlements: { type: 'array', items: { $ref: '#/components/schemas/Settlement' } },
                    totalTransfers: { type: 'integer' },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
  },
};
