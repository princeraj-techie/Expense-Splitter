export interface Member {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  avatarColor: string;
  paidExpenseCount: number;
  participatedExpenseCount: number;
  isLinkedToExpense: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMemberDTO {
  name: string;
  email?: string | null;
  avatarColor?: string;
}

export interface UpdateMemberDTO {
  name?: string;
  email?: string | null;
  avatarColor?: string;
}
