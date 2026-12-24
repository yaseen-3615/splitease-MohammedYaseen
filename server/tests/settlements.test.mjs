import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  allocateEqualSharePaise,
  buildEqualParticipantShares,
  calculateExpenseSummary,
  calculateGroupFinancialSummary,
  calculateGroupSettlements,
  calculateSettlements,
  parseRupeesToPaise,
} from '../utils/calculations.js';

function applyPayments(members, payments) {
  const balances = new Map(members.map((m) => [m.userId, m.balancePaise]));
  for (const p of payments) {
    assert.ok(p.amountPaise >= 1, 'No payment smaller than 1 paisa allowed');
    balances.set(p.from.userId, (balances.get(p.from.userId) ?? 0) + p.amountPaise);
    balances.set(p.to.userId, (balances.get(p.to.userId) ?? 0) - p.amountPaise);
  }
  return balances;
}

describe('CodGen Week 4 — Settlement Engine Unit Tests', () => {
  it('Test 1 — Three people: Aman ₹900, Riya ₹300, Karan ₹0', () => {
    const activeMembers = [
      { user: { _id: 'aman', name: 'Aman' } },
      { user: { _id: 'riya', name: 'Riya' } },
      { user: { _id: 'karan', name: 'Karan' } },
    ];
    const allIds = ['aman', 'riya', 'karan'];
    const expenses = [
      {
        amountPaise: 90000,
        paidBy: { _id: 'aman', name: 'Aman' },
        participants: buildEqualParticipantShares(90000, allIds),
      },
      {
        amountPaise: 30000,
        paidBy: { _id: 'riya', name: 'Riya' },
        participants: buildEqualParticipantShares(30000, allIds),
      },
    ];

    const summary = calculateGroupFinancialSummary(activeMembers, expenses);
    assert.equal(summary.totalSpentPaise, 120000);
    assert.equal(summary.members.reduce((s, m) => s + m.balancePaise, 0), 0);

    const byId = new Map(summary.members.map((m) => [m.userId, m]));
    assert.equal(byId.get('aman').balancePaise, 50000);
    assert.equal(byId.get('riya').balancePaise, -10000);
    assert.equal(byId.get('karan').balancePaise, -40000);

    const { settlements, totalSettledPaise } = calculateGroupSettlements(summary.members);
    assert.equal(settlements.length, 2);
    assert.equal(totalSettledPaise, 50000);
    assert.equal(settlements[0].from.name, 'Karan');
    assert.equal(settlements[0].to.name, 'Aman');
    assert.equal(settlements[0].amountPaise, 40000);
    assert.equal(settlements[1].from.name, 'Riya');
    assert.equal(settlements[1].to.name, 'Aman');
    assert.equal(settlements[1].amountPaise, 10000);

    const after = applyPayments(summary.members, settlements);
    for (const bal of after.values()) assert.equal(bal, 0);
  });

  it('Test 2 — Four people: A ₹1,000, B ₹600, C ₹0, D ₹0', () => {
    const activeMembers = [
      { user: { _id: 'a', name: 'A' } },
      { user: { _id: 'b', name: 'B' } },
      { user: { _id: 'c', name: 'C' } },
      { user: { _id: 'd', name: 'D' } },
    ];
    const allIds = ['a', 'b', 'c', 'd'];
    const expenses = [
      {
        amountPaise: 100000,
        paidBy: { _id: 'a', name: 'A' },
        participants: buildEqualParticipantShares(100000, allIds),
      },
      {
        amountPaise: 60000,
        paidBy: { _id: 'b', name: 'B' },
        participants: buildEqualParticipantShares(60000, allIds),
      },
    ];

    const summary = calculateGroupFinancialSummary(activeMembers, expenses);
    assert.equal(summary.totalSpentPaise, 160000);
    const byId = new Map(summary.members.map((m) => [m.userId, m]));
    assert.equal(byId.get('a').balancePaise, 60000);
    assert.equal(byId.get('b').balancePaise, 20000);
    assert.equal(byId.get('c').balancePaise, -40000);
    assert.equal(byId.get('d').balancePaise, -40000);

    const { settlements } = calculateGroupSettlements(summary.members);
    assert.equal(settlements.length, 3);
    assert.ok(settlements.length <= activeMembers.length - 1);

    const after = applyPayments(summary.members, settlements);
    for (const bal of after.values()) assert.equal(bal, 0);
  });

  it('Test 3 — Already even produces empty payments and zero balances', () => {
    const activeMembers = [
      { user: { _id: 'u1', name: 'Maya' } },
      { user: { _id: 'u2', name: 'Raj' } },
      { user: { _id: 'u3', name: 'Dev' } },
    ];
    const allIds = ['u1', 'u2', 'u3'];
    const expenses = allIds.map((id) => ({
      amountPaise: 30000,
      paidBy: { _id: id, name: id },
      participants: buildEqualParticipantShares(30000, allIds),
    }));

    const summary = calculateGroupFinancialSummary(activeMembers, expenses);
    for (const m of summary.members) assert.equal(m.balancePaise, 0);

    const { settlements, totalSettledPaise } = calculateGroupSettlements(summary.members);
    assert.deepEqual(settlements, []);
    assert.equal(totalSettledPaise, 0);
  });

  it('Test 4 — No expenses produces empty payments and valid zero balances', () => {
    const activeMembers = [
      { user: { _id: 'u1', name: 'Maya' } },
      { user: { _id: 'u2', name: 'Raj' } },
    ];
    const summary = calculateGroupFinancialSummary(activeMembers, []);
    assert.equal(summary.totalSpentPaise, 0);
    assert.equal(summary.expenseCount, 0);
    assert.equal(summary.members.length, 2);
    for (const m of summary.members) assert.equal(m.balancePaise, 0);

    const { settlements, totalSettledPaise } = calculateGroupSettlements(summary.members);
    assert.deepEqual(settlements, []);
    assert.equal(totalSettledPaise, 0);
  });

  it('handles one-member group cleanly', () => {
    const activeMembers = [{ user: { _id: 'solo', name: 'Solo' } }];
    const expenses = [
      {
        amountPaise: 50000,
        paidBy: { _id: 'solo', name: 'Solo' },
        participants: buildEqualParticipantShares(50000, ['solo']),
      },
    ];
    const summary = calculateGroupFinancialSummary(activeMembers, expenses);
    assert.equal(summary.members[0].balancePaise, 0);
    const { settlements } = calculateGroupSettlements(summary.members);
    assert.deepEqual(settlements, []);
  });

  it('strictly parses decimal rupee inputs into integer paise', () => {
    assert.equal(parseRupeesToPaise(125.5), 12550);
    assert.equal(parseRupeesToPaise('33.33'), 3333);
    assert.equal(parseRupeesToPaise('0.01'), 1);
    assert.equal(parseRupeesToPaise('10.123'), null);
    assert.equal(parseRupeesToPaise(-10), null);
    assert.equal(parseRupeesToPaise(0), null);
    assert.equal(parseRupeesToPaise(NaN), null);
    assert.equal(parseRupeesToPaise(Infinity), null);
    assert.equal(parseRupeesToPaise('abc'), null);
  });

  it('handles one-paisa remainder distribution with exact conservation', () => {
    const { baseSharePaise, remainderPaise, sharesByIndex } = allocateEqualSharePaise(1000, 3);
    assert.equal(baseSharePaise, 333);
    assert.equal(remainderPaise, 1);
    assert.deepEqual(sharesByIndex, [334, 333, 333]);
    assert.equal(sharesByIndex.reduce((a, b) => a + b, 0), 1000);

    const members = [
      { id: 'm1', name: 'One' },
      { id: 'm2', name: 'Two' },
      { id: 'm3', name: 'Three' },
    ];
    const summary = calculateExpenseSummary(members, [
      { amountPaise: 1000, paidBy: 'm3', participants: ['m1', 'm2', 'm3'] },
    ]);
    const settlements = calculateSettlements(summary.memberSummaries);
    assert.equal(settlements.length, 2);
    assert.equal(settlements.reduce((s, x) => s + x.amountPaise, 0), 667);
  });

  it('preserves removed (former) members in historical financial summaries and settlements', () => {
    const activeMembers = [
      { user: { _id: 'a', name: 'A' } },
      { user: { _id: 'b', name: 'B' } },
    ];
    const expenses = [
      {
        amountPaise: 90000,
        paidBy: { _id: 'a', name: 'A' },
        participants: buildEqualParticipantShares(90000, ['a', 'b', 'c']),
      },
    ];
    // Populate user name for former member C
    expenses[0].participants = expenses[0].participants.map((p) =>
      p.user === 'c' ? { ...p, user: { _id: 'c', name: 'Former C' } } : p
    );

    const summary = calculateGroupFinancialSummary(activeMembers, expenses);
    const byId = new Map(summary.members.map((m) => [m.userId, m]));
    assert.equal(byId.get('c').status, 'former');
    assert.equal(byId.get('c').balancePaise, -30000);
    assert.equal(summary.members.reduce((s, m) => s + m.balancePaise, 0), 0);

    const { settlements } = calculateGroupSettlements(summary.members);
    const after = applyPayments(summary.members, settlements);
    for (const bal of after.values()) assert.equal(bal, 0);
  });

  it('handles multiple creditors/debtors deterministically and respects max n-1 invariant', () => {
    const input = [
      { userId: 'u1', name: 'U1', balancePaise: 50000 },
      { userId: 'u2', name: 'U2', balancePaise: 30000 },
      { userId: 'u3', name: 'U3', balancePaise: 20000 },
      { userId: 'u4', name: 'U4', balancePaise: -40000 },
      { userId: 'u5', name: 'U5', balancePaise: -35000 },
      { userId: 'u6', name: 'U6', balancePaise: -25000 },
    ];
    const run1 = calculateGroupSettlements(input);
    const run2 = calculateGroupSettlements([...input].reverse());
    assert.deepEqual(run1, run2);
    assert.ok(run1.settlements.length <= input.length - 1);

    const after = applyPayments(input, run1.settlements);
    for (const bal of after.values()) assert.equal(bal, 0);
  });

  it('rejects unbalanced inputs and handles empty arrays safely', () => {
    assert.deepEqual(calculateSettlements([]), []);
    assert.throws(
      () =>
        calculateSettlements([
          { member: { id: 'a', name: 'A' }, balancePaise: 100 },
          { member: { id: 'b', name: 'B' }, balancePaise: -50 },
        ]),
      /Invalid balance state/
    );
  });
});
