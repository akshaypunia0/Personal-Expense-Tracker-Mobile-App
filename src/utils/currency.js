export const MAX_AMOUNT = 99_999_999_999;
export const MAX_MONTH_TOTAL = 999_999_999_999_999;
const wholeNumber = new Intl.NumberFormat('en-IN');
const fraction = paise => String(paise % 100).padStart(2, '0');

export function parseAmount(value) {
  const text = value.trim().replace(',', '.');
  if (!/^(?:\d{1,9}(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) {
    throw new Error('Enter an amount with up to 9 digits and 2 decimal places.');
  }
  const [rupees, decimals = ''] = text.split('.');
  const paise = Number(rupees) * 100 + Number(decimals.padEnd(2, '0'));
  if (paise <= 0) throw new Error('Amount must be greater than zero.');
  return paise;
}

export function decimalAmount(paise) {
  return Math.floor(paise / 100) + '.' + fraction(paise);
}

export function money(paise) {
  const absolute = Math.abs(paise);
  const decimals = absolute % 100 ? '.' + fraction(absolute) : '';
  return (paise < 0 ? '−' : '') + '₹' + wholeNumber.format(Math.floor(absolute / 100)) + decimals;
}

export function percent(value) {
  if (value === null) return '—';
  if (value > 0 && value < 0.01) return '<0.01%';
  if (value > 99.99 && value < 100) return '>99.99%';
  if (value > 100 && value < 100.01) return '>100%';
  return value.toLocaleString('en-IN', { maximumFractionDigits: 2 }) + '%';
}
