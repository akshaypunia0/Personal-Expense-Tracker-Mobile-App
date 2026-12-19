import { openDatabaseAsync } from 'expo-sqlite';
import { migrate } from './migrations.js';

let ready;
let queue = Promise.resolve();

function open() {
  if (!ready) {
    ready = (async () => {
      const db = await openDatabaseAsync('monthmark.db');
      try {
        await migrate(db);
        return db;
      } catch (error) {
        await db.closeAsync();
        throw error;
      }
    })().catch(error => {
      ready = undefined;
      throw error;
    });
  }
  return ready;
}

// Serialize all operations on the private connection, including reads during restore.
export function database(task) {
  const result = queue.then(async () => task(await open()));
  queue = result.catch(() => {});
  return result;
}
