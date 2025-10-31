// LMStudio local API provider (falls du LM Studio mit einem lokalen REST-Server betreibst).
// Setze LMSTUDIO_URL z.B. http://127.0.0.1:8080
import fetch from 'node-fetch';
import { IAIProvider, AIResponse } from '../adapter';

export class LMStudioProvider implements IAIProvider {
  name = 'lmstudio';
  private baseUrl: string;
  private model: string;

  constructor(config?: { url?: string; model?: string }) {
    this.baseUrl = config?.url ?? process.env.LMSTUDIO_URL ?? 'http://127.0.0.1:8080';
    this.model = config?.model ?? process.env.LMSTUDIO_MODEL ?? 'default';
  }

  async generate(prompt: string, opts?: any): Promise<AIResponse> {
    const url = `${this.baseUrl}/api/generate`;
    const body = { model: this.model, prompt, max_tokens: opts?.max_tokens ?? 512 };
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      timeout: opts?.timeout ?? 120000,
    });
    const json = await resp.json();
    const text = json?.result ?? json?.text ?? '';
    return { input: prompt, output: String(text), raw: json };
  }

  getDetails() {
    return { name: this.name, url: this.baseUrl, model: this.model };
  }
}