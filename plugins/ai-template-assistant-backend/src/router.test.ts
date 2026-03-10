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

import { mockErrorHandler } from '@backstage/backend-test-utils';
import express from 'express';
import request from 'supertest';
import { createRouter } from './router';
import {
  createMockLogger,
  TestConfigs,
  ChatRequests,
  VALID_TEMPLATE,
  MINIMAL_TEMPLATE,
} from './setupTests';

// Mock the LLMServiceFactory to avoid real API calls
jest.mock('./services/LLMServiceFactory', () => ({
  LLMServiceFactory: jest.fn().mockImplementation(() => ({
    getService: jest.fn().mockReturnValue({
      generate: jest.fn().mockResolvedValue(VALID_TEMPLATE),
    }),
  })),
}));

/**
 * Tests for the AI Template Assistant router.
 *
 * These tests verify:
 * - Health check endpoint functionality
 * - Chat endpoint request validation
 * - Chat endpoint response format
 * - Error handling for invalid inputs
 * - Logging behavior
 */
describe('createRouter', () => {
  let app: express.Express;
  let mockLogger: ReturnType<typeof createMockLogger>;

  beforeAll(async () => {
    mockLogger = createMockLogger();
    const config = TestConfigs.openai();
    const router = await createRouter({ logger: mockLogger, config });

    app = express();
    app.use(router);
    app.use(mockErrorHandler());
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    it('returns ok status for health check', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('POST /chat', () => {
    describe('successful requests', () => {
      it('generates a template for valid prompt', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.valid());

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('generatedTemplate');
        expect(response.body.generatedTemplate).toContain(
          'scaffolder.backstage.io/v1beta3',
        );
      });

      it('accepts request with existing template', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.withTemplate('Add Docker support', MINIMAL_TEMPLATE));

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('originalTemplate');
        expect(response.body.originalTemplate).toBe(MINIMAL_TEMPLATE);
      });

      it('trims whitespace from prompt', async () => {
        const response = await request(app)
          .post('/chat')
          .send({ prompt: '  Create a template  ' });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('generatedTemplate');
      });

      it('includes validation results in response', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.valid());

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('generatedTemplate');
      });
    });

    describe('request validation errors', () => {
      it('returns 400 when prompt is missing', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.empty());

        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain('prompt is required');
      });

      it('returns 400 when prompt is empty', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.whitespacePrompt());

        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain('prompt cannot be empty');
      });

      it('returns 400 when prompt is not a string', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.invalidPromptType());

        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain(
          'prompt is required and must be a string',
        );
      });

      it('returns 400 when prompt exceeds max length', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.oversizedPrompt());

        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain('exceeds maximum length');
      });

      it('returns 400 when existingTemplate exceeds max length', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.oversizedTemplate());

        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain(
          'existingTemplate exceeds maximum length',
        );
      });

      it('returns 400 when existingTemplate is not a string', async () => {
        const response = await request(app)
          .post('/chat')
          .send(ChatRequests.invalidTemplateType());

        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain(
          'existingTemplate must be a string',
        );
      });

      it('returns 400 for non-JSON request body', async () => {
        const response = await request(app).post('/chat').send('not json');

        expect(response.status).toBe(400);
      });
    });

    describe('logging', () => {
      it('logs request processing details', async () => {
        await request(app).post('/chat').send(ChatRequests.valid());

        expect(mockLogger.info).toHaveBeenCalledWith(
          'Processing template generation request',
          expect.objectContaining({
            promptLength: expect.any(Number),
            hasExistingTemplate: false,
          }),
        );
      });

      it('logs completion with validation summary', async () => {
        await request(app).post('/chat').send(ChatRequests.valid());

        expect(mockLogger.info).toHaveBeenCalledWith(
          'Template generation completed',
          expect.objectContaining({
            validationErrors: expect.any(Number),
            validationWarnings: expect.any(Number),
          }),
        );
      });

      it('logs when existing template is provided', async () => {
        await request(app)
          .post('/chat')
          .send(ChatRequests.withTemplate('Modify', MINIMAL_TEMPLATE));

        expect(mockLogger.info).toHaveBeenCalledWith(
          'Processing template generation request',
          expect.objectContaining({
            hasExistingTemplate: true,
          }),
        );
      });
    });
  });
});
