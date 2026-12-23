import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const F = createRequire(import.meta.url)('./assets/finance-math.js');
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
// Month by month, the slow way.
const ledger = (p, m, r, perYear, years) => { const i = (1 + r / perYear) ** (perYear / 12) - 1; let b = p; for (let k = 0; k < years * 12; k++) b = b * (1 + i) + m; return b; };

test('savings add every monthly deposit, whatever the compounding', () => {
  for (const perYear of [12, 4, 2, 1]) near(F.savings(10000, 500, 0.08, perYear, 10), ledger(10000, 500, 0.08, perYear, 10));
  near(F.savings(1000, 0, 0.1, 1, 2), 1210);
  assert.equal(F.savings(1000, 100, 0, 12, 1), 2200);
});
test('inflation divides buying power', () => { near(F.realValue(110, 0.1, 1), 100); near(F.realValue(100, 0.035, 20), 50.26); });
test('NPV and IRR agree, below zero too', () => {
  near(F.npv([50000, 60000, 70000], 100000, 0.1), 47633.36, 0.01);
  const loss = F.irr([40, 40], 100); near(F.npv([40, 40], 100, loss), 0, 1e-6); assert.ok(loss < 0);
  near(F.irr([110], 100), 0.1, 1e-9);
  assert.equal(F.irr([-5, -5], 100), null); assert.equal(F.irr([10], 0), null);
});
test('terminal value needs growth below the discount rate', () => {
  near(F.terminalValue([100], 0.1, 0.02), 100 * 1.02 / 0.08 / 1.1, 1e-9);
  assert.equal(F.terminalValue([100], 0.03, 0.03), null); assert.equal(F.terminalValue([], 0.1, 0), null);
});
test('a loan ends at zero and interest adds up', () => {
  const l = F.loan(270000, 0.045, 30); near(l.payment, 1368.05); near(l.at(360).balance, 0); near(l.at(360).interest, l.total - 270000, 0.01);
  let b = 270000, paid = 0; for (let k = 0; k < 120; k++) { const i = b * 0.045 / 12; paid += i; b -= l.payment - i; }
  near(l.at(120).balance, b); near(l.at(120).interest, paid);
  assert.equal(F.loan(1200, 0, 1).payment, 100);
});
test('extra working years count new deposits and inflation', () => {
  const base = { saved: 50000, monthly: 1000, annual: 0.07, inflation: 0.03, need: 5000, years: 30 };
  const y = F.extraYears(base), ok = (t) => F.savings(50000, 1000, 0.07, 12, t) >= 5000 * 300 * 1.03 ** t;
  assert.ok(y > 0 && ok(30 + y) && !ok(29 + y));
  assert.equal(F.extraYears({ ...base, monthly: 0, saved: 0 }), null);
});
