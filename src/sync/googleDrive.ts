export class GoogleDriveSync {
 constructor() {}
 async syncNotes(): Promise<{ ok: boolean; message?: string; synced?: number }> {
 // Minimal stub: real implementation would use Google Drive API and OAuth
 return { ok: true, message: 'Google Drive sync not configured (stub)', synced:0 };
 }
}
