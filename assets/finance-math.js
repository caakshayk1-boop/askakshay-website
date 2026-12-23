// Formulas shared by the calculators, NPV and viability pages. Rates are fractions: 0.08 is 8%.
// Tested in finance-math.test.mjs.
((api) => {
  const annuity = (i, n) => (i === 0 ? n : (Math.pow(1 + i, n) - 1) / i);
  // The monthly rate that matches a yearly rate compounded `perYear` times.
  const monthlyRate = (annual, perYear) => Math.pow(1 + annual / perYear, perYear / 12) - 1;
  // A deposit now and one at the end of every month.
  const savings = (deposit, monthly, annual, perYear, years) => {
    const i = monthlyRate(annual, perYear), n = Math.round(years * 12);
    return deposit * Math.pow(1 + i, n) + monthly * annuity(i, n);
  };
  const realValue = (amount, inflation, years) => amount / Math.pow(1 + inflation, years);
  const npv = (flows, investment, rate) => flows.reduce((sum, cf, i) => sum + cf / Math.pow(1 + rate, i + 1), -investment);
  // Null when no single rate between -99% and 1,000% brings NPV to zero.
  const irr = (flows, investment) => {
    let lo = -0.99, hi = 10;
    if (!(npv(flows, investment, lo) > 0 && npv(flows, investment, hi) < 0)) return null;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (npv(flows, investment, mid) > 0) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  // Null when growth is not below the discount rate: the perpetuity then has no finite value.
  const terminalValue = (flows, rate, growth) => (!flows.length || rate <= growth ? null
    : flows[flows.length - 1] * (1 + growth) / (rate - growth) / Math.pow(1 + rate, flows.length));
  const loan = (principal, annual, years) => {
    const i = annual / 12, n = Math.round(years * 12), payment = principal / ((1 - Math.pow(1 + i, -n)) / i || n);
    const at = (month) => {
      const balance = month >= n ? 0 : principal * Math.pow(1 + i, month) - payment * annuity(i, month);
      return { balance, interest: payment * month - (principal - balance) };
    };
    return { payment, total: payment * n, at };
  };
  // Whole years of extra work until savings cover 25 times the yearly need in that year's money.
  const extraYears = ({ saved, monthly, annual, inflation, need, years }) => {
    for (let extra = 0; extra <= 60; extra++) {
      const t = years + extra;
      if (savings(saved, monthly, annual, 12, t) >= need * 300 * Math.pow(1 + inflation, t)) return extra;
    }
    return null;
  };
  Object.assign(api, { savings, realValue, npv, irr, terminalValue, loan, extraYears });
})(typeof module === 'object' ? module.exports : (window.FinanceMath = {}));
