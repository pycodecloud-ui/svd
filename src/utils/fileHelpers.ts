import fs from 'fs';

export function createDirectoryIfNotExists(p: string) {
 try {
 if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
 } catch (e) { /* ignore */ }
}

export function readFile(p: string): Promise<string> {
 return new Promise((res, rej) => {
 fs.readFile(p, 'utf8', (err, data) => {
 if (err) return rej(err);
 res(data);
 });
 });
}

export function writeFile(p: string, content: string): Promise<void> {
 return new Promise((res, rej) => {
 fs.writeFile(p, content, 'utf8', (err) => {
 if (err) return rej(err);
 res();
 });
 });
}

export function fileExists(p: string): boolean {
 try { return fs.existsSync(p); } catch { return false; }
}
