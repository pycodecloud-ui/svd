// AI Adapter + provider interface to centralize cloud & local LLM access
export interface AIResponse {
  input: string;
  output: string;
  raw?: any;
  provider?: string;
  latencyMs?: number;
}

export interface IAIProvider {
  name: string;
  init?(config?: any): Promise<void> | void;
  generate(prompt: string, opts?: any): Promise<AIResponse>;
  getDetails?(): any;
}

export class AIAdapter {
  private provider: IAIProvider | null = null;

  setProvider(provider: IAIProvider) {
    this.provider = provider;
  }

  async generate(prompt: string, opts?: any): Promise<AIResponse> {
    if (!this.provider) throw new Error('No AI provider configured');
    const t0 = Date.now();
    const resp = await this.provider.generate(prompt, opts);
    resp.latencyMs = Date.now() - t0;
    resp.provider = this.provider.name;
    return resp;
  }

  getProviderDetails() {
    return this.provider?.getDetails?.() ?? { name: this.provider?.name ?? 'none' };
  }
}