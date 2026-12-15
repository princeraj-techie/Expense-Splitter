import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient, Role } from '@prisma/client';
import {
  calculateEqualSplit,
  computeMemberBalances,
  simplifySettlements,
  toCents,
} from '../src/modules/settlement/settlement.calculator';
import { EXPENSE_CATEGORIES } from '../src/modules/expense/expense.validation';

const prisma = new PrismaClient();

const DEFAULT_PASSWORD = 'Password@123';

interface SeedMemberDef {
  key: string;
  name: string;
  email?: string | null;
  avatarColor?: string;
}

interface SeedExpenseDef {
  title: string;
  amount: number;
  category: (typeof EXPENSE_CATEGORIES)[number];
  expenseDate: string; // YYYY-MM-DD
  paidByKey: string;
  participantKeys: string[];
  notes?: string | null;
}

interface SeedUserScenario {
  email: string;
  name: string;
  role?: Role;
  isActive?: boolean;
  scenarioLabel: string;
  members: SeedMemberDef[];
  expenses: SeedExpenseDef[];
}

const longText = (prefix: string, targetLength: number) =>
  (prefix + ' ' + 'SplitFlow edge-case verification note. '.repeat(20)).slice(0, targetLength).trim();

const scenarios: SeedUserScenario[] = [
  {
    email: 'splitflow1@yopmail.com',
    name: 'SplitFlow Master Showcase',
    scenarioLabel:
      'All-in-one master showcase: indivisible cents, payer excluded, self-only, zero-net intermediary, unlinked member, all 9 categories, pagination (>10)',
    members: [
      { key: 'rahul', name: 'Rahul Sharma', email: 'rahul.member@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'amit', name: 'Amit Verma', email: 'amit.member@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'rohit', name: 'Rohit Nair', email: 'rohit.member@yopmail.com', avatarColor: '#10B981' },
      { key: 'priya', name: 'Priya Patel', email: null, avatarColor: '#F59E0B' },
      { key: 'neha', name: 'Neha Iyer', email: 'neha.member@yopmail.com', avatarColor: '#EC4899' },
      { key: 'karan', name: 'Karan Mehta', email: 'karan.member@yopmail.com', avatarColor: '#8B5CF6' },
      { key: 'spare', name: 'Spare Unlinked Member', email: null, avatarColor: '#14B8A6' },
    ],
    expenses: [
      {
        title: 'Indivisible 100 INR 3-way Coffee Split (33.34 / 33.33 / 33.33)',
        amount: 100,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidByKey: 'rahul',
        participantKeys: ['rahul', 'amit', 'rohit'],
        notes: 'Tests remainder cent distribution (10000 cents / 3)',
      },
      {
        title: 'Sub-Rupee Indivisible 0.05 Split Across 3 Members',
        amount: 0.05,
        category: 'Other',
        expenseDate: '2026-12-13',
        paidByKey: 'amit',
        participantKeys: ['rahul', 'amit', 'rohit'],
        notes: '0.05 split 3 ways -> 0.02 + 0.02 + 0.01',
      },
      {
        title: 'Minimum 0.01 Single-Participant Expense',
        amount: 0.01,
        category: 'Utilities & Bills',
        expenseDate: '2026-12-12',
        paidByKey: 'priya',
        participantKeys: ['priya'],
        notes: 'Minimum allowed positive amount (1 cent/paisa)',
      },
      {
        title: 'Paid On Behalf Of Others (Payer Excluded From Participants)',
        amount: 1200,
        category: 'Accommodation & Rent',
        expenseDate: '2026-12-11',
        paidByKey: 'karan',
        participantKeys: ['rahul', 'amit', 'priya'],
        notes: 'Karan paid 1200 for Rahul, Amit, Priya only; Karan share is 0',
      },
      {
        title: 'Goa Flight Booking (6-way Split)',
        amount: 24500.5,
        category: 'Travel & Transport',
        expenseDate: '2026-12-10',
        paidByKey: 'rahul',
        participantKeys: ['rahul', 'amit', 'rohit', 'priya', 'neha', 'karan'],
        notes: '24500.50 / 6 with remainder distribution',
      },
      {
        title: 'Concert Tickets (2-way Split)',
        amount: 4999.99,
        category: 'Entertainment',
        expenseDate: '2026-12-09',
        paidByKey: 'neha',
        participantKeys: ['neha', 'priya'],
        notes: 'Odd cent split across 2 members',
      },
      {
        title: 'Camping Gear Purchase',
        amount: 3450,
        category: 'Shopping',
        expenseDate: '2026-12-08',
        paidByKey: 'rohit',
        participantKeys: ['rahul', 'rohit', 'karan'],
        notes: null,
      },
      {
        title: 'Supermarket Weekly Groceries',
        amount: 1875.25,
        category: 'Groceries',
        expenseDate: '2026-12-07',
        paidByKey: 'priya',
        participantKeys: ['rahul', 'amit', 'rohit', 'priya', 'neha'],
        notes: 'Null-safe notes & multi-member groceries',
      },
      {
        title: 'First-Aid & Pharmacy Kit',
        amount: 640.75,
        category: 'Healthcare',
        expenseDate: '2026-12-06',
        paidByKey: 'amit',
        participantKeys: ['amit', 'neha'],
        notes: 'Covers Healthcare category',
      },
      {
        title: 'High-Value Precision Test (999999.99 / 5)',
        amount: 999999.99,
        category: 'Accommodation & Rent',
        expenseDate: '2026-12-05',
        paidByKey: 'rahul',
        participantKeys: ['rahul', 'amit', 'rohit', 'priya', 'neha'],
        notes: 'Large decimal amount without floating-point drift',
      },
      {
        title: longText('Boundary 200-char Title Test:', 200),
        amount: 777.77,
        category: 'Food & Dining',
        expenseDate: '2026-12-04',
        paidByKey: 'karan',
        participantKeys: ['karan', 'neha', 'amit', 'rohit'],
        notes: longText('Boundary 500-char Notes Test:', 500),
      },
      {
        title: 'Self-Only Personal Reimbursement Entry',
        amount: 250,
        category: 'Travel & Transport',
        expenseDate: '2026-12-03',
        paidByKey: 'rohit',
        participantKeys: ['rohit'],
        notes: 'Zero net balance effect for Rohit',
      },
    ],
  },
  {
    email: 'splitflow2@yopmail.com',
    name: 'SplitFlow Intermediary Chain',
    scenarioLabel: 'Zero-net intermediary elimination (Rahul -> Amit 500, Amit -> Rohit 500 => Rahul -> Rohit 500)',
    members: [
      { key: 'rahul', name: 'Rahul', email: 'rahul@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'amit', name: 'Amit', email: 'amit@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'rohit', name: 'Rohit', email: 'rohit@yopmail.com', avatarColor: '#10B981' },
      { key: 'spare', name: 'Spare', email: null, avatarColor: '#F59E0B' },
    ],
    expenses: [
      {
        title: 'Team Lunch (Amit pays for Rahul & Amit)',
        amount: 1000,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidByKey: 'amit',
        participantKeys: ['rahul', 'amit'],
        notes: 'Rahul owes Amit 500',
      },
      {
        title: 'Airport Cab (Rohit pays for Amit & Rohit)',
        amount: 1000,
        category: 'Travel & Transport',
        expenseDate: '2026-12-14',
        paidByKey: 'rohit',
        participantKeys: ['amit', 'rohit'],
        notes: 'Amit owes Rohit 500 -> Amit net is 0 -> Rahul pays Rohit 500 directly',
      },
    ],
  },
  {
    email: 'splitflow3@yopmail.com',
    name: 'SplitFlow Precision & Remainder Cents',
    scenarioLabel: 'Indivisible remainder cents (0.05/3, 1.00/3, 100/3, 100/7, 99.99/4, 0.01/1)',
    members: [
      { key: 'm1', name: 'Alpha', email: 'alpha@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'm2', name: 'Beta', email: 'beta@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'm3', name: 'Gamma', email: 'gamma@yopmail.com', avatarColor: '#10B981' },
      { key: 'm4', name: 'Delta', email: 'delta@yopmail.com', avatarColor: '#F59E0B' },
      { key: 'm5', name: 'Epsilon', email: 'epsilon@yopmail.com', avatarColor: '#EC4899' },
      { key: 'm6', name: 'Zeta', email: 'zeta@yopmail.com', avatarColor: '#8B5CF6' },
      { key: 'm7', name: 'Eta', email: 'eta@yopmail.com', avatarColor: '#14B8A6' },
    ],
    expenses: [
      {
        title: 'Minimum 0.01 Expense',
        amount: 0.01,
        category: 'Other',
        expenseDate: '2026-12-14',
        paidByKey: 'm1',
        participantKeys: ['m1'],
        notes: 'Smallest possible monetary amount',
      },
      {
        title: '0.05 Divided By 3 (0.02 + 0.02 + 0.01)',
        amount: 0.05,
        category: 'Other',
        expenseDate: '2026-12-13',
        paidByKey: 'm1',
        participantKeys: ['m1', 'm2', 'm3'],
        notes: '5 cents split among 3',
      },
      {
        title: '1.00 Divided By 3 (0.34 + 0.33 + 0.33)',
        amount: 1.0,
        category: 'Food & Dining',
        expenseDate: '2026-12-12',
        paidByKey: 'm2',
        participantKeys: ['m1', 'm2', 'm3'],
        notes: '100 cents split among 3',
      },
      {
        title: '100.00 Divided By 7 (14.29 x 2 + 14.28 x 5)',
        amount: 100.0,
        category: 'Groceries',
        expenseDate: '2026-12-11',
        paidByKey: 'm3',
        participantKeys: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'],
        notes: '10000 cents / 7 = 1428 remainder 4',
      },
      {
        title: '99.99 Divided By 4 (25.00 x 3 + 24.99 x 1)',
        amount: 99.99,
        category: 'Utilities & Bills',
        expenseDate: '2026-12-10',
        paidByKey: 'm4',
        participantKeys: ['m1', 'm2', 'm3', 'm4'],
        notes: '9999 cents / 4 = 2499 remainder 3',
      },
    ],
  },
  {
    email: 'splitflow4@yopmail.com',
    name: 'SplitFlow Payer Excluded',
    scenarioLabel: 'Payer not included in participantIds (paid purely on behalf of others)',
    members: [
      { key: 'alice', name: 'Alice', email: 'alice@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'bob', name: 'Bob', email: 'bob@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'charlie', name: 'Charlie', email: 'charlie@yopmail.com', avatarColor: '#10B981' },
    ],
    expenses: [
      {
        title: 'Alice Pays Hotel For Bob & Charlie Only',
        amount: 1200,
        category: 'Accommodation & Rent',
        expenseDate: '2026-12-14',
        paidByKey: 'alice',
        participantKeys: ['bob', 'charlie'],
        notes: 'Alice paid 1200, Alice share is 0',
      },
      {
        title: 'Bob Pays Taxi For Charlie Only',
        amount: 300,
        category: 'Travel & Transport',
        expenseDate: '2026-12-13',
        paidByKey: 'bob',
        participantKeys: ['charlie'],
        notes: 'Bob paid 300 for Charlie; Bob net = -300, Charlie net = -900, Alice net = +1200',
      },
    ],
  },
  {
    email: 'splitflow5@yopmail.com',
    name: 'SplitFlow Zero-Balance Cycle',
    scenarioLabel: 'Circular payments that cancel out completely (all members settled, 0 transfers)',
    members: [
      { key: 'a', name: 'Aarav', email: 'aarav@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'b', name: 'Bhavna', email: 'bhavna@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'c', name: 'Chirag', email: 'chirag@yopmail.com', avatarColor: '#10B981' },
    ],
    expenses: [
      {
        title: 'Breakfast (Paid by Aarav)',
        amount: 300,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidByKey: 'a',
        participantKeys: ['a', 'b', 'c'],
      },
      {
        title: 'Museum Entry (Paid by Bhavna)',
        amount: 300,
        category: 'Entertainment',
        expenseDate: '2026-12-14',
        paidByKey: 'b',
        participantKeys: ['a', 'b', 'c'],
      },
      {
        title: 'Metro Pass (Paid by Chirag)',
        amount: 300,
        category: 'Travel & Transport',
        expenseDate: '2026-12-14',
        paidByKey: 'c',
        participantKeys: ['a', 'b', 'c'],
      },
      {
        title: 'Solo Coffee (Self-Paid)',
        amount: 150,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidByKey: 'a',
        participantKeys: ['a'],
      },
    ],
  },
  {
    email: 'splitflow6@yopmail.com',
    name: 'SplitFlow Tie-Break & Hub',
    scenarioLabel: 'Many-to-one hub + equal net-balance ties to test deterministic alphabetical sorting',
    members: [
      { key: 'k', name: 'Karan', email: 'karan@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'm', name: 'Meera', email: 'meera@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'n', name: 'Neha', email: 'neha@yopmail.com', avatarColor: '#10B981' },
      { key: 'o', name: 'Om', email: 'om@yopmail.com', avatarColor: '#F59E0B' },
      { key: 'p', name: 'Priya', email: 'priya@yopmail.com', avatarColor: '#EC4899' },
      { key: 'q', name: 'Qadir', email: 'qadir@yopmail.com', avatarColor: '#8B5CF6' },
    ],
    expenses: [
      {
        title: 'Villa Rent (6-way Equal Split)',
        amount: 6000,
        category: 'Accommodation & Rent',
        expenseDate: '2026-12-14',
        paidByKey: 'k',
        participantKeys: ['k', 'm', 'n', 'o', 'p', 'q'],
        notes: 'Each owes 1000; Karan owed 5000',
      },
      {
        title: 'Poolside Snacks (Meera & Neha Tie)',
        amount: 600,
        category: 'Food & Dining',
        expenseDate: '2026-12-13',
        paidByKey: 'm',
        participantKeys: ['m', 'n', 'o'],
        notes: 'Asymmetric multi-creditor/multi-debtor simplification',
      },
      {
        title: 'Cab To Station',
        amount: 600,
        category: 'Travel & Transport',
        expenseDate: '2026-12-12',
        paidByKey: 'n',
        participantKeys: ['n', 'p', 'q'],
      },
    ],
  },
  {
    email: 'splitflow7@yopmail.com',
    name: 'SplitFlow Single Member Group',
    scenarioLabel: 'Single member with self-only expenses (always settled, deletion blocked)',
    members: [
      { key: 'solo', name: 'Solo Traveler', email: 'solo@yopmail.com', avatarColor: '#F97316' },
    ],
    expenses: [
      {
        title: 'Solo Train Ticket',
        amount: 850.5,
        category: 'Travel & Transport',
        expenseDate: '2026-12-14',
        paidByKey: 'solo',
        participantKeys: ['solo'],
        notes: 'Single-member group test',
      },
      {
        title: 'Solo Dinner',
        amount: 420,
        category: 'Food & Dining',
        expenseDate: '2026-12-13',
        paidByKey: 'solo',
        participantKeys: ['solo'],
      },
    ],
  },
  {
    email: 'splitflow8@yopmail.com',
    name: 'SplitFlow Empty State',
    scenarioLabel: 'Zero members and zero expenses (tests fresh onboarding & empty dashboard)',
    members: [],
    expenses: [],
  },
  {
    email: 'splitflow9@yopmail.com',
    name: 'SplitFlow Unlinked Unicode Members',
    scenarioLabel: 'Members exist with Unicode/punctuation names, 0 expenses (all deletable, all settled)',
    members: [
      { key: 'jose', name: 'José Álvarez', email: 'jose@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'oconnor', name: "Liam O'Connor", email: 'liam@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'liwei', name: 'Li Wei (李伟)', email: null, avatarColor: '#10B981' },
      { key: 'aisha', name: 'Aisha Al-Mansoor', email: 'aisha@yopmail.com', avatarColor: '#EC4899' },
    ],
    expenses: [],
  },
  {
    email: 'splitflow10@yopmail.com',
    name: 'SplitFlow Pagination & Scale Stress',
    scenarioLabel: '10 members and 25 expenses across 2025-2026 for pagination, filters, and large totals',
    members: [
      { key: 'u1', name: 'Member 01', email: 'm01@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'u2', name: 'Member 02', email: 'm02@yopmail.com', avatarColor: '#0EA5E9' },
      { key: 'u3', name: 'Member 03', email: 'm03@yopmail.com', avatarColor: '#10B981' },
      { key: 'u4', name: 'Member 04', email: 'm04@yopmail.com', avatarColor: '#F59E0B' },
      { key: 'u5', name: 'Member 05', email: 'm05@yopmail.com', avatarColor: '#EC4899' },
      { key: 'u6', name: 'Member 06', email: 'm06@yopmail.com', avatarColor: '#8B5CF6' },
      { key: 'u7', name: 'Member 07', email: 'm07@yopmail.com', avatarColor: '#14B8A6' },
      { key: 'u8', name: 'Member 08', email: 'm08@yopmail.com', avatarColor: '#F97316' },
      { key: 'u9', name: 'Member 09', email: 'm09@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'u10', name: 'Member 10', email: 'm10@yopmail.com', avatarColor: '#0EA5E9' },
    ],
    expenses: Array.from({ length: 25 }, (_, i) => {
      const idx = i + 1;
      const memberKeys = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10'];
      const payer = memberKeys[i % memberKeys.length];
      const participantCount = (i % 9) + 2; // 2..10 participants
      const participants = Array.from(
        { length: participantCount },
        (__, j) => memberKeys[(i + j) % memberKeys.length],
      );
      const category = EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length];
      const day = String(((i * 3) % 28) + 1).padStart(2, '0');
      const month = String((i % 12) + 1).padStart(2, '0');
      const year = i < 12 ? '2025' : '2026';
      const amount = idx === 25 ? 9999999.99 : Number((100.01 * idx + (i % 7) * 0.37).toFixed(2));
      return {
        title: `Batch Expense #${String(idx).padStart(2, '0')} (${category})`,
        amount,
        category,
        expenseDate: `${year}-${month}-${day}`,
        paidByKey: payer,
        participantKeys: participants,
        notes: idx % 2 === 0 ? `Pagination & filter test item #${idx}` : null,
      };
    }),
  },
  {
    email: 'splitflow11@yopmail.com',
    name: 'SplitFlow Admin User',
    role: Role.ADMIN,
    scenarioLabel: 'ADMIN role user with multi-member balanced split data',
    members: [
      { key: 'adm1', name: 'Admin Host', email: 'admin.host@yopmail.com', avatarColor: '#4F46E5' },
      { key: 'adm2', name: 'Team Ops', email: 'ops@yopmail.com', avatarColor: '#10B981' },
      { key: 'adm3', name: 'Team Dev', email: 'dev@yopmail.com', avatarColor: '#F59E0B' },
    ],
    expenses: [
      {
        title: 'Cloud Infrastructure Invoice',
        amount: 3000.01,
        category: 'Utilities & Bills',
        expenseDate: '2026-12-14',
        paidByKey: 'adm1',
        participantKeys: ['adm1', 'adm2', 'adm3'],
        notes: 'Admin account split test with 1 remainder cent',
      },
    ],
  },
  {
    email: 'splitflow12@yopmail.com',
    name: 'SplitFlow Inactive Account',
    isActive: false,
    scenarioLabel: 'Inactive user (isActive=false) to test 403 ACCOUNT_INACTIVE auth guard',
    members: [],
    expenses: [],
  },
];

async function seedScenario(scenario: SeedUserScenario, passwordHash: string) {
  const user = await prisma.user.upsert({
    where: { email: scenario.email },
    update: {
      name: scenario.name,
      passwordHash,
      role: scenario.role ?? Role.USER,
      isActive: scenario.isActive ?? true,
    },
    create: {
      name: scenario.name,
      email: scenario.email,
      passwordHash,
      role: scenario.role ?? Role.USER,
      isActive: scenario.isActive ?? true,
    },
  });

  // Idempotent reset for this seeded user's expenses & members
  await prisma.$transaction(
    async (tx) => {
    await tx.expense.deleteMany({ where: { userId: user.id } });
    await tx.member.deleteMany({ where: { userId: user.id } });

    const memberByKey = new Map<string, { id: string; name: string; email: string | null; avatarColor: string }>();

    for (const m of scenario.members) {
      const createdMember = await tx.member.create({
        data: {
          userId: user.id,
          name: m.name,
          email: m.email ?? null,
          avatarColor: m.avatarColor ?? '#4F46E5',
        },
      });
      memberByKey.set(m.key, {
        id: createdMember.id,
        name: createdMember.name,
        email: createdMember.email,
        avatarColor: createdMember.avatarColor,
      });
    }

    const createdExpenses: Array<{
      id: string;
      amount: number;
      paidById: string;
      participants: Array<{ memberId: string; shareAmount: number }>;
    }> = [];

    for (const exp of scenario.expenses) {
      const payer = memberByKey.get(exp.paidByKey);
      if (!payer) {
        throw new Error(`Missing payer key "${exp.paidByKey}" in scenario ${scenario.email}`);
      }

      const participantIds = exp.participantKeys.map((key) => {
        const member = memberByKey.get(key);
        if (!member) {
          throw new Error(`Missing participant key "${key}" in scenario ${scenario.email}`);
        }
        return member.id;
      });

      const amountCents = toCents(exp.amount);
      const splits = calculateEqualSplit(amountCents / 100, participantIds);

      const splitSumCents = splits.reduce((acc, s) => acc + s.shareCents, 0);
      if (splitSumCents !== amountCents) {
        throw new Error(
          `Split invariant violated for "${exp.title}": expected ${amountCents}, got ${splitSumCents}`,
        );
      }

      const createdExpense = await tx.expense.create({
        data: {
          userId: user.id,
          title: exp.title,
          amount: new Prisma.Decimal((amountCents / 100).toFixed(2)),
          category: exp.category,
          expenseDate: new Date(`${exp.expenseDate}T00:00:00.000Z`),
          paidById: payer.id,
          notes: exp.notes ?? null,
          participants: {
            create: splits.map((split) => ({
              memberId: split.memberId,
              shareAmount: new Prisma.Decimal(split.shareAmount.toFixed(2)),
            })),
          },
        },
        include: { participants: true },
      });

      createdExpenses.push({
        id: createdExpense.id,
        amount: Number(createdExpense.amount),
        paidById: createdExpense.paidById,
        participants: createdExpense.participants.map((p) => ({
          memberId: p.memberId,
          shareAmount: Number(p.shareAmount),
        })),
      });
    }

    // Verify settlement invariants for every seeded scenario
    const members = Array.from(memberByKey.values());
    const balances = computeMemberBalances(members, createdExpenses);
    const totalNetCents = balances.reduce((sum, b) => sum + b.netCents, 0);
    if (totalNetCents !== 0) {
      throw new Error(`Non-zero net balance (${totalNetCents}) in scenario ${scenario.email}`);
    }

    const settlements = simplifySettlements(balances);
    const remaining = new Map(balances.map((b) => [b.memberId, b.netCents]));
    for (const s of settlements) {
      remaining.set(s.fromMemberId, (remaining.get(s.fromMemberId) ?? 0) + s.amountCents);
      remaining.set(s.toMemberId, (remaining.get(s.toMemberId) ?? 0) - s.amountCents);
    }
    for (const value of remaining.values()) {
      if (value !== 0) {
        throw new Error(`Settlement did not zero all balances in scenario ${scenario.email}`);
      }
    }

    console.log(
      `[SEED] ${scenario.email} (${scenario.members.length} members, ${scenario.expenses.length} expenses, ${settlements.length} settlements) -> ${scenario.scenarioLabel}`,
    );
    },
    { maxWait: 20000, timeout: 60000 },
  );
}

async function main() {
  console.log(`Seeding ${scenarios.length} users (password: ${DEFAULT_PASSWORD})...`);
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  for (const scenario of scenarios) {
    await seedScenario(scenario, passwordHash);
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
