// Pure functions. The page and the tests use the same code.

export function parseUsage(csv) {
  const [, ...lines] = csv.trim().split('\n');
  return lines.map((line) => {
    const [date, team, model, tokens, cost] = line.split(',');
    return { date, team, model, tokens: Number(tokens), cost: Number(cost) };
  });
}

// "Today" is the last day in the data, so the sample data always looks the same.
export function lastDate(rows) {
  return rows.reduce((last, row) => (row.date > last ? row.date : last), '');
}

export function rowsOfMonth(rows, month) {
  return rows.filter((row) => row.date.startsWith(month));
}

export function total(rows) {
  return rows.reduce((sum, row) => sum + row.cost, 0);
}

// Returns [[name, cost], ...], the largest cost first.
export function totalBy(rows, key) {
  const totals = new Map();
  for (const row of rows) {
    totals.set(row[key], (totals.get(row[key]) ?? 0) + row.cost);
  }
  return [...totals].sort((a, b) => b[1] - a[1]);
}

export function formatUsd(value) {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}
