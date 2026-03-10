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

import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import request from 'supertest';
import { aiTemplateAssistantPlugin } from './plugin';
import { TestConfigs, VALID_TEMPLATE, ChatRequests } from './setupTests';

// Mock the LLMServiceFactory to avoid real API calls during integration tests
jest.mock('./services/LLMServiceFactory', () => ({
  LLMServiceFactory: jest.fn().mockImplementation(() => ({
    getService: jest.fn().mockReturnValue({
      generate: jest.fn().mockResolvedValue(VALID_TEMPLATE),
    }),
  })),
}));

/**
 * Integration tests for the AI Template Assistant backend plugin.
 *
 * These tests verify:
 * - Plugin registration with the Backstage backend
 * - HTTP router mounting at the correct path
 * - Authentication policy for health endpoint
 * - End-to-end request handling
 */
describe('aiTemplateAssistantPlugin', () => {
  describe('plugin definition', () => {
    it('exports a valid backend plugin', () => {
      expect(aiTemplateAssistantPlugin).toBeDefined();
      expect(aiTemplateAssistantPlugin).toHaveProperty('$$type');
    });
  });

  describe('integration with startTestBackend', () => {
    /**
     * Helper to create a test backend with the specified configuration.
     */
    async function createTestBackend(configType: 'openai' | 'ollama' = 'openai') {
      return startTestBackend({
        features: [
          aiTemplateAssistantPlugin,
          mockServices.rootConfig.factory({
            data: TestConfigs.asData(configType),
          }),
        ],
      });
    }

    describe('health endpoint', () => {
      it('responds to GET /api/ai-template-assistant/health', async () => {
        const { server } = await createTestBackend();

        const response = await request(server).get(
          '/api/ai-template-assistant/health',
        );

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ status: 'ok' });
      });

      it('allows unauthenticated access to health endpoint', async () => {
        const { server } = await createTestBackend();

        const response = await request(server)
          .get('/api/ai-template-assistant/health')
          .set('Authorization', '');

        expect(response.status).toBe(200);
      });
    });

    describe('chat endpoint', () => {
      it('responds to POST /api/ai-template-assistant/chat', async () => {
        const { server } = await createTestBackend();

        const response = await request(server)
          .post('/api/ai-template-assistant/chat')
          .send(ChatRequests.valid());

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('generatedTemplate');
      });

      it('validates request body', async () => {
        const { server } = await createTestBackend();

        const response = await request(server)
          .post('/api/ai-template-assistant/chat')
          .send(ChatRequests.empty());

        expect(response.status).toBe(400);
      });

      it('returns generated template in response', async () => {
        const { server } = await createTestBackend();

        const response = await request(server)
          .post('/api/ai-template-assistant/chat')
          .send(ChatRequests.valid('Create a Python service'));

        expect(response.status).toBe(200);
        expect(response.body.generatedTemplate).toContain('scaffolder.backstage.io');
      });
    });

    describe('provider configuration', () => {
      it('works with OpenAI provider configuration', async () => {
        const { server } = await createTestBackend('openai');

        const response = await request(server).get(
          '/api/ai-template-assistant/health',
        );

        expect(response.status).toBe(200);
      });

      it('works with Ollama provider configuration', async () => {
        const { server } = await createTestBackend('ollama');

        const response = await request(server).get(
          '/api/ai-template-assistant/health',
        );

        expect(response.status).toBe(200);
      });
    });
  });
});
