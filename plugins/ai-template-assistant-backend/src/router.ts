import express, { Router, Request, Response, NextFunction } from 'express';
import { Config } from '@backstage/config';
import { LoggerService } from '@backstage/backend-plugin-api';
import { InputError } from '@backstage/errors';
import {
  LLMServiceFactory,
  PromptBuilder,
  validateTemplate,
  extractYamlFromResponse,
  ChatRequest,
  ChatResponse,
} from './services';

/**
 * Options for creating the AI Template Assistant router.
 */
export interface RouterOptions {
  logger: LoggerService;
  config: Config;
}

/**
 * Maximum allowed length for prompt input.
 */
const MAX_PROMPT_LENGTH = 10000;

/**
 * Maximum allowed length for existing template input.
 */
const MAX_TEMPLATE_LENGTH = 50000;

/**
 * Validates the chat request body and returns typed request.
 */
function validateChatRequest(body: unknown): ChatRequest {
  if (!body || typeof body !== 'object') {
    throw new InputError('Request body must be a JSON object');
  }

  const { prompt, existingTemplate } = body as Record<string, unknown>;

  if (!prompt || typeof prompt !== 'string') {
    throw new InputError('prompt is required and must be a string');
  }

  if (prompt.trim().length === 0) {
    throw new InputError('prompt cannot be empty');
  }

  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new InputError(`prompt exceeds maximum length of ${MAX_PROMPT_LENGTH} characters`);
  }

  if (existingTemplate !== undefined && typeof existingTemplate !== 'string') {
    throw new InputError('existingTemplate must be a string');
  }

  if (existingTemplate && existingTemplate.length > MAX_TEMPLATE_LENGTH) {
    throw new InputError(`existingTemplate exceeds maximum length of ${MAX_TEMPLATE_LENGTH} characters`);
  }

  return {
    prompt: prompt.trim(),
    existingTemplate: existingTemplate as string | undefined,
  };
}

/**
 * Async handler wrapper that properly catches errors and forwards them to Express error middleware.
 */
function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

/**
 * Creates the Express router for the AI Template Assistant backend plugin.
 *
 * @param options - Router configuration options
 * @returns Express Router instance
 */
export async function createRouter(options: RouterOptions): Promise<Router> {
  const { logger, config } = options;
  const router = Router();

  router.use(express.json());

  const llmServiceFactory = new LLMServiceFactory({ config, logger });
  const promptBuilder = new PromptBuilder();

  router.post(
    '/chat',
    asyncHandler(async (req, res) => {
      const request = validateChatRequest(req.body);

      logger.info('Processing template generation request', {
        promptLength: request.prompt.length,
        hasExistingTemplate: !!request.existingTemplate,
      });

      const llmService = llmServiceFactory.getService();
      const fullPrompt = promptBuilder.buildPrompt(request.prompt, request.existingTemplate);

      const llmResponse = await llmService.generate(fullPrompt);
      const generatedTemplate = extractYamlFromResponse(llmResponse);
      const validation = validateTemplate(generatedTemplate);

      const allIssues = [...validation.errors, ...validation.warnings];

      let suggestions: string[] = [];
      try {
        const suggestionsPrompt = promptBuilder.buildSuggestionsPrompt(generatedTemplate);
        const suggestionsResponse = await llmService.generate(suggestionsPrompt);
        suggestions = parseSuggestions(suggestionsResponse);
      } catch (e) {
        logger.debug('Failed to generate suggestions', {
          error: e instanceof Error ? e.message : String(e),
        });
      }

      const response: ChatResponse = {
        generatedTemplate,
        originalTemplate: request.existingTemplate,
        suggestions: suggestions.length > 0 ? suggestions : undefined,
        validationErrors: allIssues.length > 0 ? allIssues : undefined,
      };

      logger.info('Template generation completed', {
        validationErrors: validation.errors.length,
        validationWarnings: validation.warnings.length,
      });

      res.json(response);
    }),
  );

  router.get('/health', (_, res) => {
    res.json({ status: 'ok' });
  });

  return router;
}

/**
 * Parses the LLM suggestions response into a clean list of strings.
 */
function parseSuggestions(response: string): string[] {
  return response
    .split('\n')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('-'))
    .map(s => s.replace(/^[\d.)\-*]\s*/, ''))
    .filter(s => s.length > 0)
    .slice(0, 3);
}
