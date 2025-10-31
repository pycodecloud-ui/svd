// Minimal module shims so tsc can compile without @types installed
declare module 'electron' {
 export const app: any;
 export class BrowserWindow {
 constructor(options?: any);
 loadURL(url: string): any;
 loadFile(path: string): any;
 on(event: string, listener: (...args: any[]) => void): any;
 webContents: any;
 isVisible?: () => boolean;
 show?: () => void;
 }
 export const ipcMain: any;
 export const dialog: any;
 export const Menu: any;
 const _default: any;
 export default _default;
}

declare module 'path' {
 export function join(...parts: any[]): string;
 export function resolve(...parts: any[]): string;
 export function dirname(p: string): string;
 export function basename(p: string): string;
 export function extname(p: string): string;
 const _default: any;
 export default _default;
}
