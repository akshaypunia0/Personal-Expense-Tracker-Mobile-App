import { DEFAULT_CATEGORIES } from '../constants/categories.js';
import { DEFAULT_PREFERENCES } from '../constants/preferences.js';
import { categoryKey } from '../services/validation.js';
import { SCHEMA_V1, SCHEMA_V2, SCHEMA_VERSION } from './schema.js';

export async function migrate(db) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await db.withTransactionAsync(async () => {
    const { user_version: version } = await db.getFirstAsync('PRAGMA user_version');
    if (version > SCHEMA_VERSION) throw new Error('This database needs a newer version of Monthmark.');
    if (version < 1) {
      await db.execAsync(SCHEMA_V1);
      const now = new Date().toISOString();
      for (const { name, color, icon } of DEFAULT_CATEGORIES) {
        await db.runAsync(`INSERT INTO categories (name, name_key, color, icon, is_default, created_at, updated_at)
          VALUES (?, ?, ?, ?, 1, ?, ?)`, name, categoryKey(name), color, icon, now, now);
      }
    }
    if (version < 2) {
      await db.execAsync(SCHEMA_V2);
      for (const [key, value] of Object.entries(DEFAULT_PREFERENCES)) {
        await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?)', key, value);
      }
    }
    if (version !== SCHEMA_VERSION) await db.execAsync('PRAGMA user_version = ' + SCHEMA_VERSION);
  });
}
