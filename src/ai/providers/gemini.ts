// Google Gemini / PaLM2 minimal provider via Generative Language API.
// Benötigt: process.env.GEMINI_API_KEY und optional GEMINI_MODEL
import fetch from 'node-fetch';
import { IAIProvider, AIResponse } from '../adapter';

export class GeminiProvider implements IAIProvider {
  name = 'gemini';
  private apiKey: string;
  private model: string;

  constructor(config?: { apiKey?: string; model?: string }) {
    this.apiKey = config?.apiKey ?? process.env.GEMINI_API_KEY ?? '';
    this.model = config?.model ?? process.env.GEMINI_MODEL ?? 'models/text-bison-001';
    if (!this.apiKey) throw new Error('Gemini API key not provided');
  }

  async generate(prompt: string, opts?: any): Promise<AIResponse> {
    // Endpoint for Google Generative API (may require enabling the API & correct path)
    const url = `https://generativelanguage.googleapis.com/v1beta2/${this.model}:generateText?key=${this.apiKey}`;
    const body = {
      prompt: { text: prompt },
      temperature: opts?.temperature ?? 0.2,
      candidateCount: 1,
      // Weitere parameter nach Bedarf
    };

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      timeout: opts?.timeout ?? 60000,
    });

    const json = await resp.json();
    const text = json?.candidates?.[0]?.content ?? json?.output ?? '';
    return { input: prompt, output: String(text), raw: json };
  }

  getDetails() {
    return { name: this.name, model: this.model };
  }
}