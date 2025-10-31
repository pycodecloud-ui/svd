import fs from 'fs';
import path from 'path';
import { createDirectoryIfNotExists, readFile } from '../utils/fileHelpers';
import { parseLinksFromMarkdown } from './linkParser';

export interface GraphNode {
  id: string; // note id or filename
  title: string;
  path: string; // filename relative to vault
  excerpt?: string;
  updatedAt?: string;
}

export interface GraphEdge {
  source: string; // source node id
  target: string; // target node id
  type?: string; // e.g., 'wikilink' | 'mdlink' | 'tag'
}

/**
 * Scans a file-based vault (data/vault/*.md) and builds a graph of notes.
 * Persists an optional graph.json to data/graph/graph.json
 */
export class GraphManager {
  private vaultDir: string;
  private graphDir: string;
  private nodes: Map<string, GraphNode> = new Map();
  private edges: GraphEdge[] = [];

  constructor(vaultDir?: string) {
    this.vaultDir = vaultDir ?? path.join(process.cwd(), 'data', 'vault');
    this.graphDir = path.join(process.cwd(), 'data', 'graph');
    createDirectoryIfNotExists(this.vaultDir);
    createDirectoryIfNotExists(this.graphDir);
  }

  // Read all markdown files and build nodes/edges
  public async buildGraph(): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    this.nodes.clear();
    this.edges = [];

    const files = fs.readdirSync(this.vaultDir).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const full = path.join(this.vaultDir, file);
      const raw = await readFile(full).catch(() => '');
      const title = this.extractTitle(raw) || this.getFileNameWithoutExt(file);
      const id = this.normalizeId(title);
      const stat = fs.statSync(full);
      const node: GraphNode = {
        id,
        title,
        path: file,
        excerpt: raw.slice(0, 400),
        updatedAt: stat.mtime.toISOString(),
      };
      this.nodes.set(id, node);
    }

    // second pass: parse links and create edges
    for (const file of files) {
      const full = path.join(this.vaultDir, file);
      const raw = await readFile(full).catch(() => '');
      const fromTitle = this.extractTitle(raw) || this.getFileNameWithoutExt(file);
      const fromId = this.normalizeId(fromTitle);
      const parsed = parseLinksFromMarkdown(raw);

      // wikilinks -> try to resolve to existing node ids
      parsed.wikilinks.forEach(t => {
        const targetId = this.normalizeId(t);
        // If target exists, create edge
        if (this.nodes.has(targetId)) {
          this.edges.push({ source: fromId, target: targetId, type: 'wikilink' });
        } else {
          // still create an edge to the unresolved target (could be created later)
          this.edges.push({ source: fromId, target: targetId, type: 'wikilink:unresolved' });
        }
      });

      // md links -> if they point to a .md file in the vault, create an edge
      parsed.mdLinks.forEach(l => {
        const href = l.href;
        // handle relative link to file.md
        if (href.endsWith('.md')) {
          const targetFile = path.basename(href);
          const targetRaw = fs.existsSync(path.join(this.vaultDir, targetFile))
            ? fs.readFileSync(path.join(this.vaultDir, targetFile), 'utf8')
            : '';
          const targetTitle = targetRaw ? (this.extractTitle(targetRaw) || this.getFileNameWithoutExt(targetFile)) : this.getFileNameWithoutExt(targetFile);
          const targetId = this.normalizeId(targetTitle);
          this.edges.push({ source: fromId, target: targetId, type: 'mdlink' });
        } else {
          // external link — ignore or record separately
          // this.edges.push({ source: fromId, target: href, type: 'external' });
        }
      });

      // tags -> produce tag edges (optional)
      parsed.tags.forEach(tag => {
        const tagId = `#${tag}`;
        this.edges.push({ source: fromId, target: tagId, type: 'tag' });
        // ensure tag node exists
        if (!this.nodes.has(tagId)) {
          this.nodes.set(tagId, {
            id: tagId,
            title: `#${tag}`,
            path: '',
            excerpt: '',
            updatedAt: new Date().toISOString(),
          });
        }
      });
    }

    // persist graph.json for renderer caching
    const out = {
      nodes: Array.from(this.nodes.values()),
      edges: this.edges,
      generatedAt: new Date().toISOString(),
    };
    const outPath = path.join(this.graphDir, 'graph.json');
    fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');

    return { nodes: out.nodes, edges: out.edges };
  }

  public getGraph() {
    return { nodes: Array.from(this.nodes.values()), edges: this.edges };
  }

  public getNode(id: string) {
    return this.nodes.get(id) ?? null;
  }

  public getBacklinks(id: string) {
    return this.edges.filter(e => e.target === id).map(e => e.source);
  }

  // Save custom layout (positions) per canvas/board
  public saveLayout(name: string, layout: any) {
    const file = path.join(this.graphDir, `layout-${this.sanitize(name)}.json`);
    fs.writeFileSync(file, JSON.stringify({ name, layout, savedAt: new Date().toISOString() }, null, 2), 'utf8');
    return { ok: true, file };
  }

  public listLayouts() {
    const files = fs.readdirSync(this.graphDir).filter(f => f.startsWith('layout-') && f.endsWith('.json'));
    return files.map(f => {
      const raw = fs.readFileSync(path.join(this.graphDir, f), 'utf8');
      try { return JSON.parse(raw); } catch { return null; }
    }).filter(Boolean);
  }

  public loadLayout(nameOrFile: string) {
    // Allow passing exact filename or layout name
    const candidate = path.join(this.graphDir, nameOrFile);
    if (fs.existsSync(candidate)) {
      const raw = fs.readFileSync(candidate, 'utf8');
      return JSON.parse(raw);
    }
    // otherwise search by name inside files
    const files = fs.readdirSync(this.graphDir).filter(f => f.startsWith('layout-') && f.endsWith('.json'));
    for (const f of files) {
      const raw = fs.readFileSync(path.join(this.graphDir, f), 'utf8');
      try {
        const obj = JSON.parse(raw);
        if (obj.name === nameOrFile) return obj;
      } catch { /* ignore */ }
    }
    return null;
  }

  private extractTitle(md: string): string | null {
    // simple H1 extraction: first line starting with '# '
    const lines = md.split(/\r?\n/);
    for (const line of lines) {
      const t = line.trim();
      if (t.startsWith('# ')) return t.replace(/^#\s+/, '').trim();
    }
    return null;
  }

  private getFileNameWithoutExt(filename: string) {
    return filename.replace(/\.[^/.]+$/, '');
  }

  private normalizeId(title: string) {
    // simple normalize: lower-case, spaces->dash, remove special chars
    return title.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9\-_#]/g, '');
  }

  private sanitize(s: string) {
    return s.replace(/[^a-z0-9_\-]/gi, '-').toLowerCase();
  }
}