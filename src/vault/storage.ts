import fs from 'fs';
import path from 'path';
import { Note } from '../ai/models';
import { createDirectoryIfNotExists, readFile, writeFile, fileExists } from '../utils/fileHelpers';

const VAULT_DIR = path.join(process.cwd(), 'data', 'vault');
const INDEX_FILE = path.join(VAULT_DIR, 'index.json');

export class Storage {
  constructor() {
    createDirectoryIfNotExists(VAULT_DIR);
    if (!fileExists(INDEX_FILE)) {
      fs.writeFileSync(INDEX_FILE, JSON.stringify({ notes: [] }, null, 2), 'utf8');
    }
  }

  private async readIndex(): Promise<{ notes: Note[] }> {
    const txt = await readFile(INDEX_FILE).catch(() => '{"notes":[]}');
    try {
      return JSON.parse(txt);
    } catch {
      return { notes: [] };
    }
  }

  private async writeIndex(idx: { notes: Note[] }) {
    await writeFile(INDEX_FILE, JSON.stringify(idx, null, 2));
  }

  public async listNotes(): Promise<Note[]> {
    const idx = await this.readIndex();
    return idx.notes;
  }

  public async loadNoteContent(filename: string): Promise<string> {
    const p = path.join(VAULT_DIR, filename);
    return await readFile(p).catch(() => '');
  }

  public async saveNoteFile(filename: string, content: string): Promise<void> {
    const p = path.join(VAULT_DIR, filename);
    await writeFile(p, content);
  }

  public async ensureIndexAndNotes(notes: Note[]) {
    await this.writeIndex({ notes });
  }
}