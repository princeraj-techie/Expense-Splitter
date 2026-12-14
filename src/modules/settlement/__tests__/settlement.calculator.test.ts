import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEqualSplit,
  computeMemberBalances,
  simplifySettlements,
  toCents,
} from '../settlement.calculator';

describe('Logic 1 — Dynamic Equal Splitting & Rounding', () => {
  it('splits evenly divisible amounts equally among selected participants', () => {
    const splits = calculateEqualSplit(1500, ['m1', 'm2', 'm3']);
    assert.deepEqual(splits, [
      { memberId: 'm1', shareCents: 50000, shareAmount: 500 },
      { memberId: 'm2', shareCents: 50000, shareAmount: 500 },
      { memberId: 'm3', shareCents: 50000, shareAmount: 500 },
    ]);
  });

  it('distributes indivisible remainder cents deterministically so total shares equal expense amount', () => {
    const splits = calculateEqualSplit(100, ['m3', 'm1', 'm2']);
    const totalCents = splits.reduce((acc, s) => acc + s.shareCents, 0);
    assert.equal(totalCents, toCents(100));

    const byId = Object.fromEntries(splits.map((s) => [s.memberId, s.shareAmount]));
    assert.equal(byId.m1, 33.34);
    assert.equal(byId.m2, 33.33);
    assert.equal(byId.m3, 33.33);
  });

  it('handles small amounts with multiple remainder cents cleanly (0.05 / 3)', () => {
    const splits = calculateEqualSplit(0.05, ['a', 'b', 'c']);
    const totalCents = splits.reduce((acc, s) => acc + s.shareCents, 0);
    assert.equal(totalCents, 5);
    assert.deepEqual(
      splits.map((s) => s.shareAmount),
      [0.02, 0.02, 0.01],
    );
  });

  it('rejects duplicate participants or non-positive amounts', () => {
    assert.throws(() => calculateEqualSplit(100, ['m1', 'm1']), /Participants must be unique/);
    assert.throws(() => calculateEqualSplit(0, ['m1', 'm2']), /Amount must be greater than zero/);
    assert.throws(() => calculateEqualSplit(100, []), /At least one participant is required/);
  });
});

describe('Logic 2 — Member Balances & Simplified Settlement', () => {
  it('eliminates intermediate transfers (Rahul owes Amit 500, Amit owes Rohit 500 => Rahul pays Rohit 500)', () => {
    const members = [
      { id: 'rahul', name: 'Rahul', avatarColor: '#4F46E5' },
      { id: 'amit', name: 'Amit', avatarColor: '#0EA5E9' },
      { id: 'rohit', name: 'Rohit', avatarColor: '#10B981' },
    ];

    const expenses = [
      {
        id: 'e1',
        amount: 1000,
        paidById: 'amit',
        participants: [
          { memberId: 'rahul', shareAmount: 500 },
          { memberId: 'amit', shareAmount: 500 },
        ],
      },
      {
        id: 'e2',
        amount: 1000,
        paidById: 'rohit',
        participants: [
          { memberId: 'amit', shareAmount: 500 },
          { memberId: 'rohit', shareAmount: 500 },
        ],
      },
    ];

    const balances = computeMemberBalances(members, expenses);
    const byId = Object.fromEntries(balances.map((b) => [b.memberId, b]));

    assert.equal(byId.rahul.netBalance, -500);
    assert.equal(byId.amit.netBalance, 0);
    assert.equal(byId.rohit.netBalance, 500);

    const settlements = simplifySettlements(balances);
    assert.equal(settlements.length, 1);
    assert.equal(settlements[0].fromMemberId, 'rahul');
    assert.equal(settlements[0].fromMemberName, 'Rahul');
    assert.equal(settlements[0].toMemberId, 'rohit');
    assert.equal(settlements[0].toMemberName, 'Rohit');
    assert.equal(settlements[0].amount, 500);
  });

  it('recalculates accurately across uneven multi-member groups and clears all net balances', () => {
    const members = [
      { id: 'a', name: 'Alice', avatarColor: '#4F46E5' },
      { id: 'b', name: 'Bob', avatarColor: '#0EA5E9' },
      { id: 'c', name: 'Charlie', avatarColor: '#10B981' },
      { id: 'd', name: 'Diana', avatarColor: '#F59E0B' },
    ];

    const expenses = [
      {
        id: 'e1',
        amount: 100,
        paidById: 'a',
        participants: [{ memberId: 'a' }, { memberId: 'b' }, { memberId: 'c' }],
      },
      {
        id: 'e2',
        amount: 200,
        paidById: 'b',
        participants: [
          { memberId: 'a' },
          { memberId: 'b' },
          { memberId: 'c' },
          { memberId: 'd' },
        ],
      },
    ];

    const balances = computeMemberBalances(members, expenses);
    const totalNetCents = balances.reduce((sum, b) => sum + b.netCents, 0);
    assert.equal(totalNetCents, 0);

    const settlements = simplifySettlements(balances);
    assert.ok(settlements.length <= members.length - 1);

    const adjusted = new Map(balances.map((b) => [b.memberId, b.netCents]));
    for (const s of settlements) {
      adjusted.set(s.fromMemberId, adjusted.get(s.fromMemberId)! + s.amountCents);
      adjusted.set(s.toMemberId, adjusted.get(s.toMemberId)! - s.amountCents);
    }

    for (const remaining of adjusted.values()) {
      assert.equal(remaining, 0);
    }
  });
});
