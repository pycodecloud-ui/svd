import React, { useEffect, useState, useRef } from 'react';
import { marked } from 'marked';

type Note = { filename: string; title?: string; excerpt?: string; updatedAt?: string; tags?: string[] };

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selected, setSelected] = useState<Note | null>(null);
  const [content, setContent] = useState('');
  const [newFilename, setNewFilename] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'starred' | 'untagged' | string>('all');
  const [pinned, setPinned] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem('pinned') || '{}'); } catch (e) { return {}; }
  });

  useEffect(() => { loadNotes(); }, []);

  async function loadNotes() {
    setError(null);
    setLoading(true);
    try {
      const res = await (window as any).api.listNotes();
      // normalize notes
      const normalized: Note[] = (res || []).map((n: any) => ({
        filename: n.filename,
        title: n.title ?? n.filename.replace(/\.md$/, ''),
        excerpt: n.excerpt ?? '',
        updatedAt: n.updatedAt,
        tags: n.tags ?? [],
      }));
      setNotes(normalized);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }

  async function openNote(n: Note) {
    setError(null);
    setSelected(n);
    try {
      const txt = await (window as any).api.loadNote(n.filename);
      setContent(txt || '');
    } catch (e: any) {
      setError(String(e?.message ?? e));
      setContent('');
    }
  }

  async function save() {
    if (!selected) return;
    setError(null);
    setSaving(true);
    try {
      await (window as any).api.saveNote(selected.filename, content);
      setSuccess('Saved');
      setTimeout(() => setSuccess(null), 2000);
      await loadNotes();
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setSaving(false);
    }
  }

  async function createNote() {
    if (!newFilename) return;
    setError(null);
    setCreating(true);
    try {
      const filename = newFilename.endsWith('.md') ? newFilename : `${newFilename}.md`;
      const template = `# ${newFilename}\n\n`;
      await (window as any).api.saveNote(filename, template);
      setNewFilename('');
      await loadNotes();
      openNote({ filename, title: newFilename });
      setSuccess('Created');
      setTimeout(() => setSuccess(null), 2000);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setCreating(false);
    }
  }

  function togglePin(filename: string) {
    const next = { ...pinned, [filename]: !pinned[filename] };
    setPinned(next);
    localStorage.setItem('pinned', JSON.stringify(next));
  }

  // derived list
  const filtered = notes
    .filter(n => {
      if (activeFilter === 'starred') return !!pinned[n.filename];
      if (activeFilter === 'untagged') return !n.tags || n.tags.length === 0;
      return true;
    })
    .filter(n => {
      if (!query) return true;
      const q = query.toLowerCase();
      return (n.title || '').toLowerCase().includes(q) || (n.filename || '').toLowerCase().includes(q) || (n.excerpt || '').toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const pa = pinned[a.filename] ? 1 : 0;
      const pb = pinned[b.filename] ? 1 : 0;
      if (pa !== pb) return pb - pa; // pinned first
      const da = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const db = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return db - da;
    });

  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  return (
    <div style={{ fontFamily: 'Inter, system-ui, Arial', height: '100vh', display: 'flex', background: '#f6f7fb' }}>
      <aside style={{ width: 220, borderRight: '1px solid #e6e7ee', padding: 12, boxSizing: 'border-box', background: '#ffffff', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>Notes</h2>
        </div>
        <div style={{ marginTop: 12 }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes..." style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #e0e0e5' }} />
        </div>
        <nav style={{ marginTop: 12 }}>
          <div onClick={() => setActiveFilter('all')} style={{ padding: '8px 6px', cursor: 'pointer', background: activeFilter === 'all' ? '#f0f4ff' : 'transparent', borderRadius: 6 }}>All</div>
          <div onClick={() => setActiveFilter('starred')} style={{ padding: '8px 6px', cursor: 'pointer', background: activeFilter === 'starred' ? '#f0f4ff' : 'transparent', borderRadius: 6, marginTop: 6 }}>Starred</div>
          <div onClick={() => setActiveFilter('untagged')} style={{ padding: '8px 6px', cursor: 'pointer', background: activeFilter === 'untagged' ? '#f0f4ff' : 'transparent', borderRadius: 6, marginTop: 6 }}>Untagged</div>
        </nav>

        <div style={{ position: 'absolute', bottom: 20, left: 12, right: 12 }}>
          <input placeholder="new filename" value={newFilename} onChange={(e) => setNewFilename(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #e0e0e5' }} />
          <button onClick={createNote} disabled={!newFilename || creating} style={{ marginTop: 8, width: '100%', padding: '8px 12px', borderRadius: 6, border: 'none', background: '#3b82f6', color: '#fff' }}>{creating ? 'Creating…' : 'New'}</button>
        </div>
      </aside>

      <main style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <section style={{ width: 420, borderRight: '1px solid #e6e7ee', padding: 12, boxSizing: 'border-box', overflowY: 'auto', background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong>Notes</strong>
            <div style={{ fontSize: 12, color: '#888' }}>{loading ? 'Loading…' : `${filtered.length} items`}</div>
          </div>

          {error && <div style={{ color: 'crimson', marginBottom: 8 }}>{error}</div>}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
            {filtered.map(n => (
              <div key={n.filename} onClick={() => openNote(n)} style={{ padding: 10, borderRadius: 8, boxShadow: selected?.filename === n.filename ? '0 0 2px #e6f0ff' : 'none', cursor: 'pointer', background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: '#666' }}>{n.excerpt ? (n.excerpt.slice(0, 80) + (n.excerpt.length > 80 ? '…' : '')) : n.filename}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                    <button onClick={(e) => { e.stopPropagation(); togglePin(n.filename); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: pinned[n.filename] ? '#f59e0b' : '#999' }}>{pinned[n.filename] ? '★' : '☆'}</button>
                    <div style={{ fontSize: 11, color: '#999' }}>{n.updatedAt ? new Date(n.updatedAt).toLocaleDateString() : ''}</div>
                  </div>
                </div>
                {n.tags && n.tags.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>{n.tags.slice(0, 3).map(t => <span key={t} style={{ background: '#eef2ff', padding: '2px 6px', borderRadius: 6, fontSize: 11 }}>{t}</span>)}</div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 12, boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <button onClick={save} disabled={!selected || saving} style={{ padding: '8px 12px', borderRadius: 6, border: 'none', background: '#10b981', color: '#fff' }}>{saving ? 'Saving…' : 'Save'}</button>
            <button onClick={() => { setSelected(null); setContent(''); }} style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #e6e7ee', background: '#fff' }}>Close</button>
            <div style={{ marginLeft: 'auto', color: '#666' }}>{success ?? ''}</div>
          </div>

          {selected ? (
            <div style={{ display: 'flex', gap: 12, height: 'calc(100vh - 140px)' }}>
              <textarea ref={editorRef} value={content} onChange={(e) => setContent(e.target.value)} style={{ width: '50%', height: '100%', boxSizing: 'border-box', fontFamily: 'monospace', padding: 12, borderRadius: 8, border: '1px solid #e6e7ee' }} />
              <div style={{ width: '50%', height: '100%', overflow: 'auto', borderLeft: '1px solid #eee', padding: 12, background: '#fff' }}>
                <div dangerouslySetInnerHTML={{ __html: marked.parse(content || '') }} />
              </div>
            </div>
          ) : (
            <div style={{ padding: 24, color: '#666' }}>
              <h3 style={{ marginTop: 0 }}>Welcome</h3>
              <p>Choose a note on the left or create a new one. This UI mixes features inspired by Memos: quick search, pinned/starred notes, tags, and a clean card-based list.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
