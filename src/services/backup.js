import { categoryKey, categoryName, validId, validStyle, validateTransaction } from './validation.js';
import { MAX_MONTH_TOTAL, decimalAmount } from '../utils/currency.js';

const FORMAT = 'monthmark-backup';
const INVALID = 'This file is not a valid Monthmark backup.';
export const MAX_BACKUP_BYTES = 32 * 1024 * 1024;
const categoryFields = ['id', 'name', 'color', 'icon', 'is_default', 'created_at', 'updated_at'];
const transactionFields = ['id', 'type', 'amount', 'title', 'category_id', 'note',
  'transaction_date', 'created_at', 'updated_at'];
const values = (row, fields) => fields.map(field => row[field]);

function timestamp(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}

function checkRow(row, ids) {
  if (!row || !validId(row.id) || ids.has(row.id) ||
    !timestamp(row.created_at) || !timestamp(row.updated_at)) throw new Error(INVALID);
  ids.add(row.id);
}

export function validateBackup(text) {
  try {
    const { format, version, categories, transactions } = JSON.parse(text);
    if (format !== FORMAT || version !== 1 || !Array.isArray(categories) ||
      !Array.isArray(transactions)) throw new Error(INVALID);
    const categoryIds = new Set();
    const names = new Set();
    for (const category of categories) {
      checkRow(category, categoryIds);
      const name = categoryName(category.name);
      const key = categoryKey(name);
      if (name !== category.name || names.has(key) || !validStyle(category.color, category.icon)
        || ![0, 1].includes(category.is_default)) throw new Error(INVALID);
      names.add(key);
    }

    const transactionIds = new Set();
    const totals = new Map();
    for (const row of transactions) {
      checkRow(row, transactionIds);
      validateTransaction(row);
      if (row.category_id !== null && !categoryIds.has(row.category_id)) throw new Error(INVALID);
      const key = row.type + row.transaction_date.slice(0, 7);
      const total = (totals.get(key) ?? 0) + row.amount;
      if (total > MAX_MONTH_TOTAL) throw new Error(INVALID);
      totals.set(key, total);
    }
    return { categories, transactions };
  } catch {
    throw new Error(INVALID);
  }
}

export async function exportBackup(db) {
  const categories = await db.getAllAsync('SELECT ' + categoryFields.join(', ') + ' FROM categories ORDER BY id');
  const transactions = await db.getAllAsync('SELECT ' + transactionFields.join(', ') + ' FROM transactions ORDER BY id');
  return JSON.stringify({ format: FORMAT, version: 1, categories, transactions });
}

function restoredIds(rows) {
  // Leave enough room for SQLite to allocate new IDs that JavaScript can represent exactly.
  if (rows.every(row => row.id < 2 ** 48)) return null;
  return new Map([...rows].sort((first, second) => first.id - second.id)
    .map((row, index) => [row.id, index + 1]));
}

export async function restoreBackup(db, backup) {
  const categoryIds = restoredIds(backup.categories);
  const transactionIds = restoredIds(backup.transactions);
  await db.withTransactionAsync(async () => {
    await db.execAsync(`DELETE FROM transactions; DELETE FROM categories;
      DELETE FROM sqlite_sequence WHERE name IN ('categories', 'transactions');`);
    for (const row of backup.categories) {
      const category = categoryIds ? { ...row, id: categoryIds.get(row.id) } : row;
      await db.runAsync(`INSERT INTO categories
        (id, name, color, icon, is_default, created_at, updated_at, name_key)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, ...values(category, categoryFields), categoryKey(row.name));
    }
    for (const row of backup.transactions) {
      const entry = { ...row, id: transactionIds?.get(row.id) ?? row.id,
        category_id: categoryIds?.get(row.category_id) ?? row.category_id };
      await db.runAsync(`INSERT INTO transactions
        (id, type, amount, title, category_id, note, transaction_date, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, ...values(entry, transactionFields));
    }
  });
}

function csvCell(value) {
  const raw = String(value ?? '');
  const text = /^[\s\u0000-\u0020]*[=+\-@\t\r\n]/.test(raw) ? "'" + raw : raw;
  return '"' + text.replaceAll('"', '""') + '"';
}

export async function exportCsv(db) {
  const rows = await db.getAllAsync(`SELECT t.transaction_date, t.type, t.amount, t.title, c.name, t.note
    FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
    ORDER BY t.transaction_date DESC, t.id DESC`);
  const header = 'Date,Type,Amount (INR),Title,Category,Note';
  const data = rows.map(row => [
    row.transaction_date, row.type, decimalAmount(row.amount), row.title, row.name, row.note
  ].map(csvCell).join(','));
  return '\uFEFF' + [header, ...data].join('\r\n') + '\r\n';
}
