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

export interface ExpenseParticipant {
  memberId: string;
  name: string;
  avatarColor: string;
  shareAmount: number;
}

export interface Expense {
  id: string;
  userId: string;
  title: string;
  amount: number;
  category: string;
  expenseDate: string;
  paidById: string;
  paidBy: {
    id: string;
    name: string;
    avatarColor: string;
  };
  notes?: string | null;
  participants: ExpenseParticipant[];
  participantCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSplitInputDTO {
  memberId: string;
  shareAmount: number;
}

export interface ExpensePayloadDTO {
  title: string;
  amount: number;
  category: string;
  expenseDate: string;
  paidById: string;
  participantIds: string[];
  splits?: ExpenseSplitInputDTO[];
  notes?: string | null;
}

export interface ExpenseListQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  paidById?: string;
  sortBy?: 'expenseDate' | 'amount' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ExpenseListResponse {
  items: Expense[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
