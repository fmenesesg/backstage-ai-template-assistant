import { Config } from '@backstage/config';
import { LoggerService } from '@backstage/backend-plugin-api';
import { LLMService, LLMConfig } from './types';
import { OpenAIProvider } from './OpenAIProvider';

export interface LLMServiceFactoryOptions {
  config: Config;
  logger: LoggerService;
}

export class LLMServiceFactory {
  private readonly llmConfig: LLMConfig;
  private readonly logger: LoggerService;
  private cachedService?: LLMService;

  constructor(options: LLMServiceFactoryOptions) {
    const { config, logger } = options;
    this.logger = logger;

    const configPath = 'aiTemplateAssistant.llm';
    const provider = config.getOptionalString(`${configPath}.provider`) ?? 'openai';
    const model = config.getOptionalString(`${configPath}.model`) ?? 'gpt-4o-mini';
    const apiKey = config.getOptionalString(`${configPath}.apiKey`) ?? '';
    const baseUrl = config.getOptionalString(`${configPath}.baseUrl`);

    this.llmConfig = { provider, model, apiKey, baseUrl };
    this.validateConfig();
  }

  private validateConfig(): void {
    const isOllama = this.llmConfig.provider.toLowerCase() === 'ollama';

    if (!this.llmConfig.apiKey && !isOllama) {
      this.logger.warn(
        'No LLM API key configured. Set aiTemplateAssistant.llm.apiKey in app-config.yaml or OPENAI_API_KEY environment variable.',
      );
    }

    if (isOllama) {
      this.logger.info('Using Ollama provider for local LLM inference');
    }
  }

  getService(): LLMService {
    if (this.cachedService) {
      return this.cachedService;
    }

    const provider = this.llmConfig.provider.toLowerCase();

    switch (provider) {
      case 'openai':
        if (!this.llmConfig.apiKey) {
          throw new Error(
            'OpenAI API key is required. Configure aiTemplateAssistant.llm.apiKey in app-config.yaml',
          );
        }
        this.cachedService = new OpenAIProvider(this.llmConfig);
        this.logger.info(`Initialized OpenAI provider with model: ${this.llmConfig.model}`);
        break;
      case 'ollama':
        this.cachedService = new OpenAIProvider({
          ...this.llmConfig,
          apiKey: this.llmConfig.apiKey || 'ollama',
          baseUrl: this.llmConfig.baseUrl || 'http://localhost:11434/v1',
        });
        this.logger.info(`Initialized Ollama provider with model: ${this.llmConfig.model}`);
        break;
      default:
        throw new Error(
          `Unsupported LLM provider: ${provider}. Supported providers: openai, ollama`,
        );
    }

    return this.cachedService;
  }
}
