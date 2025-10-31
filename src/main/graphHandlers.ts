import { ipcMain } from 'electron';
import { GraphManager } from '../graph/graphManager';

const graph = new GraphManager();

// build graph on startup (async)
graph.buildGraph().catch((e) => console.error('Graph build error:', e));

// IPC handlers for graph/query/layout
ipcMain.handle('graph:build', async () => {
  try {
    const g = await graph.buildGraph();
    return { ok: true, graph: g };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});

ipcMain.handle('graph:get', async () => {
  return { ok: true, graph: graph.getGraph() };
});

ipcMain.handle('graph:get-node', async (_ev, id: string) => {
  try {
    const node = graph.getNode(id);
    return { ok: true, node };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});

ipcMain.handle('graph:backlinks', async (_ev, id: string) => {
  try {
    const backlinks = graph.getBacklinks(id);
    return { ok: true, backlinks };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});

ipcMain.handle('graph:save-layout', async (_ev, name: string, layout: any) => {
  try {
    const res = graph.saveLayout(name, layout);
    return { ok: true, res };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});

ipcMain.handle('graph:list-layouts', async () => {
  try {
    const list = graph.listLayouts();
    return { ok: true, list };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});

ipcMain.handle('graph:load-layout', async (_ev, nameOrFile: string) => {
  try {
    const obj = graph.loadLayout(nameOrFile);
    return { ok: true, layout: obj };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
});