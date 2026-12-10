import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUsage, lastDate, rowsOfMonth, total, totalBy, forecastMonth, budgetWarning } from '../src/spend.js';

test('budgetWarning shows amount and percentage', () => {
  assert.equal(budgetWarning(1620, 1500), 'Forecast is $120 over the $1,500 budget (8%).');
  assert.equal(budgetWarning(1500, 1500), null);
  assert.equal(budgetWarning(1000, 1500), null);
  assert.equal(budgetWarning(1500.4, 1500), 'Forecast is $0.40 over the $1,500 budget (<1%).');
  assert.equal(budgetWarning(50, 0), 'Forecast is $50 over the $0 budget.');
});

const rows = parseUsage(`date,team,model,tokens,cost_usd
2026-11-30,Platform,claude-opus,1000,5.00
2026-12-01,Platform,claude-opus,1000,10.00
2026-12-02,Mobile,gpt-codex,2000,30.00
`);

test('finds the last day in the data', () => {
  assert.equal(lastDate(rows), '2026-12-02');
});

test('adds the cost of one month', () => {
  assert.equal(total(rowsOfMonth(rows, '2026-12')), 40);
});

test('forecast prices weekends separately from weekdays', () => {
  const r = parseUsage('date,team,model,tokens,cost_usd\n2026-12-07,A,m,1,10\n2026-12-08,A,m,1,10\n');
  // Dec 1-8: 6 weekdays (spent 20), 2 weekend days with no rows (0). 17 weekdays and 6 weekend days remain.
  assert.ok(Math.abs(forecastMonth(r, '2026-12-08') - (20 + 17 * (20 / 6))) < 1e-9);
});

test('forecast prices non-zero weekends', () => {
  const r = parseUsage('date,team,model,tokens,cost_usd\n2026-12-05,A,m,1,4\n2026-12-06,A,m,1,4\n2026-12-07,A,m,1,10\n');
  // Dec 1-7: 5 weekdays (spent 10, avg 2), 2 weekend days (spent 8, avg 4). 18 weekdays and 6 weekend days remain.
  assert.ok(Math.abs(forecastMonth(r, '2026-12-07') - (18 + 18 * 2 + 6 * 4)) < 1e-9);
});

test('forecast uses the previous month for a kind of day not seen yet', () => {
  const lines = ['date,team,model,tokens,cost_usd'];
  for (let d = 1; d <= 31; d++) {
    const date = '2026-07-' + String(d).padStart(2, '0');
    const wk = [0, 6].includes(new Date(date + 'T00:00:00Z').getUTCDay());
    lines.push(`${date},A,m,1,${wk ? 40 : 180}`);
  }
  lines.push('2026-08-01,A,m,1,40'); // Saturday, no weekday seen yet
  const r = parseUsage(lines.join('\n') + '\n');
  // Aug 2026: 9 weekend days left at 40, 21 weekdays at 180.
  assert.ok(Math.abs(forecastMonth(r, '2026-08-01') - (40 + 9 * 40 + 21 * 180)) < 1e-9);
});

test('puts the largest cost first', () => {
  assert.deepEqual(totalBy(rows, 'model'), [['gpt-codex', 30], ['claude-opus', 15]]);
});
