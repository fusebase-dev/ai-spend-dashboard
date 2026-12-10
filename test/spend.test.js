import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUsage, lastDate, rowsOfMonth, total, totalBy, forecastMonth } from '../src/spend.js';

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

test('puts the largest cost first', () => {
  assert.deepEqual(totalBy(rows, 'model'), [['gpt-codex', 30], ['claude-opus', 15]]);
});
