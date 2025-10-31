// @ts-nocheck
import { app, BrowserWindow } from 'electron';
import path from 'path';

// Register IPC handlers so they are available on startup
import './ipc/handlers';
import './graphHandlers'; // if exists; optional

let mainWindow: BrowserWindow | null = null;

function createWindow() {
 mainWindow = new BrowserWindow({
 width:1200,
 height:800,
 show: false,
 backgroundColor: '#0b0b0b',
 webPreferences: {
 preload: path.join(__dirname, 'preload.js'),
 contextIsolation: true,
 nodeIntegration: false,
 },
 });

 const isDev = process.env.ELECTRON_DEV === '1' || process.env.ELECTRON_DEV === 'true';

 // Production index path (prepared by CRA build)
 const indexHtml = path.join(__dirname, '../../build/index.html');
 const guiFallback = path.join(__dirname, '../../public/gui.html');

 const inlineHtml = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>App Fallback</title>
 <style>html,body{height:100%;margin:0;font-family:Arial,Helvetica,sans-serif;background:#0b0b0b;color:#eee;display:flex;align-items:center;justify-content:center} .box{max-width:760px;padding:24px;background:#111;border-radius:8px}</style>
 </head><body><div class="box"><h2>Windows Notes App</h2><p>Der Renderer konnte nicht geladen werden. Dies ist ein sicherer Fallback - die App sollte nicht mehr mit weiﬂem Bildschirm hangen bleiben.</p>
 <p>Versuche: Baue die Renderer-Dateien mit <code>npm run build:renderer</code> oder starte den Dev-Server mit <code>npm run dev:renderer</code>.</p></div></body></html>`;
 const inlineDataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(inlineHtml);

 // Show window when renderer finishes loading
 try {
 if (mainWindow.webContents) {
 mainWindow.webContents.on('did-finish-load', () => {
 try {
 const anyWin: any = mainWindow as any;
 let visible = true;
 try {
 if (anyWin && typeof anyWin.isVisible === 'function') {
 visible = anyWin.isVisible();
 }
 } catch (e) {
 visible = true;
 }
 if (!visible) {
 try { anyWin.show && anyWin.show(); } catch (_) {}
 }
 } catch (e) {
 // older electron types may not expose isVisible on the type; fallback
 try { (mainWindow as any)?.show && (mainWindow as any).show(); } catch (_) {}
 }
 if (isDev) {
 try { mainWindow && mainWindow.webContents && (mainWindow.webContents as any).openDevTools && (mainWindow.webContents as any).openDevTools(); } catch (_) {}
 }
 });

 mainWindow.webContents.on('did-fail-load', (_ev: any, errorCode: any, errorDescription: any, validatedURL: any) => {
 console.error('did-fail-load', { errorCode, errorDescription, validatedURL });
 // Attempt to load built files if fail occurs
 try {
 mainWindow && mainWindow.loadFile && mainWindow.loadFile(indexHtml);
 } catch (e) {
 try { mainWindow && mainWindow.loadFile && mainWindow.loadFile(guiFallback); } catch (_) {}
 }
 });
 }
 } catch (e) {
 // ignore
 }

 // Start load sequence without chaining .then (some electron types return void)
 try {
 if (isDev) {
 try { mainWindow.loadURL('http://localhost:3000'); } catch (e) { /* ignore */ }
 } else {
 try { mainWindow.loadFile(indexHtml); } catch (e) { /* ignore */ }
 }
 } catch (e) { /* ignore */ }

 // After short delay, try built index if nothing loaded
 setTimeout(() => {
 try {
 if (!mainWindow) return;
 const url = mainWindow.webContents && (mainWindow.webContents as any).getURL && (mainWindow.webContents as any).getURL();
 if (!url) {
 try { mainWindow.loadFile(indexHtml); } catch (e) { /* ignore */ }
 }
 } catch (e) {}
 },2500);

 // Next fallback: gui.html
 setTimeout(() => {
 try {
 if (!mainWindow) return;
 const url = mainWindow.webContents && (mainWindow.webContents as any).getURL && (mainWindow.webContents as any).getURL();
 if (!url) {
 try { mainWindow.loadFile(guiFallback); } catch (e) { /* ignore */ }
 }
 } catch (e) {}
 },4800);

 // Final fallback: inline data URL
 setTimeout(() => {
 try {
 if (!mainWindow) return;
 const url = mainWindow.webContents && (mainWindow.webContents as any).getURL && (mainWindow.webContents as any).getURL();
 if (!url) {
 try { mainWindow.loadURL(inlineDataUrl); } catch (e) { /* ignore */ }
 }
 } catch (e) {}
 },7200);

 mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (mainWindow === null) createWindow(); });