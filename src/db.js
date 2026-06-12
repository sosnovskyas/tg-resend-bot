import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db;

export function initDb(dbPath) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS forwarded_msgs (
      msg_id INTEGER PRIMARY KEY
    )
  `);
}

export function isForwarded(msgId) {
  if (!db) throw new Error('Database not initialized');
  const stmt = db.prepare('SELECT 1 FROM forwarded_msgs WHERE msg_id = ?');
  return stmt.get(msgId) !== undefined;
}

export function markForwarded(msgId) {
  if (!db) throw new Error('Database not initialized');
  const stmt = db.prepare('INSERT OR IGNORE INTO forwarded_msgs (msg_id) VALUES (?)');
  stmt.run(msgId);
}

export function closeDb() {
  if (db) {
    db.close();
  }
}