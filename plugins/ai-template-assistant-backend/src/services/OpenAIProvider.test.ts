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

import { OpenAIProvider } from './OpenAIProvider';
import {
  TestConstants,
  VALID_TEMPLATE,
  OpenAIResponses,
} from '../setupTests';
import type { LLMConfig } from './types';

// Mock the openai module
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn(),
      },
    },
  }));
});

import OpenAI from 'openai';

const MockedOpenAI = OpenAI as jest.MockedClass<typeof OpenAI>;

/**
 * Tests for the OpenAI Provider implementation.
 *
 * These tests verify:
 * - OpenAI client initialization
 * - Chat completion API calls
 * - Response content extraction
 * - Error handling for various failure scenarios
 */
describe('OpenAIProvider', () => {
  let provider: OpenAIProvider;
  let mockCreate: jest.Mock;

  /** Default configuration for tests */
  const defaultConfig: LLMConfig = {
    provider: 'openai',
    model: TestConstants.MODEL,
    apiKey: TestConstants.API_KEY,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockCreate = jest.fn();
    MockedOpenAI.mockImplementation(
      () =>
        ({
          chat: {
            completions: {
              create: mockCreate,
            },
          },
        }) as unknown as OpenAI,
    );

    provider = new OpenAIProvider(defaultConfig);
  });

  describe('constructor', () => {
    it('initializes OpenAI client with API key', () => {
      expect(MockedOpenAI).toHaveBeenCalledWith({
        apiKey: TestConstants.API_KEY,
        baseURL: undefined,
      });
    });

    it('initializes OpenAI client with custom baseURL', () => {
      const configWithBaseUrl: LLMConfig = {
        ...defaultConfig,
        baseUrl: 'http://localhost:11434/v1',
      };

      const customProvider = new OpenAIProvider(configWithBaseUrl);

      expect(customProvider).toBeDefined();
      expect(MockedOpenAI).toHaveBeenCalledWith({
        apiKey: TestConstants.API_KEY,
        baseURL: 'http://localhost:11434/v1',
      });
    });

    it('uses default model when not specified', () => {
      const configWithEmptyModel: LLMConfig = {
        ...defaultConfig,
        model: '',
      };

      const providerWithDefault = new OpenAIProvider(configWithEmptyModel);

      expect(providerWithDefault).toBeDefined();
    });
  });

  describe('generate', () => {
    describe('successful requests', () => {
      it('calls OpenAI chat completions with correct parameters', async () => {
        mockCreate.mockResolvedValue(OpenAIResponses.success('Generated content'));

        const prompt = 'Create a Node.js template';
        await provider.generate(prompt);

        expect(mockCreate).toHaveBeenCalledWith({
          model: TestConstants.MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 4096,
        });
      });

      it('returns the generated content', async () => {
        mockCreate.mockResolvedValue(OpenAIResponses.success(VALID_TEMPLATE));

        const result = await provider.generate('Create a template');

        expect(result).toBe(VALID_TEMPLATE);
      });
    });

    describe('error handling', () => {
      it('throws error when response content is null', async () => {
        mockCreate.mockResolvedValue(OpenAIResponses.empty());

        await expect(provider.generate('Test prompt')).rejects.toThrow(
          'No response received from OpenAI',
        );
      });

      it('throws error when choices array is empty', async () => {
        mockCreate.mockResolvedValue(OpenAIResponses.noChoices());

        await expect(provider.generate('Test prompt')).rejects.toThrow(
          'No response received from OpenAI',
        );
      });

      it('throws error when message is undefined', async () => {
        mockCreate.mockResolvedValue(OpenAIResponses.undefinedMessage());

        await expect(provider.generate('Test prompt')).rejects.toThrow(
          'No response received from OpenAI',
        );
      });

      it('throws error when content is empty string', async () => {
        mockCreate.mockResolvedValue(OpenAIResponses.emptyString());

        await expect(provider.generate('Test prompt')).rejects.toThrow(
          'No response received from OpenAI',
        );
      });

      it('propagates OpenAI API errors', async () => {
        const apiError = new Error('API rate limit exceeded');
        mockCreate.mockRejectedValue(apiError);

        await expect(provider.generate('Test prompt')).rejects.toThrow(
          'API rate limit exceeded',
        );
      });
    });
  });
});
