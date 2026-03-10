import { createApiRef } from '@backstage/core-plugin-api';
import { AiTemplateAssistantApi } from './types';

/**
 * API reference for the AI Template Assistant plugin.
 *
 * @public
 */
export const aiTemplateAssistantApiRef = createApiRef<AiTemplateAssistantApi>({
  id: 'plugin.ai-template-assistant.api',
});

export { AiTemplateAssistantClient } from './AiTemplateAssistantClient';
export type { AiTemplateAssistantClientOptions } from './AiTemplateAssistantClient';
export type { AiTemplateAssistantApi, ChatRequest, ChatResponse } from './types';
