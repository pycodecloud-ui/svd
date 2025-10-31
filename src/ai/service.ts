import { AIModel } from './models';

export class AIService {
  private model: AIModel;

  // model optional for backwards compatibility
  constructor(model?: AIModel) {
    this.model = model ?? new AIModel();
  }

  public async processInput(input: string): Promise<string> {
    const processedInput = this.preprocessInput(input);
    const output = await this.model.generateResponse(processedInput);
    return output;
  }

  private preprocessInput(input: string): string {
    return input.trim();
  }

  public getModelDetails() {
    return this.model.getDetails();
  }
}