export function localDate(date = new Date()) {
  return [String(date.getFullYear()).padStart(4, '0'), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

export function asDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(2000, 0, 1, 12);
  date.setFullYear(year, month - 1, day);
  return date;
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < '1900-01-01' || value > '9998-12-31') return false;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) === value;
}

export const currentMonth = () => localDate().slice(0, 7);

export function shiftMonth(month, offset) {
  const date = asDate(month + '-01');
  date.setMonth(date.getMonth() + offset);
  return localDate(date).slice(0, 7);
}

export function monthRange(month) {
  return [month + '-01', shiftMonth(month, 1) + '-01'];
}

export function monthLabel(month, short = false) {
  const options = short ? { month: 'short' } : { month: 'long', year: 'numeric' };
  return asDate(month + '-01').toLocaleDateString('en-IN', options);
}

export function formatDate(value, mode) {
  const [y, m, d] = value.split('-');
  if (mode === 'numeric') return d + '/' + m + '/' + y;
  if (mode === 'iso') return value;
  return d + ' ' + monthLabel(y + '-' + m, true) + ' ' + y;
}

export function daysInMonth(month) {
  const date = asDate(shiftMonth(month, 1) + '-01');
  date.setDate(0);
  return date.getDate();
}
