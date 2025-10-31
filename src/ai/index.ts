import { AIModel } from './models';
import { AIService } from './service';

export class AIInterface {
  private model: AIModel;
  private service: AIService;

  constructor() {
    this.model = new AIModel();
    this.service = new AIService(this.model);
  }

  public async generateResponse(input: string): Promise<string> {
    const response = await this.service.processInput(input);
    return response;
  }

  public getModelDetails(): object {
    return this.model.getDetails();
  }
}

export { AIModel } from './models';
export { AIService } from './service';
