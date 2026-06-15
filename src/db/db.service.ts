import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export interface LogEntry {
  msg_id: number;
  text: string | null;
  forwarded_at: number;
}

@Injectable()
export class DbService {
  private db: any;
  private dbPath: string;

  async init(dbPath: string) {
    this.dbPath = dbPath;
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const initSqlJs = require('sql.js');
    const SQL = await initSqlJs();

    this.db = fs.existsSync(dbPath)
      ? new SQL.Database(fs.readFileSync(dbPath))
      : new SQL.Database();

    this.db.run(`
      CREATE TABLE IF NOT EXISTS forwarded_msgs (msg_id INTEGER PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS forwarded_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        msg_id INTEGER,
        text TEXT,
        forwarded_at INTEGER
      );
    `);
    this.save();
  }

  isForwarded(msgId: number): boolean {
    const result = this.db.exec('SELECT 1 FROM forwarded_msgs WHERE msg_id = ?', [msgId]);
    return result.length > 0 && result[0].values.length > 0;
  }

  markForwarded(msgId: number) {
    this.db.run('INSERT OR IGNORE INTO forwarded_msgs (msg_id) VALUES (?)', [msgId]);
    this.save();
  }

  logForwarded(msgId: number, text: string | null) {
    this.db.run(
      'INSERT INTO forwarded_log (msg_id, text, forwarded_at) VALUES (?, ?, ?)',
      [msgId, text ? text.slice(0, 200) : null, Date.now()],
    );
    this.save();
  }

  getRecentLogs(limit = 50): LogEntry[] {
    const result = this.db.exec(
      'SELECT msg_id, text, forwarded_at FROM forwarded_log ORDER BY forwarded_at DESC LIMIT ?',
      [limit],
    );
    if (!result.length) return [];
    const [{ columns, values }] = result;
    return values.map(row =>
      Object.fromEntries(columns.map((col, i) => [col, row[i]])),
    ) as LogEntry[];
  }

  private save() {
    if (!this.db || !this.dbPath) return;
    fs.writeFileSync(this.dbPath, Buffer.from(this.db.export()));
  }
}