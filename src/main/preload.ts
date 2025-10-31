import { contextBridge, ipcRenderer } from 'electron';

// Expose a compact, consistent API to the renderer. Keep channel names stable and map to the
// handlers defined in src/main/ipc/handlers.ts and other main-process modules.
const api = {
  // Notes / Vault
  listNotes: async (opts?: any) => ipcRenderer.invoke('notes:list', opts),
  loadNote: async (filename: string) => ipcRenderer.invoke('notes:load', filename),
  saveNote: async (filename: string, content: string) => ipcRenderer.invoke('notes:save', filename, content),
  ensureIndex: async (notes: any[]) => ipcRenderer.invoke('notes:ensureIndex', notes),

  // Sync
  syncWithGoogleDrive: async () => ipcRenderer.invoke('sync-with-google-drive'),

  // AI
  generateAI: async (payload: any) => ipcRenderer.invoke('generate-ai-response', payload),
  getAIProviders: async () => ipcRenderer.invoke('get-ai-provider-details'),

  // DB snapshot/backup
  dbCreateSnapshot: async (name?: string) => ipcRenderer.invoke('db:create-snapshot', name),
  dbListSnapshots: async () => ipcRenderer.invoke('db:list-snapshots'),
  dbRestoreSnapshot: async (idOrFile: any) => ipcRenderer.invoke('db:restore-snapshot', idOrFile),
  dbCreateBackup: async () => ipcRenderer.invoke('db:create-backup'),

  // Graph helpers
  graphBuild: async () => ipcRenderer.invoke('graph:build'),
  graphGet: async () => ipcRenderer.invoke('graph:get'),
  graphSaveLayout: async (name: string, layout: any) => ipcRenderer.invoke('graph:save-layout', name, layout),
  graphLoadLayout: async (nameOrFile: string) => ipcRenderer.invoke('graph:load-layout', nameOrFile),
};

contextBridge.exposeInMainWorld('api', api);