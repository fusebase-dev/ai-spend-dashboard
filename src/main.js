import { parseUsage, lastDate, rowsOfMonth, total, totalBy, forecastMonth, formatUsd } from './spend.js';

const response = await fetch('data/usage.csv');
const rows = parseUsage(await response.text());
const today = lastDate(rows);
const monthRows = rowsOfMonth(rows, today.slice(0, 7));

document.querySelector('#today').textContent = `Data up to ${today}`;
document.querySelector('#month-total').textContent = formatUsd(total(monthRows));
document.querySelector('#today-total').textContent = formatUsd(total(monthRows.filter((row) => row.date === today)));

const forecast = forecastMonth(rows, today);
document.querySelector('#forecast').textContent = formatUsd(forecast);
setupBudget(forecast);

renderDays();
renderBars('#by-model', totalBy(monthRows, 'model'));
renderBars('#by-team', totalBy(monthRows, 'team'));

function setupBudget(forecast) {
  const input = document.querySelector('#budget');
  const warning = document.querySelector('#warning');
  input.value = localStorage.getItem('monthlyBudget') ?? '';
  const update = () => {
    const budget = Number(input.value);
    const valid = input.value !== '' && budget >= 0;
    if (valid) localStorage.setItem('monthlyBudget', String(budget));
    else localStorage.removeItem('monthlyBudget');
    const over = valid ? forecast - budget : 0;
    warning.hidden = !(over > 0);
    const money = (v) => (v < 1 ? v.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : formatUsd(v));
    warning.textContent = 'Forecast is ' + money(over) + ' over the ' + formatUsd(budget) + ' budget.';
  };
  input.addEventListener('input', update);
  update();
}

function renderDays() {
  const days = totalBy(rows, 'date').sort((a, b) => a[0].localeCompare(b[0])).slice(-30);
  const max = Math.max(...days.map(([, cost]) => cost));
  document.querySelector('#days').replaceChildren(
    ...days.map(([date, cost]) => {
      const bar = document.createElement('div');
      bar.style.height = `${(cost / max) * 100}%`;
      bar.title = `${date}: ${formatUsd(cost)}`;
      bar.classList.toggle('current', date.startsWith(today.slice(0, 7)));
      return bar;
    }),
  );
}

function renderBars(selector, totals) {
  const max = totals[0][1];
  document.querySelector(selector).replaceChildren(
    ...totals.map(([name, cost]) => {
      const item = document.createElement('li');
      const label = document.createElement('span');
      const value = document.createElement('strong');
      const bar = document.createElement('i');
      label.textContent = name;
      value.textContent = formatUsd(cost);
      bar.style.width = `${(cost / max) * 100}%`;
      item.append(label, value, bar);
      return item;
    }),
  );
}
