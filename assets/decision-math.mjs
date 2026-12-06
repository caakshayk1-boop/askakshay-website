// Pure educational calculations. No network, persistence, AI calls or advice.
function amount(value, label, positive = false) {
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && !value.trim())) {
    throw new Error(`${label}: enter a number.`);
  }
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0 || result > 1e12 || (positive && result === 0)) {
    throw new Error(`${label}: use a ${positive ? 'positive' : 'non-negative'} number up to 1 trillion.`);
  }
  return result;
}

export function cashScenario({ sale, cost, collected }) {
  sale = amount(sale, 'Sale');
  cost = amount(cost, 'Direct cost paid');
  collected = amount(collected, 'Cash collected');
  if (collected > sale) throw new Error('Cash collected cannot exceed this sale. Advances are outside this example.');
  return { profit: sale - cost, cash: collected - cost, receivable: sale - collected };
}

export function contributionScenario({ fixed, price, variable }) {
  fixed = amount(fixed, 'Monthly fixed costs');
  price = amount(price, 'Price per unit', true);
  variable = amount(variable, 'Variable cost per unit');
  const contribution = price - variable;
  const margin = contribution / price * 100;
  let units = null;
  if (contribution > 0) {
    const ratio = fixed / contribution;
    if (!Number.isFinite(ratio) || ratio > Number.MAX_SAFE_INTEGER) {
      throw new Error('This scenario exceeds the calculator’s safe numeric range. Use a larger contribution or smaller fixed cost.');
    }
    // Avoid a spurious extra unit from binary decimal arithmetic at exact integers.
    units = fixed === 0 ? 0 : Math.max(1, Math.ceil(ratio - Number.EPSILON * Math.max(1, ratio) * 4));
  }
  return { contribution, margin, units };
}

export function expenseVariance(input) {
  if (!Array.isArray(input) || !input.length || input.length > 100) {
    throw new Error('Use between 1 and 100 expense rows.');
  }
  const rows = input.map(row => {
    if (!row || typeof row.name !== 'string' || !row.name.trim() || row.name.length > 80) {
      throw new Error('Each expense row needs a name of 1–80 characters.');
    }
    const budget = amount(row.budget, 'Budget');
    const actual = amount(row.actual, 'Actual');
    const variance = actual - budget;
    return { name: row.name, budget, actual, variance, percent: budget ? variance / budget * 100 : null,
      direction: variance > 0 ? 'adverse' : variance < 0 ? 'favourable' : 'on budget' };
  });
  const budget = rows.reduce((sum, row) => sum + row.budget, 0);
  const actual = rows.reduce((sum, row) => sum + row.actual, 0);
  return { rows, budget, actual, variance: actual - budget, percent: budget ? (actual - budget) / budget * 100 : null };
}
