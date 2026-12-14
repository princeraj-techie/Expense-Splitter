export interface MemberBalance {
  memberId: string;
  name: string;
  email: string | null;
  avatarColor: string;
  totalPaid: number;
  totalShare: number;
  netBalance: number;
  status: 'owed' | 'owes' | 'settled';
}

export interface SimplifiedSettlement {
  fromMemberId: string;
  fromMemberName: string;
  fromAvatarColor: string;
  toMemberId: string;
  toMemberName: string;
  toAvatarColor: string;
  amount: number;
}

export interface CategoryBreakdownItem {
  category: string;
  totalAmount: number;
  count: number;
  percentage: number;
}

export interface DashboardSummaryResponse {
  summary: {
    totalExpenseAmount: number;
    expenseCount: number;
    memberCount: number;
    averageExpense: number;
    settlementCount: number;
  };
  balances: MemberBalance[];
  settlements: SimplifiedSettlement[];
  categoryBreakdown: CategoryBreakdownItem[];
  recentExpenses: Array<{
    id: string;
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
    participantCount: number;
  }>;
}
