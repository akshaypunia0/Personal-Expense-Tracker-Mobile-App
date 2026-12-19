import { monthRange, shiftMonth } from '../utils/date.js';
import { MAX_MONTH_TOTAL } from '../utils/currency.js';
import { categoryKey, categoryName, validStyle, validateTransaction } from '../services/validation.js';
import { dailyTrend, monthlyTrend, summarize } from '../services/analytics.js';
import { DEFAULT_PREFERENCES, PREFERENCES } from '../constants/preferences.js';

const transactionRows = `SELECT t.*, c.name AS category_name, c.color, c.icon
  FROM transactions t LEFT JOIN categories c ON c.id = t.category_id`;

export async function readMonth(db, month) {
  const [start, end] = monthRange(month);
  const transactions = await db.getAllAsync(transactionRows + `
    WHERE t.transaction_date >= ? AND t.transaction_date < ?
    ORDER BY t.transaction_date DESC, t.id DESC`, start, end);
  const categories = await db.getAllAsync(`SELECT c.id, c.name, c.color, c.icon,
      COALESCE(SUM(t.amount), 0) AS spent
    FROM categories c LEFT JOIN transactions t
      ON t.category_id = c.id AND t.transaction_date >= ? AND t.transaction_date < ?
    GROUP BY c.id ORDER BY c.name COLLATE NOCASE, c.id`, start, end);
  const totals = await db.getFirstAsync(`SELECT
    COALESCE(SUM(CASE WHEN type = 'budget_addition' THEN amount END), 0) AS budget,
    COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS spent
    FROM transactions WHERE transaction_date >= ? AND transaction_date < ?`, start, end);
  const daily = await db.getAllAsync(`SELECT CAST(substr(transaction_date, 9) AS INTEGER) AS day,
    SUM(amount) AS amount FROM transactions
    WHERE type = 'expense' AND transaction_date >= ? AND transaction_date < ? GROUP BY day`, start, end);
  const monthly = await db.getAllAsync(`SELECT substr(transaction_date, 1, 7) AS month,
    SUM(amount) AS amount FROM transactions
    WHERE type = 'expense' AND transaction_date >= ? AND transaction_date < ? GROUP BY month`,
    shiftMonth(month, -5) + '-01', end);
  const { lastDate } = await db.getFirstAsync('SELECT MAX(transaction_date) AS lastDate FROM transactions');
  return {
    transactions, categories, summary: summarize(totals.budget, totals.spent),
    breakdown: categories.filter(row => row.spent > 0).sort((a, b) => b.spent - a.spent),
    daily: dailyTrend(month, daily), monthly: monthlyTrend(month, monthly),
    lastRecordedMonth: lastDate?.slice(0, 7) ?? null
  };
}

export async function saveTransaction(db, entry, id = null) {
  const { type, amount, title, category_id, note, transaction_date } = validateTransaction(entry);
  if (category_id !== null && !await db.getFirstAsync('SELECT id FROM categories WHERE id = ?', category_id)) {
    throw new Error('That category no longer exists. Select another category.');
  }
  const [start, end] = monthRange(transaction_date.slice(0, 7));
  const { total } = await db.getFirstAsync(`SELECT COALESCE(SUM(amount), 0) AS total
    FROM transactions WHERE type = ? AND transaction_date >= ? AND transaction_date < ? AND id != ?`,
    type, start, end, id ?? -1);
  if (total + amount > MAX_MONTH_TOTAL) throw new Error('This amount exceeds the monthly total limit.');
  const now = new Date().toISOString();
  const values = [type, amount, title, category_id, note, transaction_date];
  if (id === null) {
    const result = await db.runAsync(`INSERT INTO transactions
      (type, amount, title, category_id, note, transaction_date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, ...values, now, now);
    return result.lastInsertRowId;
  }
  const { changes } = await db.runAsync(`UPDATE transactions SET type = ?, amount = ?, title = ?,
    category_id = ?, note = ?, transaction_date = ?, updated_at = ? WHERE id = ?`, ...values, now, id);
  if (!changes) throw new Error('This transaction no longer exists.');
  return id;
}

export const readTransaction = (db, id) => db.getFirstAsync(transactionRows + ' WHERE t.id = ?', id);
export const deleteTransaction = (db, id) => db.runAsync('DELETE FROM transactions WHERE id = ?', id);

export async function saveCategory(db, category) {
  const { id, color, icon } = category;
  const name = categoryName(category.name);
  const key = categoryKey(name);
  if (!validStyle(color, icon)) throw new Error('Select a category icon.');
  const existing = await db.getFirstAsync('SELECT id FROM categories WHERE name_key = ?', key);
  if (existing && existing.id !== id) throw new Error('A category with this name already exists.');
  const now = new Date().toISOString();
  if (id == null) {
    const result = await db.runAsync(`INSERT INTO categories (name, name_key, color, icon, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)`, name, key, color, icon, now, now);
    return result.lastInsertRowId;
  }
  const { changes } = await db.runAsync(`UPDATE categories SET name = ?, name_key = ?, color = ?, icon = ?,
    updated_at = ? WHERE id = ?`, name, key, color, icon, now, id);
  if (!changes) throw new Error('This category no longer exists.');
  return id;
}

export async function deleteCategory(db, id) {
  if (await db.getFirstAsync('SELECT id FROM transactions WHERE category_id = ? LIMIT 1', id)) {
    throw new Error('Existing expenses use this category. Move those expenses to another category first.');
  }
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

export async function readPreferences(db) {
  const rows = await db.getAllAsync('SELECT key, value FROM preferences');
  const preferences = { ...DEFAULT_PREFERENCES };
  for (const { key, value } of rows) {
    if (Object.hasOwn(PREFERENCES, key) && Object.hasOwn(PREFERENCES[key], value)) preferences[key] = value;
  }
  return preferences;
}

export async function savePreference(db, key, value) {
  if (!Object.hasOwn(PREFERENCES, key) || !Object.hasOwn(PREFERENCES[key], value)) {
    throw new Error('Invalid preference.');
  }
  await db.runAsync(`INSERT INTO preferences (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value`, key, value);
}
