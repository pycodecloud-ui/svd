// Minimal OpenAI provider for Main process. Requires OPENAI_API_KEY in env.
import fetch from 'node-fetch';
import { IAIProvider, AIResponse } from '../adapter';

export class OpenAIProvider implements IAIProvider {
  name = 'openai';
  private apiKey: string;
  private model: string;

  constructor(config?: { apiKey?: string; model?: string }) {
    this.apiKey = config?.apiKey ?? process.env.OPENAI_API_KEY ?? '';
    this.model = config?.model ?? process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
    if (!this.apiKey) throw new Error('OpenAI API key not provided');
  }

  async generate(prompt: string, opts?: any): Promise<AIResponse> {
    const body: any = {
      model: this.model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: opts?.max_tokens ?? 512,
      temperature: opts?.temperature ?? 0.2,
    };

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      // node-fetch ignores timeout option in v3; production: use AbortController
    });

    const json = await resp.json();
    const text = json?.choices?.[0]?.message?.content ?? json?.choices?.[0]?.text ?? '';
    return { input: prompt, output: String(text), raw: json };
  }

  getDetails() {
    return { name: this.name, model: this.model };
  }
}