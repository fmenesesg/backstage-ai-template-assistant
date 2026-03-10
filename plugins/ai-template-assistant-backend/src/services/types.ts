export interface LLMService {
  generate(prompt: string): Promise<string>;
}

export interface LLMConfig {
  provider: string;
  model: string;
  apiKey: string;
  baseUrl?: string;
}

export interface ChatRequest {
  prompt: string;
  existingTemplate?: string;
}

export interface ChatResponse {
  generatedTemplate: string;
  originalTemplate?: string;
  suggestions?: string[];
  validationErrors?: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}
