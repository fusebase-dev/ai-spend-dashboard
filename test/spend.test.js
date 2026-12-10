import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUsage, lastDate, rowsOfMonth, total, totalBy } from '../src/spend.js';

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

test('puts the largest cost first', () => {
  assert.deepEqual(totalBy(rows, 'model'), [['gpt-codex', 30], ['claude-opus', 15]]);
});
