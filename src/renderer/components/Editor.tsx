// @ts-nocheck
import React, { useEffect, useState } from 'react';
import './Editor.css';

const Editor = () => {
  const [noteContent, setNoteContent] = useState('');
  const [title, setTitle] = useState('Neue Notiz');
  const [noteId, setNoteId] = useState(null as string | null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const notes = await (window as any).api?.listNotes?.();
        if (notes && notes.length) {
          const n = notes[0];
          setTitle(n.title);
          setNoteId(n.id);
          const full = await (window as any).api?.getNote?.(n.id);
          setNoteContent(full?.content ?? '');
        }
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  const handleContentChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNoteContent(event.target.value);
  };

  const saveNote = async () => {
    setSaving(true);
    try {
      if (noteId) {
        await (window as any).api.updateNote({ meta: { id: noteId, title }, content: noteContent });
      } else {
        const meta = await (window as any).api.saveNote({ title, content: noteContent });
        if (meta?.id) setNoteId(meta.id);
      }
    } catch (e) {
      console.error('Save failed', e);
    } finally {
      setSaving(false);
    }
  };

  const summarize = async () => {
    try {
      const res = await (window as any).api.generateAI(`Fasse diese Notiz kurz zusammen:\n\n${noteContent}`);
      if (res?.ok) {
        setNoteContent(prev => prev + '\n\n' + res.output);
      } else {
        console.warn('AI error', res);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="editor">
      <div className="editor-toolbar">
        <input className="editor-title" value={title} onChange={e => setTitle(e.target.value)} />
        <div>
          <button className="button" onClick={saveNote} disabled={saving}>{saving ? 'Speichern…' : 'Speichern'}</button>
          <button className="button ghost" onClick={summarize}>AI Zusammenfassen</button>
        </div>
      </div>
      <textarea className="editor-textarea" value={noteContent} onChange={handleContentChange} />
    </div>
  );
};

export default Editor;