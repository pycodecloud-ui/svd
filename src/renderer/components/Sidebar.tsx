// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Sidebar.css';

interface NoteItem {
 id: string;
 title: string;
 excerpt?: string;
}

const Sidebar = () => {
 const location = useLocation();
 const [notes, setNotes] = useState<NoteItem[]>([]);
 const [query, setQuery] = useState('');
 const [activeId, setActiveId] = useState<string | null>(null);

 useEffect(() => {
 // Replace with real API call: window.api.loadNotes()
 // For now: sample items or load from preload API if available
 (async () => {
 try {
 const res = await (window as any).api?.loadNotes?.();
 if (res) {
 // If API returns an array of notes with id/title/excerpt
 setNotes(res);
 if (res.length) setActiveId(res[0].id ?? null);
 } else {
 // fallback sample
 setNotes([
 { id: 'note-1', title: 'Welcome', excerpt: 'Willkommen in deiner neuen Notiz-App' },
 { id: 'note-2', title: 'Ideas', excerpt: 'Sammle Ideen hier' },
 { id: 'note-3', title: 'Journal', excerpt: 'Tägliche Notizen' },
 ]);
 }
 } catch {
 // ignore
 }
 })();
 }, []);

 useEffect(() => {
 // highlight based on route if route contains note id
 const m = location.pathname.match(/\/notes\/(.+)/);
 if (m) setActiveId(m[1]);
 }, [location]);

 const handleNewNote = async () => {
 // Create a new note via api and open it
 try {
 const meta = await (window as any).api?.saveNote?.({ title: 'Neue Notiz', content: '' });
 if (meta) {
 // reload notes
 const res = await (window as any).api?.loadNotes?.();
 setNotes(res ?? notes);
 setActiveId(meta.id);
 }
 } catch (e) {
 console.error('New note error', e);
 }
 };

 const filtered = notes.filter(n => n.title.toLowerCase().includes(query.toLowerCase()) || (n.excerpt || '').toLowerCase().includes(query.toLowerCase()));

 return (
 <aside className="sidebar">
 <div className="header">
 <div className="logo">
 <div className="mark">N</div>
 <div>
 <div style={{ fontWeight:700 }}>Notes</div>
 <div style={{ fontSize:12, color: 'var(--muted)' }}>AI • Vault • Graph</div>
 </div>
 </div>
 </div>

 <div className="search">
 <input placeholder="Suchen..." value={query} onChange={e => setQuery(e.target.value)} />
 <button className="icon-btn" title="Search">
 {/* magnifier svg */}
 <svg width="16" height="16" viewBox="002424" fill="none"><path d="M2121l-4.35-4.35" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.6"/></svg>
 </button>
 </div>

 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
 <h2>Notizen</h2>
 <div style={{ fontSize:13, color: 'var(--muted)' }}>{filtered.length}</div>
 </div>

 <div className="note-list">
 {filtered.map(n => (
 <Link key={n.id} to={`/notes/${n.id}`} className={`note-item ${activeId === n.id ? 'active' : ''}`} onClick={() => setActiveId(n.id)}>
 <div className="meta">
 <div className="title">{n.title}</div>
 <div className="excerpt">{n.excerpt}</div>
 </div>
 <div className="note-actions">
 <button className="icon-btn" title="Mehr">
 <svg width="14" height="14" viewBox="002424" fill="none"><circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/></svg>
 </button>
 </div>
 </Link>
 ))}
 </div>

 <div className="sidebar-footer">
 <button className="new-note-button" onClick={handleNewNote}>
 <svg width="14" height="14" viewBox="002424" fill="none" style={{ marginRight:6 }}><path d="M125v14M512h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
 Neue Notiz
 </button>
 </div>
 </aside>
 );
 };
 
 export default Sidebar;