import { cashScenario, contributionScenario, expenseVariance } from './decision-math.mjs';

const money = value => Number.isFinite(value) ? new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value) : '—';
const percent = value => Number.isFinite(value) ? `${money(value)}%` : 'n/a';

function formValues(form) {
  return Object.fromEntries([...form.querySelectorAll('input[name]')].map(input => [input.name, input.value]));
}

function clearResults(form) {
  form.querySelectorAll('[data-result]').forEach(node => { node.textContent = '—'; node.classList.remove('negative'); });
  const status = form.querySelector('[data-tool-status]');
  if (status) status.textContent = '';
}

function showError(form, error) {
  clearResults(form);
  const node = form.querySelector('[data-tool-error]');
  if (node) node.textContent = error instanceof Error ? error.message : 'Check the inputs and try again.';
}

function setResult(form, name, value) {
  const node = form.querySelector(`[data-result="${name}"]`);
  if (!node) return;
  node.textContent = value;
  node.classList.toggle('negative', typeof value === 'string' && value.startsWith('−'));
}

function wire(form) {
  form.hidden = false;
  const initial = Object.fromEntries([...form.querySelectorAll('input[name]')].map(input => [input.name, input.value]));
  form.addEventListener('input', () => {
    const error = form.querySelector('[data-tool-error]');
    if (error) error.textContent = '';
    clearResults(form);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const values = formValues(form);
      if (form.dataset.calculator === 'cash') {
        const result = cashScenario(values);
        setResult(form, 'profit', money(result.profit));
        setResult(form, 'cash', result.cash < 0 ? `−${money(Math.abs(result.cash))}` : money(result.cash));
        setResult(form, 'receivable', money(result.receivable));
        form.querySelector('[data-tool-status]').textContent = 'Result: collection changes cash and receivable, not gross profit.';
      } else if (form.dataset.calculator === 'contribution') {
        const result = contributionScenario(values);
        setResult(form, 'contribution', money(result.contribution));
        setResult(form, 'margin', percent(result.margin));
        setResult(form, 'units', result.units === null ? 'No finite break-even' : money(result.units));
        form.querySelector('[data-tool-status]').textContent = result.units === null ? 'Contribution is zero or negative. More units do not cover fixed costs under this model.' : 'Break-even is rounded up to a whole unit.';
      } else if (form.dataset.calculator === 'expense') {
        const rows = [1, 2, 3].map(index => ({ name: form.querySelector(`[name="name${index}"]`).value, budget: form.querySelector(`[name="budget${index}"]`).value, actual: form.querySelector(`[name="actual${index}"]`).value }));
        const result = expenseVariance(rows);
        setResult(form, 'budget', money(result.budget));
        setResult(form, 'actual', money(result.actual));
        setResult(form, 'variance', result.variance < 0 ? `−${money(Math.abs(result.variance))}` : money(result.variance));
        setResult(form, 'percent', percent(result.percent));
        form.querySelector('[data-tool-status]').textContent = 'Adverse variance means actual expense is above budget. A zero budget has no percentage baseline.';
      }
      const error = form.querySelector('[data-tool-error]');
      if (error) error.textContent = '';
    } catch (error) { showError(form, error); }
  });
  const reset = form.querySelector('[data-reset-example]');
  if (reset) reset.addEventListener('click', () => {
    Object.entries(initial).forEach(([name, value]) => { const input = form.querySelector(`[name="${name}"]`); if (input) input.value = value; });
    const error = form.querySelector('[data-tool-error]');
    if (error) error.textContent = '';
    clearResults(form);
  });
}

document.querySelectorAll('[data-calculator]').forEach(wire);
document.querySelectorAll('[data-theme-switch]').forEach(button => {
  button.textContent = document.documentElement.dataset.theme === 'light' ? 'Dark' : 'Light';
  button.addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  button.textContent = next === 'light' ? 'Dark' : 'Light';
  button.setAttribute('aria-label', `Switch to ${next === 'light' ? 'dark' : 'light'} theme`);
  try { localStorage.setItem('theme', next); } catch {}
  });
});
