import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { createDirectoryIfNotExists } from '../utils/fileHelpers';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'app.db');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const SNAPSHOT_DIR = path.join(DATA_DIR, 'snapshots');

class DBManager {
  private db!: Database.IDatabase;
  private dbPath: string;

  constructor(dbPath = DB_FILE) {
    this.dbPath = dbPath;
    createDirectoryIfNotExists(DATA_DIR);
    createDirectoryIfNotExists(BACKUP_DIR);
    createDirectoryIfNotExists(SNAPSHOT_DIR);
    this.open();
    this.migrate();
  }

  private open() {
    this.db = new Database(this.dbPath, { fileMustExist: false });
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
  }

  private migrate() {
    const createNotes = `
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        title TEXT,
        filename TEXT,
        createdAt TEXT,
        updatedAt TEXT,
        tags TEXT,
        excerpt TEXT,
        content TEXT
      );
    `;
    const createAIResponses = `
      CREATE TABLE IF NOT EXISTS ai_responses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prompt TEXT,
        response TEXT,
        provider TEXT,
        meta TEXT,
        timestamp TEXT
      );
    `;
    const createEmbeddings = `
      CREATE TABLE IF NOT EXISTS embeddings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        note_id TEXT,
        model TEXT,
        embedding_json TEXT,
        createdAt TEXT
      );
    `;
    const createSnapshots = `
      CREATE TABLE IF NOT EXISTS snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        file TEXT,
        createdAt TEXT
      );
    `;
    this.db.exec(createNotes);
    this.db.exec(createAIResponses);
    this.db.exec(createEmbeddings);
    this.db.exec(createSnapshots);
  }

  close() {
    try { this.db.close(); } catch {}
  }

  run(sql: string, params: any[] = []) {
    const stmt = this.db.prepare(sql);
    return stmt.run(...params);
  }

  all<T = any>(sql: string, params: any[] = []) {
    const stmt = this.db.prepare(sql);
    return stmt.all(...params) as T[];
  }

  get<T = any>(sql: string, params: any[] = []) {
    const stmt = this.db.prepare(sql);
    return stmt.get(...params) as T | undefined;
  }

  async logAIResponse(prompt: string, response: string, provider = 'unknown', meta: Record<string, any> = {}) {
    const timestamp = new Date().toISOString();
    const insert = this.db.prepare(
      `INSERT INTO ai_responses (prompt, response, provider, meta, timestamp) VALUES (?, ?, ?, ?, ?)`
    );
    insert.run(prompt, response, provider, JSON.stringify(meta), timestamp);
    const id = this.db.prepare('SELECT last_insert_rowid() as id').get().id;
    return { id, timestamp };
  }

  async saveEmbedding(noteId: string, model: string, embedding: any) {
    const createdAt = new Date().toISOString();
    const insert = this.db.prepare(
      `INSERT INTO embeddings (note_id, model, embedding_json, createdAt) VALUES (?, ?, ?, ?)`
    );
    insert.run(noteId, model, JSON.stringify(embedding), createdAt);
    const id = this.db.prepare('SELECT last_insert_rowid() as id').get().id;
    return { id, createdAt };
  }

  async createSnapshot(name?: string) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const snapName = name ? `${ts}-${sanitize(name)}.db` : `snapshot-${ts}.db`;
    const dest = path.join(SNAPSHOT_DIR, snapName);
    this.close();
    fs.copyFileSync(this.dbPath, dest);
    this.open();
    const createdAt = new Date().toISOString();
    const insert = this.db.prepare(`INSERT INTO snapshots (name, file, createdAt) VALUES (?, ?, ?)`);
    insert.run(name ?? snapName, dest, createdAt);
    const id = this.db.prepare('SELECT last_insert_rowid() as id').get().id;
    return { id, file: dest, createdAt };
  }

  async listSnapshots() {
    return this.all(`SELECT id, name, file, createdAt FROM snapshots ORDER BY createdAt DESC`);
  }

  async restoreSnapshot(snapshotIdOrFile: number | string) {
    let row;
    if (typeof snapshotIdOrFile === 'number') {
      row = this.get(`SELECT * FROM snapshots WHERE id = ?`, [snapshotIdOrFile]);
    } else {
      row = this.get(`SELECT * FROM snapshots WHERE file LIKE ? OR name = ?`, [`%${snapshotIdOrFile}%`, snapshotIdOrFile]);
    }
    if (!row) throw new Error('Snapshot not found');
    this.close();
    fs.copyFileSync(row.file, this.dbPath);
    this.open();
    return { ok: true, restoredFrom: row.file };
  }

  async createBackup() {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `backup-${ts}.db`;
    const dest = path.join(BACKUP_DIR, backupName);
    this.close();
    fs.copyFileSync(this.dbPath, dest);
    this.open();
    return { file: dest, createdAt: new Date().toISOString() };
  }
}

function sanitize(s: string) {
  return s.replace(/[^a-z0-9_\-]/gi, '-').toLowerCase();
}

export default new DBManager();