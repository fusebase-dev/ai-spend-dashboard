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

function isWeekend(date) {
  const day = new Date(date + 'T00:00:00Z').getUTCDay();
  return day === 0 || day === 6;
}

// Forecast for the full month: spend so far plus the remaining days, priced at the
// average weekday or weekend day of the month so far. Days with no rows count as $0.
export function forecastMonth(rows, today) {
  const month = today.slice(0, 7);
  const [year, mon] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const cost = new Map(totalBy(rowsOfMonth(rows, month), 'date'));
  const sums = { weekday: 0, weekend: 0 };
  const counts = { weekday: 0, weekend: 0 };
  const remaining = { weekday: 0, weekend: 0 };
  let spent = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const date = month + '-' + String(d).padStart(2, '0');
    const kind = isWeekend(date) ? 'weekend' : 'weekday';
    if (date <= today) {
      const c = cost.get(date) ?? 0;
      sums[kind] += c;
      counts[kind] += 1;
      spent += c;
    } else {
      remaining[kind] += 1;
    }
  }
  // A kind of day that has not happened yet this month uses earlier months (days with no rows count as $0).
  const before = rows.filter((row) => row.date < month + '-01');
  const history = { weekday: [0, 0], weekend: [0, 0] };
  if (before.length) {
    const byDate = new Map(totalBy(before, 'date'));
    const first = before.reduce((m, r) => (r.date < m ? r.date : m), before[0].date);
    const end = new Date(month + '-01T00:00:00Z');
    for (let t = new Date(first + 'T00:00:00Z'); t < end; t.setUTCDate(t.getUTCDate() + 1)) {
      const date = t.toISOString().slice(0, 10);
      const h = history[isWeekend(date) ? 'weekend' : 'weekday'];
      h[0] += byDate.get(date) ?? 0;
      h[1] += 1;
    }
  }
  const overall = spent / Math.max(1, counts.weekday + counts.weekend);
  const average = (kind) => {
    if (counts[kind]) return sums[kind] / counts[kind];
    const [sum, n] = history[kind];
    return n ? sum / n : overall;
  };
  return spent + remaining.weekday * average('weekday') + remaining.weekend * average('weekend');
}

export function formatUsd(value) {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

// Warning text, or null when the forecast is within the budget.
export function budgetWarning(forecast, budget) {
  const over = forecast - budget;
  if (!(over > 0)) return null;
  const money = (v) => (v < 1 ? v.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : formatUsd(v));
  let text = 'Forecast is ' + money(over) + ' over the ' + formatUsd(budget) + ' budget';
  if (budget > 0) {
    const pct = (over / budget) * 100;
    text += pct < 1 ? ' (<1%)' : ` (${Math.round(pct)}%)`;
  }
  return text + '.';
}
