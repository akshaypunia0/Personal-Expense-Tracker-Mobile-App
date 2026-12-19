import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { migrate } from '../src/database/migrations.js';
import { SCHEMA_V1 } from '../src/database/schema.js';
import { readMonth, readPreferences, savePreference, deleteCategory, saveCategory,
  saveTransaction, deleteTransaction } from '../src/repositories/ledger.js';
import { exportBackup, exportCsv, restoreBackup, validateBackup } from '../src/services/backup.js';
import { CATEGORY_STYLES } from '../src/constants/categories.js';
import { spendingState, summarize } from '../src/services/analytics.js';
import { BUDGET, EXPENSE, transactionFromForm } from '../src/services/validation.js';
import { parseAmount, money, percent } from '../src/utils/currency.js';
import { shiftMonth, validDate } from '../src/utils/date.js';

function sqlite(path = ':memory:') {
  const native = new DatabaseSync(path);
  return {
    close: () => native.close(),
    execAsync: async sql => native.exec(sql),
    getFirstAsync: async (sql, ...args) => native.prepare(sql).get(...args) ?? null,
    getAllAsync: async (sql, ...args) => native.prepare(sql).all(...args),
    runAsync: async (sql, ...args) => {
      const { lastInsertRowid, changes } = native.prepare(sql).run(...args);
      return { lastInsertRowId: Number(lastInsertRowid), changes: Number(changes) };
    },
    withTransactionAsync: async action => {
      native.exec('BEGIN');
      try {
        await action();
        native.exec('COMMIT');
      } catch (error) {
        native.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

function entry(amount, options = {}) {
  return transactionFromForm({ amount, type: BUDGET, title: 'Initial budget', note: '',
    categoryId: null, date: '2026-12-01', ...options });
}

test('paise parsing, display, calendar and form validation', () => {
  assert.equal(parseAmount('100.50'), 10050);
  assert.equal(parseAmount('100,50'), 10050);
  assert.equal(parseAmount('.01'), 1);
  assert.equal(money(-1000050), '−₹10,000.50');
  for (const value of ['0', '-5', '1e3', '12.333', '', '1000000000', '100000000.123', '1,000.50']) {
    assert.throws(() => parseAmount(value));
  }
  assert.throws(() => entry('45', { type: EXPENSE }), /category/);
  assert.throws(() => entry('45', { title: ' ' }), /title/);
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.ok(validDate('2028-02-29'));
  assert.ok(!validDate('2026-02-29'));
  assert.ok(!validDate('2026-99-99'));
});

test('budget state thresholds', () => {
  assert.equal(spendingState(summarize(100, 79)), 'normal');
  assert.equal(spendingState(summarize(100, 80)), 'near');
  assert.equal(spendingState(summarize(100, 100)), 'exhausted');
  assert.equal(spendingState(summarize(100, 101)), 'over');
  assert.deepEqual(summarize(0, 5), {
    totalBudget: 0, totalExpenses: 5, remainingBalance: -5, utilization: null
  });
  assert.equal(percent(0.004), '<0.01%');
  assert.equal(percent(99.999), '>99.99%');
  assert.equal(percent(100.001), '>100%');
});

test('monthly ledger, category restrictions, edits, deletes, trends and persistence', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'monthmark-'));
  const file = join(folder, 'ledger.db');
  let db = sqlite(file);
  t.after(async () => {
    db.close();
    await rm(folder, { recursive: true, force: true });
  });
  await migrate(db);
  const balance = async month => (await readMonth(db, month ?? '2026-12')).summary.remainingBalance;
  const december = () => readMonth(db, '2026-12');
  assert.equal((await december()).transactions.length, 0);
  assert.equal((await december()).breakdown.length, 0);
  assert.equal(spendingState((await december()).summary), 'empty');
  const budgetId = await saveTransaction(db, entry('10000'));
  const expenseId = await saveTransaction(db, entry('100', { type: EXPENSE, categoryId: 1 }));
  assert.equal(await balance(), 990000);
  await saveTransaction(db, entry('2000', { title: 'Extra money' }));
  assert.equal(await balance(), 1190000);
  const categoryId = await saveCategory(db, { name: 'Daily Office Bus Travel', ...CATEGORY_STYLES[1] });
  await assert.rejects(saveCategory(db, { name: 'daily office bus travel', ...CATEGORY_STYLES[1] }), /already exists/);
  const bus = amount => entry(amount, { type: EXPENSE, categoryId, date: '2026-12-31' });
  const busId = await saveTransaction(db, bus('50'));
  assert.equal(await balance(), 1185000);
  const { summary, daily, monthly, breakdown } = await december();
  assert.deepEqual(summary, { totalBudget: 1200000, totalExpenses: 15000, remainingBalance: 1185000, utilization: 1.25 });
  assert.equal(daily[30].amount, 5000);
  assert.equal(monthly.at(-1).amount, 15000);
  assert.equal(breakdown[0].name, 'Food');
  await assert.rejects(deleteCategory(db, categoryId), /Existing expenses/);
  await saveTransaction(db, bus('75.25'), busId);
  assert.equal(await balance(), 1182475);
  await deleteTransaction(db, expenseId);
  assert.equal(await balance(), 1192475);
  await saveTransaction(db, { ...bus('75.25'), transaction_date: '2027-01-01' }, busId);
  assert.equal((await december()).lastRecordedMonth, '2027-01');
  assert.equal(await balance(), 1200000);
  assert.equal(await balance('2027-01'), -7525);
  assert.equal(spendingState((await readMonth(db, '2027-01')).summary), 'over');
  await saveTransaction(db, entry('9000'), budgetId);
  await savePreference(db, 'theme', 'dark');
  db.close();
  db = sqlite(file);
  await migrate(db);
  assert.equal(await balance(), 1100000);
  assert.equal(await balance('2027-01'), -7525);
  assert.equal((await readPreferences(db)).theme, 'dark');
  await saveCategory(db, { id: categoryId, name: 'Bus commute', ...CATEGORY_STYLES[1] });
  assert.equal((await readMonth(db, '2027-01')).transactions[0].category_name, 'Bus commute');
  await deleteTransaction(db, busId);
  await deleteCategory(db, categoryId);
  assert.equal(await balance('2027-01'), 0);
  assert.equal((await december()).lastRecordedMonth, '2026-12');
});

test('backup round trip, invalid backup, CSV safety and rollback', async t => {
  const db = sqlite();
  t.after(db.close);
  await migrate(db);
  await saveTransaction(db, entry('1200.01', { title: '=SUM(1,1)' }));
  await saveTransaction(db, entry('33.33', { type: EXPENSE, categoryId: 1, note: 'a "quote", then a comma' }));
  await saveTransaction(db, { ...entry('0.01', { type: EXPENSE, categoryId: 1 }), note: '\u00A0=1+1' });
  const text = await exportBackup(db);
  const backup = validateBackup(text);
  assert.match(await exportCsv(db), /"'=SUM\(1,1\)"/);
  assert.match(await exportCsv(db), /a ""quote"", then a comma/);
  assert.match(await exportCsv(db), /"'\u00A0=1\+1"/);
  const invalid = JSON.parse(text);
  invalid.transactions[1].category_id = 999;
  assert.throws(() => validateBackup(JSON.stringify(invalid)), /valid Monthmark/);
  await assert.rejects(restoreBackup(db, invalid), /FOREIGN KEY/);
  assert.equal(await exportBackup(db), text);
  await deleteTransaction(db, 1);
  await restoreBackup(db, backup);
  assert.equal(await exportBackup(db), text);
  assert.equal((await readMonth(db, '2026-12')).summary.remainingBalance, 116667);
});

test('restoring large IDs preserves category links and allows new entries', async t => {
  const db = sqlite();
  t.after(db.close);
  await migrate(db);
  await saveTransaction(db, entry('12', { type: EXPENSE, categoryId: 1 }));
  const backup = JSON.parse(await exportBackup(db));
  backup.categories[0].id = Number.MAX_SAFE_INTEGER;
  backup.transactions[0].id = Number.MAX_SAFE_INTEGER;
  backup.transactions[0].category_id = Number.MAX_SAFE_INTEGER;
  await restoreBackup(db, validateBackup(JSON.stringify(backup)));
  const { transactions, summary } = await readMonth(db, '2026-12');
  assert.equal(transactions[0].category_name, 'Food');
  assert.equal(summary.totalExpenses, 1200);
  assert.equal(await saveTransaction(db, entry('100')), 2);
  assert.ok(Number.isSafeInteger(await saveCategory(db, { name: 'New category', ...CATEGORY_STYLES[1] })));
});

test('discard invalid preference values while preserving a valid dark theme', async t => {
  const db = sqlite();
  t.after(db.close);
  await migrate(db);
  await savePreference(db, 'theme', 'dark');
  await db.runAsync('UPDATE preferences SET value = ? WHERE key = ?', 'unknown', 'dateFormat');
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?)', '__proto__', 'unknown');
  assert.deepEqual(await readPreferences(db), { theme: 'dark', dateFormat: 'written' });
});

test('migration preserves v1 rows and never reseeds removed categories', async t => {
  const db = sqlite();
  t.after(db.close);
  await db.execAsync(SCHEMA_V1 + 'PRAGMA user_version = 1;');
  await saveTransaction(db, entry('30'));
  await migrate(db);
  assert.equal((await readMonth(db, '2026-12')).summary.totalBudget, 3000);
  assert.deepEqual({ ...await readPreferences(db) }, { theme: 'light', dateFormat: 'written' });
  await migrate(db);
  assert.equal((await readMonth(db, '2026-12')).categories.length, 0);
  await db.execAsync('PRAGMA user_version = 99');
  await assert.rejects(migrate(db), /newer version/);
});
