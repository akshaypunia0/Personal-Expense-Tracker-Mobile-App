import { CATEGORY_STYLES } from '../constants/categories.js';
import { MAX_AMOUNT, parseAmount } from '../utils/currency.js';
import { validDate } from '../utils/date.js';

export const BUDGET = 'budget_addition';
export const EXPENSE = 'expense';

export function validId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function categoryName(name) {
  const text = name.trim().normalize('NFC');
  if (!text || text.length > 48) throw new Error('Enter a category name of 1–48 characters.');
  return text;
}

export const categoryKey = name => name.toUpperCase().toLowerCase().normalize('NFC');

export function validStyle(color, icon) {
  return CATEGORY_STYLES.some(style => style.color === color && style.icon === icon);
}

export function validateTransaction(row) {
  if (![BUDGET, EXPENSE].includes(row.type)) throw new Error('Invalid transaction type.');
  if (!Number.isSafeInteger(row.amount) || row.amount <= 0 || row.amount > MAX_AMOUNT) {
    throw new Error('Invalid amount.');
  }
  if (!validDate(row.transaction_date)) throw new Error('Select a valid date.');
  if (row.type === BUDGET && (typeof row.title !== 'string' || !row.title.trim() ||
      row.title.length > 72 || row.category_id !== null || row.note !== null)) {
    throw new Error('Enter a budget title of 1–72 characters.');
  }
  if (row.type === EXPENSE && (!validId(row.category_id) || row.title !== null)) {
    throw new Error('Select an expense category.');
  }
  if (row.note !== null && (typeof row.note !== 'string' || row.note.length > 200)) {
    throw new Error('Notes can contain up to 200 characters.');
  }
  return row;
}

export function transactionFromForm(form) {
  const expense = form.type === EXPENSE;
  return validateTransaction({
    type: form.type,
    amount: parseAmount(form.amount),
    title: expense ? null : form.title.trim(),
    category_id: expense ? form.categoryId : null,
    note: expense ? form.note.trim() || null : null,
    transaction_date: form.date
  });
}
