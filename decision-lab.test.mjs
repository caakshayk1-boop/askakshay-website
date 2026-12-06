import test from 'node:test';
import assert from 'node:assert/strict';
import { cashScenario, contributionScenario, expenseVariance } from './assets/decision-math.mjs';

test('cash gap: profit, cash and receivable are distinct', () => {
  assert.deepEqual(cashScenario({ sale: 1000, cost: 600, collected: 0 }),
    { profit: 400, cash: -600, receivable: 1000 });
});
test('partial and full collections change cash, not gross profit', () => {
  assert.deepEqual(cashScenario({ sale: 1000, cost: 600, collected: 300 }),
    { profit: 400, cash: -300, receivable: 700 });
  assert.deepEqual(cashScenario({ sale: 1000, cost: 600, collected: 1000 }),
    { profit: 400, cash: 400, receivable: 0 });
});
test('zero sale and loss-making sales remain valid scenarios', () => {
  assert.deepEqual(cashScenario({ sale: 0, cost: 0, collected: 0 }), { profit: 0, cash: 0, receivable: 0 });
  assert.equal(cashScenario({ sale: 500, cost: 600, collected: 0 }).profit, -100);
});
test('reject blank, non-finite, negative and over-collected inputs', () => {
  for (const sale of ['', ' ', null, undefined, NaN, Infinity, 'bad', -1, 1e13]) {
    assert.throws(() => cashScenario({ sale, cost: 0, collected: 0 }));
  }
  assert.throws(() => cashScenario({ sale: 10, cost: -1, collected: 0 }));
  assert.throws(() => cashScenario({ sale: 10, cost: 1, collected: 11 }));
});
test('contribution and monthly break-even are calculated in whole units', () => {
  assert.deepEqual(contributionScenario({ fixed: 2000, price: 50, variable: 30 }),
    { contribution: 20, margin: 40, units: 100 });
  assert.equal(contributionScenario({ fixed: 2001, price: 50, variable: 30 }).units, 101);
  assert.equal(contributionScenario({ fixed: 0, price: 50, variable: 30 }).units, 0);
});
test('zero and negative contribution do not produce finite break-even', () => {
  assert.equal(contributionScenario({ fixed: 2000, price: 30, variable: 30 }).units, null);
  assert.equal(contributionScenario({ fixed: 2000, price: 20, variable: 30 }).units, null);
  assert.throws(() => contributionScenario({ fixed: -1, price: 50, variable: 30 }));
  assert.throws(() => contributionScenario({ fixed: 2000, price: 0, variable: 30 }));
  assert.throws(() => contributionScenario({ fixed: 2000, price: '', variable: 30 }));
});
test('decimal contributions do not incorrectly round exact break-even up', () => {
  assert.equal(contributionScenario({ fixed: 0.3, price: 0.3, variable: 0.2 }).units, 3);
  assert.equal(contributionScenario({ fixed: 0.30001, price: 0.3, variable: 0.2 }).units, 4);
});
test('expense report reconciles rows, totals and sign convention', () => {
  const result = expenseVariance([
    { name: 'Operations', budget: 3000, actual: 3300 },
    { name: 'Marketing', budget: 2000, actual: 1800 },
    { name: 'Software', budget: 1000, actual: 1000 },
  ]);
  assert.equal(result.budget, 6000);
  assert.equal(result.actual, 6100);
  assert.equal(result.variance, 100);
  assert.deepEqual(result.rows.map(r => r.direction), ['adverse', 'favourable', 'on budget']);
  assert.ok(Math.abs(result.percent - 100 / 6000 * 100) < 1e-9);
});
test('zero budget has no percentage baseline; invalid rows fail', () => {
  assert.equal(expenseVariance([{ name: 'New', budget: 0, actual: 100 }]).percent, null);
  assert.throws(() => expenseVariance([]));
  assert.throws(() => expenseVariance([{ name: '', budget: 1, actual: 1 }]));
  assert.throws(() => expenseVariance([{ name: 'Bad', budget: NaN, actual: 1 }]));
});
