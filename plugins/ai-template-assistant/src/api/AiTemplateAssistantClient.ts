import { DiscoveryApi, FetchApi } from '@backstage/core-plugin-api';
import { ResponseError } from '@backstage/errors';
import { AiTemplateAssistantApi, ChatRequest, ChatResponse } from './types';

/**
 * Options for creating the AI Template Assistant API client.
 */
export interface AiTemplateAssistantClientOptions {
  /** Discovery API for resolving backend base URLs */
  discoveryApi: DiscoveryApi;
  /** Fetch API for making HTTP requests with proper authentication */
  fetchApi: FetchApi;
}

/**
 * Client implementation for the AI Template Assistant API.
 *
 * This client communicates with the backend plugin to generate and modify
 * Backstage scaffolder templates using AI.
 *
 * @example
 * ```ts
 * const client = new AiTemplateAssistantClient({
 *   discoveryApi,
 *   fetchApi,
 * });
 *
 * const response = await client.chat({
 *   prompt: 'Create a template for a Node.js microservice',
 * });
 * ```
 */
export class AiTemplateAssistantClient implements AiTemplateAssistantApi {
  private readonly discoveryApi: DiscoveryApi;
  private readonly fetchApi: FetchApi;

  constructor(options: AiTemplateAssistantClientOptions) {
    this.discoveryApi = options.discoveryApi;
    this.fetchApi = options.fetchApi;
  }

  /**
   * Generates or modifies a Backstage scaffolder template using AI.
   *
   * @param request - The chat request containing the prompt and optional existing template
   * @returns Promise resolving to the generated template and metadata
   * @throws ResponseError if the request fails
   */
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const baseUrl = await this.discoveryApi.getBaseUrl('ai-template-assistant');

    const response = await this.fetchApi.fetch(`${baseUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }

    return response.json();
  }

  /**
   * Checks the health status of the backend service.
   *
   * @returns Promise resolving to the health status
   * @throws ResponseError if the health check fails
   */
  async health(): Promise<{ status: string }> {
    const baseUrl = await this.discoveryApi.getBaseUrl('ai-template-assistant');

    const response = await this.fetchApi.fetch(`${baseUrl}/health`);

    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }

    return response.json();
  }
}
