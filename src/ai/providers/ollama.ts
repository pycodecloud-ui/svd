// Ollama local API provider (typischer ollama REST endpoint).
// Erwartet: Ollama läuft lokal (z.B. http://localhost:11434). Optional: process.env.OLLAMA_URL
import fetch from 'node-fetch';
import { IAIProvider, AIResponse } from '../adapter';

export class OllamaProvider implements IAIProvider {
  name = 'ollama';
  private baseUrl: string;
  private model: string;

  constructor(config?: { url?: string; model?: string }) {
    this.baseUrl = config?.url ?? process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434';
    this.model = config?.model ?? process.env.OLLAMA_MODEL ?? 'llama2';
  }

  async generate(prompt: string, opts?: any): Promise<AIResponse> {
    // Ollama's API may be /api/generate or /generate depending on version — adapt if needed
    const url = `${this.baseUrl}/api/generate`;
    const body = {
      model: this.model,
      prompt,
      max_tokens: opts?.max_tokens ?? 512,
      temperature: opts?.temperature ?? 0.2,
    };

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      timeout: opts?.timeout ?? 120000,
    });

    const json = await resp.json();
    // Adjust according to actual Ollama response shape
    const text = json?.text ?? json?.result ?? '';
    return { input: prompt, output: String(text), raw: json };
  }

  getDetails() {
    return { name: this.name, url: this.baseUrl, model: this.model };
  }
}