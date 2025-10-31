// Smart AI Actions: Kontext-Aggregation, Embedding-Retrieval, Prompt-Templating, Logging
// Erwartet: AIAdapter (ai/adapter), DBManager (db/dbManager), VaultManager (vault/vaultManager)
// Läuft im Main-Prozess.

import { AIAdapter } from '../ai/adapter';
import DBManager from '../db/dbManager';
import { VaultManager } from '../vault/vaultManager';

const aiAdapter = new AIAdapter();
// Provider must be set elsewhere (ipc handlers / startup)
const vault = new VaultManager();

/**
 * Compute cosine similarity between two numeric arrays.
 * Returns similarity in [ -1 .. 1 ].
 */
function cosineSimilarity(a: number[], b: number[]) {
  if (!a || !b || a.length !== b.length) return -1;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return -1;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/**
 * Retrieve top K semantically similar notes for a query embedding.
 * Expects embeddings saved as JSON arrays in DBManager.embeddings.embedding_json
 */
async function topKSimilarNotesByEmbedding(queryEmbedding: number[], k = 5) {
  const rows = await DBManager.all<{ id: number; note_id: string; embedding_json: string }>(
    `SELECT id, note_id, embedding_json FROM embeddings`
  );
  const scored: Array<{ noteId: string; score: number }> = [];
  for (const r of rows) {
    try {
      const emb = JSON.parse(r.embedding_json) as number[];
      const sim = cosineSimilarity(queryEmbedding, emb);
      if (!isNaN(sim)) scored.push({ noteId: r.note_id, score: sim });
    } catch (e) { /* ignore parse errors */ }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

/**
 * Build context for a note: the note itself + backlinks + semantically similar notes
 */
async function buildContextForNote(noteId: string, opts?: { topK?: number }) {
  const topK = opts?.topK ?? 5;
  const note = await vault.getNoteById(noteId);
  if (!note) return { contextText: '', parts: [] };

  // base context = the note content
  const parts: string[] = [];
  parts.push(`Note: ${note.title}\n\n${note.content}\n---`);

  // backlinks via GraphManager or naive scan (VaultManager can be extended)
  try {
    const backlinks = await (vault as any).getBacklinks?.(noteId); // optional
    if (backlinks && backlinks.length) {
      for (const bId of backlinks.slice(0, 6)) {
        const bn = await vault.getNoteById(bId);
        if (bn) parts.push(`Backlink (${bn.title}):\n${bn.content}\n---`);
      }
    }
  } catch (e) {
    // ignore if not implemented
  }

  // semantic neighbors via embeddings (if embeddings exist)
  try {
    // If there is an embedding for this note, use it; otherwise skip
    const embRow = DBManager.get<{ embedding_json: string }>(`SELECT embedding_json FROM embeddings WHERE note_id = ? ORDER BY createdAt DESC LIMIT 1`, [noteId]);
    if (embRow && embRow.embedding_json) {
      const noteEmbedding = JSON.parse(embRow.embedding_json) as number[];
      const similar = await topKSimilarNotesByEmbedding(noteEmbedding, topK);
      for (const s of similar) {
        if (s.noteId === noteId) continue;
        const sn = await vault.getNoteById(s.noteId);
        if (sn) parts.push(`Similar (${(s.score*100).toFixed(1)}%): ${sn.title}\n${sn.content}\n---`);
      }
    }
  } catch (e) {
    // ignore embeddings errors
  }

  const contextText = parts.join('\n');
  return { contextText, partsCount: parts.length };
}

/**
 * High-level smart action: Summarize a note with context + optional retrieval augmentation.
 * Returns AI response + metadata.
 */
export async function smartSummarize(noteId: string, opts?: { providerId?: string; max_tokens?: number; topK?: number }) {
  // build context
  const { contextText } = await buildContextForNote(noteId, { topK: opts?.topK });
  const prompt = `
You are an expert note-taking assistant. Create a concise, structured summary of the note below.
Include key points, action items (TODO), and suggested tags.

Context / Note:
${contextText}

Provide:
- Short summary (3-6 sentences)
- Bullet list of action items (TODO)
- Suggested tags (comma separated)
`;

  // Use AIAdapter; provider switching should be done in ipc handlers (setProvider)
  const aiResp = await aiAdapter.generate(prompt, { max_tokens: opts?.max_tokens ?? 300 });
  // log in DB
  await DBManager.logAIResponse(prompt, aiResp.output ?? '', aiResp.provider ?? 'unknown', { noteId, action: 'summarize' });
  return { ok: true, summary: aiResp.output, meta: { provider: aiResp.provider, latencyMs: aiResp.latencyMs } };
}

/**
 * Generic question answering over a note + context
 */
export async function smartAsk(noteId: string, question: string, opts?: { providerId?: string; max_tokens?: number; topK?: number }) {
  const { contextText } = await buildContextForNote(noteId, { topK: opts?.topK });
  const prompt = `
You are an expert assistant answering questions based on the provided note context.
Context:
${contextText}

Question: ${question}

Answer concisely, cite the note title(s) when applicable.
`;
  const aiResp = await aiAdapter.generate(prompt, { max_tokens: opts?.max_tokens ?? 400 });
  await DBManager.logAIResponse(prompt, aiResp.output ?? '', aiResp.provider ?? 'unknown', { noteId, question });
  return { ok: true, answer: aiResp.output, meta: { provider: aiResp.provider } };
}

// Export an API for ipc handlers to call
export default {
  smartSummarize,
  smartAsk,
  buildContextForNote,
  topKSimilarNotesByEmbedding,
};