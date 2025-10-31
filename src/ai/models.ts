export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AIResponse {
  prompt: string;
  response: string;
  timestamp: Date;
}

export interface Vault {
  notes: Note[];
  user: User;
}

export interface SyncStatus {
  lastSynced: Date;
  isSyncing: boolean;
}

/**
 * Simple AIModel stub for local fallback. Replace with Adapter providers later.
 */
export class AIModel {
  private name: string;
  constructor(name = 'builtin-stub') {
    this.name = name;
  }
  async generateResponse(prompt: string): Promise<string> {
    return `(${this.name}) Placeholder response for: ${prompt}`;
  }
  getDetails() {
    return { name: this.name, description: 'Local AI stub' };
  }
}