import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/prisma';

describe('Expense Splitter REST API Integration', () => {
  const createdEmails: string[] = [];

  const uniqueEmail = (prefix: string) => {
    const email = `${prefix}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@example.com`;
    createdEmails.push(email);
    return email;
  };

  after(async () => {
    await prisma.expense.deleteMany({
      where: { user: { email: { in: createdEmails } } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: createdEmails } },
    });
    await prisma.$disconnect();
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const res = await request(app).get('/v1/members');
    assert.equal(res.status, 401);
  });

  it('supports auth, member CRUD, linked-delete protection, dynamic split, simplified settlement, and ownership isolation', async () => {
    // 1. Register User A
    const emailA = uniqueEmail('usera');
    const regA = await request(app).post('/v1/auth/register').send({
      name: 'User A',
      email: emailA,
      password: 'password123',
    });
    assert.equal(regA.status, 201);
    const tokenA = regA.body.tokens.access.token;
    assert.ok(tokenA);

    // 2. Register User B (for ownership isolation checks)
    const emailB = uniqueEmail('userb');
    const regB = await request(app).post('/v1/auth/register').send({
      name: 'User B',
      email: emailB,
      password: 'password123',
    });
    assert.equal(regB.status, 201);
    const tokenB = regB.body.tokens.access.token;

    // 3. Create members for User A: Rahul, Amit, Rohit, plus Spare
    const createMember = async (name: string) => {
      const res = await request(app)
        .post('/v1/members')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ name });
      assert.equal(res.status, 201);
      return res.body.member.id as string;
    };

    const rahulId = await createMember('Rahul');
    const amitId = await createMember('Amit');
    const rohitId = await createMember('Rohit');
    const spareId = await createMember('Spare');

    // Ownership check: User B cannot update User A's member
    const crossUpdate = await request(app)
      .patch(`/v1/members/${rahulId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Hacked' });
    assert.equal(crossUpdate.status, 404);

    // 4. Create Expense 1: Amit pays 1000 split between Rahul & Amit -> Rahul owes Amit 500
    const exp1 = await request(app)
      .post('/v1/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Dinner',
        amount: 1000,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidById: amitId,
        participantIds: [rahulId, amitId],
      });
    assert.equal(exp1.status, 201);

    // 5. Create Expense 2: Rohit pays 1000 split between Amit & Rohit -> Amit owes Rohit 500
    const exp2 = await request(app)
      .post('/v1/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Cab',
        amount: 1000,
        category: 'Travel & Transport',
        expenseDate: '2026-12-14',
        paidById: rohitId,
        participantIds: [amitId, rohitId],
      });
    assert.equal(exp2.status, 201);

    // 6. Verify simplified settlement skips Amit and suggests Rahul -> Rohit 500
    const settlementsRes = await request(app)
      .get('/v1/settlements')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(settlementsRes.status, 200);
    assert.equal(settlementsRes.body.settlements.length, 1);
    assert.equal(settlementsRes.body.settlements[0].fromMemberId, rahulId);
    assert.equal(settlementsRes.body.settlements[0].toMemberId, rohitId);
    assert.equal(settlementsRes.body.settlements[0].amount, 500);

    // 7. Linked member deletion protection: Rahul is linked -> 409; Spare is unlinked -> 200
    const delLinked = await request(app)
      .delete(`/v1/members/${rahulId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delLinked.status, 409);

    const delSpare = await request(app)
      .delete(`/v1/members/${spareId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delSpare.status, 200);

    // 8. Rounding check on Expense 3: 100 split across 3 participants => sum(shares) === 100.00
    const exp3 = await request(app)
      .post('/v1/expenses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Snacks',
        amount: 100,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidById: rahulId,
        participantIds: [rahulId, amitId, rohitId],
      });
    assert.equal(exp3.status, 201);
    const shareSum = exp3.body.expense.participants.reduce(
      (acc: number, p: { shareAmount: number }) => acc + Math.round(p.shareAmount * 100),
      0,
    );
    assert.equal(shareSum, 10000);

    // 9. Update Expense 3 and verify recalculation + pagination + ownership check from User B
    const updExp3 = await request(app)
      .put(`/v1/expenses/${exp3.body.expense.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Snacks Updated',
        amount: 300,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidById: rahulId,
        participantIds: [rahulId, amitId],
      });
    assert.equal(updExp3.status, 200);
    assert.equal(updExp3.body.expense.participants.length, 2);
    assert.equal(updExp3.body.expense.participants[0].shareAmount, 150);

    const listPage = await request(app)
      .get('/v1/expenses?page=1&limit=2&category=Food+%26+Dining')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(listPage.status, 200);
    assert.equal(listPage.body.items.length, 2);
    assert.equal(listPage.body.pagination.total, 2);

    const crossExpDelete = await request(app)
      .delete(`/v1/expenses/${exp3.body.expense.id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(crossExpDelete.status, 404);

    const delExp3 = await request(app)
      .delete(`/v1/expenses/${exp3.body.expense.id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delExp3.status, 200);

    const dashboardRes = await request(app)
      .get('/v1/dashboard')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(dashboardRes.status, 200);
    assert.equal(dashboardRes.body.summary.totalExpenseAmount, 2000);
    assert.equal(dashboardRes.body.settlements.length, 1);
    assert.equal(dashboardRes.body.settlements[0].amount, 500);

    // 10. Logout invalidates session
    const logoutRes = await request(app)
      .post('/v1/auth/logout')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request(app)
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(afterLogout.status, 401);
  });

  it('serves Swagger UI at /docs and OpenAPI JSON spec at /docs.json', async () => {
    const docsRes = await request(app).get('/docs/');
    assert.equal(docsRes.status, 200);
    assert.match(docsRes.text, /swagger-ui/i);

    const specRes = await request(app).get('/docs.json');
    assert.equal(specRes.status, 200);
    assert.equal(specRes.body.openapi, '3.0.3');
    assert.ok(specRes.body.paths['/v1/auth/login']);
    assert.ok(specRes.body.paths['/v1/auth/logout-all']);
    assert.ok(specRes.body.paths['/v1/members']);
    assert.ok(specRes.body.paths['/v1/expenses']);
    assert.ok(specRes.body.paths['/v1/expenses/{expenseId}']);
    assert.ok(specRes.body.paths['/v1/dashboard']);
    assert.ok(specRes.body.paths['/v1/balances']);
    assert.ok(specRes.body.paths['/v1/settlements']);
  });

  it('supports custom per-person splits and validates split sums and participants', async () => {
    const email = uniqueEmail('customsplit');
    const reg = await request(app).post('/v1/auth/register').send({
      name: 'Custom Split User',
      email,
      password: 'password123',
    });
    assert.equal(reg.status, 201);
    const token = reg.body.tokens.access.token;

    const createM = async (name: string) => {
      const res = await request(app)
        .post('/v1/members')
        .set('Authorization', `Bearer ${token}`)
        .send({ name });
      assert.equal(res.status, 201);
      return res.body.member.id as string;
    };

    const aId = await createM('Alice');
    const bId = await createM('Bob');
    const cId = await createM('Charlie');

    // Rejects mismatched split total
    const badSum = await request(app)
      .post('/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Bad Split Sum',
        amount: 1000,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidById: aId,
        participantIds: [aId, bId, cId],
        splits: [
          { memberId: aId, shareAmount: 500 },
          { memberId: bId, shareAmount: 200 },
          { memberId: cId, shareAmount: 200 },
        ],
      });
    assert.equal(badSum.status, 400);

    // Accepts custom split summing to total and updates balances accurately
    const created = await request(app)
      .post('/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Custom Dinner Split',
        amount: 1000,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidById: aId,
        participantIds: [aId, bId, cId],
        splits: [
          { memberId: aId, shareAmount: 200 },
          { memberId: bId, shareAmount: 500 },
          { memberId: cId, shareAmount: 300 },
        ],
      });
    assert.equal(created.status, 201);

    const settlements = await request(app)
      .get('/v1/settlements')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(settlements.status, 200);
    assert.equal(settlements.body.totalTransfers, 2);
    const byFrom = Object.fromEntries(
      settlements.body.settlements.map((s: { fromMemberName: string; amount: number }) => [
        s.fromMemberName,
        s.amount,
      ]),
    );
    assert.equal(byFrom.Bob, 500);
    assert.equal(byFrom.Charlie, 300);

    // Update custom split
    const updated = await request(app)
      .put(`/v1/expenses/${created.body.expense.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Custom Dinner Split (Edited)',
        amount: 1000,
        category: 'Food & Dining',
        expenseDate: '2026-12-14',
        paidById: aId,
        participantIds: [aId, bId, cId],
        splits: [
          { memberId: aId, shareAmount: 400 },
          { memberId: bId, shareAmount: 450 },
          { memberId: cId, shareAmount: 150 },
        ],
      });
    assert.equal(updated.status, 200);

    const settlementsAfter = await request(app)
      .get('/v1/settlements')
      .set('Authorization', `Bearer ${token}`);
    const afterByFrom = Object.fromEntries(
      settlementsAfter.body.settlements.map((s: { fromMemberName: string; amount: number }) => [
        s.fromMemberName,
        s.amount,
      ]),
    );
    assert.equal(afterByFrom.Bob, 450);
    assert.equal(afterByFrom.Charlie, 150);
  });
});
