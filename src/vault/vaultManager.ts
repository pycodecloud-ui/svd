import { v4 as uuidv4 } from 'uuid';
import { Storage } from './storage';
import { Note } from '../ai/models';
import path from 'path';
import fs from 'fs';

export class VaultManager {
  private storage: Storage;
  private notes: Note[] = [];

  constructor() {
    this.storage = new Storage();
    this.initialize();
  }

  private async initialize() {
    this.notes = await this.storage.listNotes();
  }

  public async listNotes(): Promise<Note[]> {
    if (!this.notes) this.notes = await this.storage.listNotes();
    return this.notes;
  }

  public async getNoteById(id: string) {
    const note = this.notes.find(n => n.id === id);
    if (!note) return null;
    const filename = `${note.id}.md`;
    const content = await this.storage.loadNoteContent(filename);
    return { ...note, content };
  }

  public async createNote(payload: { title?: string; content?: string; tags?: string[] }) {
    const now = new Date();
    const note: Note = {
      id: payload.title ? payload.title.replace(/\s+/g, '-').toLowerCase() + '-' + uuidv4() : uuidv4(),
      title: payload.title ?? 'Neue Notiz',
      content: payload.content ?? '',
      createdAt: now,
      updatedAt: now,
    };
    const filename = `${note.id}.md`;
    await this.storage.saveNoteFile(filename, note.content);
    this.notes.push(note);
    await this.storage.ensureIndexAndNotes(this.notes);
    return note;
  }

  public async updateNote(payload: { meta: Note; content: string }) {
    const idx = this.notes.findIndex(n => n.id === payload.meta.id);
    if (idx === -1) return null;
    payload.meta.updatedAt = new Date();
    this.notes[idx] = payload.meta;
    const filename = `${payload.meta.id}.md`;
    await this.storage.saveNoteFile(filename, payload.content);
    await this.storage.ensureIndexAndNotes(this.notes);
    return payload.meta;
  }

  public async deleteNote(id: string) {
    this.notes = this.notes.filter(n => n.id !== id);
    const filename = `${id}.md`;
    const p = path.join(process.cwd(), 'data', 'vault', filename);
    if (fs.existsSync(p)) fs.unlinkSync(p);
    await this.storage.ensureIndexAndNotes(this.notes);
    return true;
  }
}