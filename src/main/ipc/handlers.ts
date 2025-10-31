import { ipcMain } from 'electron';
import { Storage } from '../../vault/storage';

const storage = new Storage();

// optional dependencies (load if available)
let googleDriveSync: any = undefined;
let aiInterface: any = undefined;
let DBManager: any = undefined;

try {
  // optional module; may not exist in repo
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  googleDriveSync = require('../../sync/googleDrive').default;
} catch (e) { /* not available */ }

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  aiInterface = require('../../ai/interface').default;
} catch (e) { /* not available */ }

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  DBManager = require('../../db/manager').default;
} catch (e) { /* not available */ }

// Vault handlers
ipcMain.handle('notes:list', async () => {
  return await storage.listNotes();
});

ipcMain.handle('notes:load', async (_event, filename: string) => {
  return await storage.loadNoteContent(filename);
});

ipcMain.handle('notes:save', async (_event, filename: string, content: string) => {
  await storage.saveNoteFile(filename, content);
  return true;
});

ipcMain.handle('notes:ensureIndex', async (_event, notes: any[]) => {
  await storage.ensureIndexAndNotes(notes);
  return true;
});

// Sync (optional)
ipcMain.handle('sync-with-google-drive', async () => {
  if (!googleDriveSync) return { ok: false, error: 'googleDriveSync not available' };
  try {
    const res = await googleDriveSync.syncNotes();
    return { ok: true, res };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});

// AI: route through AIInterface (optional)
ipcMain.handle('generate-ai-response', async (_ev, { input, providerId, opts }) => {
  if (!aiInterface) return { ok: false, error: 'aiInterface not available' };
  try {
    const out = await aiInterface.generateResponse(input, { providerId, opts });
    // attempt to log, but don't fail if DBManager missing or errors
    try { if (DBManager?.logAIResponse) await DBManager.logAIResponse(input, out, providerId ?? 'builtin', opts ?? {}); } catch (e) {}
    return { ok: true, output: out };
  } catch (err: any) {
    return { ok: false, error: String(err?.message ?? err) };
  }
});

ipcMain.handle('get-ai-provider-details', async () => {
  if (!aiInterface) return { ok: false, error: 'aiInterface not available' };
  try {
    return { ok: true, details: aiInterface.getModelDetails() };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});

// DB snapshot endpoints (optional)
ipcMain.handle('db:create-snapshot', async (_ev, name?: string) => {
  if (!DBManager) return { ok: false, error: 'DBManager not available' };
  try { const snap = await DBManager.createSnapshot(name); return { ok: true, snap }; } catch (e: any) { return { ok: false, error: String(e?.message ?? e) }; }
});
ipcMain.handle('db:list-snapshots', async () => {
  if (!DBManager) return { ok: false, error: 'DBManager not available' };
  try { const snaps = await DBManager.listSnapshots(); return { ok: true, snaps }; } catch (e: any) { return { ok: false, error: String(e?.message ?? e) }; }
});
ipcMain.handle('db:restore-snapshot', async (_ev, idOrFile) => {
  if (!DBManager) return { ok: false, error: 'DBManager not available' };
  try { const res = await DBManager.restoreSnapshot(idOrFile); return { ok: true, res }; } catch (e: any) { return { ok: false, error: String(e?.message ?? e) }; }
});
ipcMain.handle('db:create-backup', async () => {
  if (!DBManager) return { ok: false, error: 'DBManager not available' };
  try { const res = await DBManager.createBackup(); return { ok: true, res }; } catch (e: any) { return { ok: false, error: String(e?.message ?? e) }; }
});