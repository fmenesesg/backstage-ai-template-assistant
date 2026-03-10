/*
 * Copyright 2024 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { AiTemplateAssistantClient } from './AiTemplateAssistantClient';
import {
  mockDiscoveryApi,
  createMockFetchApi,
  createMockChatResponse,
  TestConstants,
  VALID_TEMPLATE_YAML,
} from '../testUtils';

/**
 * Tests for the AI Template Assistant API client.
 *
 * These tests verify:
 * - Proper URL construction using discovery API
 * - Request formatting and headers
 * - Response parsing
 * - Error handling
 */
describe('AiTemplateAssistantClient', () => {
  describe('chat', () => {
    it('sends a POST request to the correct endpoint', async () => {
      const mockResponse = createMockChatResponse();
      const fetchApi = createMockFetchApi(mockResponse);

      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      await client.chat({ prompt: TestConstants.DEFAULT_PROMPT });

      expect(mockDiscoveryApi.getBaseUrl).toHaveBeenCalledWith(
        'ai-template-assistant',
      );
      expect(fetchApi.fetch).toHaveBeenCalledWith(
        `${TestConstants.API_BASE_URL}/chat`,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    it('includes prompt in the request body', async () => {
      const fetchApi = createMockFetchApi(createMockChatResponse());
      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      await client.chat({ prompt: 'Create a Python service' });

      const callArgs = fetchApi.fetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body).toEqual({ prompt: 'Create a Python service' });
    });

    it('includes existingTemplate when provided', async () => {
      const fetchApi = createMockFetchApi(createMockChatResponse());
      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      await client.chat({
        prompt: 'Add Docker support',
        existingTemplate: VALID_TEMPLATE_YAML,
      });

      const callArgs = fetchApi.fetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);

      expect(body).toEqual({
        prompt: 'Add Docker support',
        existingTemplate: VALID_TEMPLATE_YAML,
      });
    });

    it('returns the generated template response', async () => {
      const mockResponse = createMockChatResponse({
        generatedTemplate: 'apiVersion: scaffolder.backstage.io/v1beta3\nkind: Template',
        suggestions: ['Add tests'],
      });
      const fetchApi = createMockFetchApi(mockResponse);

      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      const result = await client.chat({ prompt: 'Create a template' });

      expect(result.generatedTemplate).toContain('scaffolder.backstage.io');
      expect(result.suggestions).toContain('Add tests');
    });

    it('throws ResponseError on non-ok response', async () => {
      const fetchApi = {
        fetch: jest.fn().mockResolvedValue({
          ok: false,
          status: 400,
          statusText: 'Bad Request',
          json: jest.fn().mockResolvedValue({ error: { message: 'Invalid prompt' } }),
          headers: new Headers({ 'content-type': 'application/json' }),
        }),
      };

      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      await expect(client.chat({ prompt: '' })).rejects.toThrow();
    });

    it('handles network errors', async () => {
      const fetchApi = {
        fetch: jest.fn().mockRejectedValue(new Error('Network error')),
      };

      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      await expect(
        client.chat({ prompt: TestConstants.DEFAULT_PROMPT }),
      ).rejects.toThrow('Network error');
    });
  });

  describe('health', () => {
    it('sends a GET request to the health endpoint', async () => {
      const fetchApi = createMockFetchApi({ status: 'ok' });
      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      await client.health();

      expect(mockDiscoveryApi.getBaseUrl).toHaveBeenCalledWith(
        'ai-template-assistant',
      );
      expect(fetchApi.fetch).toHaveBeenCalledWith(
        `${TestConstants.API_BASE_URL}/health`,
      );
    });

    it('returns health status', async () => {
      const fetchApi = createMockFetchApi({ status: 'ok' });
      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      const result = await client.health();

      expect(result).toEqual({ status: 'ok' });
    });

    it('throws ResponseError on non-ok response', async () => {
      const fetchApi = {
        fetch: jest.fn().mockResolvedValue({
          ok: false,
          status: 503,
          statusText: 'Service Unavailable',
          json: jest.fn().mockResolvedValue({ error: { message: 'Service down' } }),
          headers: new Headers({ 'content-type': 'application/json' }),
        }),
      };

      const client = new AiTemplateAssistantClient({
        discoveryApi: mockDiscoveryApi,
        fetchApi,
      });

      await expect(client.health()).rejects.toThrow();
    });
  });
});
