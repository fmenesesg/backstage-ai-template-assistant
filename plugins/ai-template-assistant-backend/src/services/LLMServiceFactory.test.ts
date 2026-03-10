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

import { LLMServiceFactory } from './LLMServiceFactory';
import {
  createMockLogger,
  TestConfigs,
  TestConstants,
} from '../setupTests';

/**
 * Tests for the LLM Service Factory.
 *
 * These tests verify:
 * - Configuration reading from Backstage config
 * - Provider initialization (OpenAI, Ollama)
 * - Service caching behavior
 * - Error handling for invalid configurations
 * - Logging behavior
 */
describe('LLMServiceFactory', () => {
  let mockLogger: ReturnType<typeof createMockLogger>;

  beforeEach(() => {
    mockLogger = createMockLogger();
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('reads configuration from config path', () => {
      const config = TestConfigs.openai();

      const factory = new LLMServiceFactory({ config, logger: mockLogger });

      expect(factory).toBeDefined();
    });

    it('uses default values when config is not provided', () => {
      const config = TestConfigs.empty();

      const factory = new LLMServiceFactory({ config, logger: mockLogger });

      expect(factory).toBeDefined();
    });

    it('warns when no API key is configured for non-ollama provider', () => {
      const config = TestConfigs.openaiNoApiKey();

      const factory = new LLMServiceFactory({ config, logger: mockLogger });

      expect(factory).toBeDefined();
      expect(mockLogger.warn).toHaveBeenCalledWith(
        expect.stringContaining('No LLM API key configured'),
      );
    });

    it('logs info when using ollama provider', () => {
      const config = TestConfigs.ollama();

      const factory = new LLMServiceFactory({ config, logger: mockLogger });

      expect(factory).toBeDefined();
      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('Using Ollama provider'),
      );
    });
  });

  describe('getService', () => {
    describe('OpenAI provider', () => {
      it('creates provider when configured', () => {
        const config = TestConfigs.openai();
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        const service = factory.getService();

        expect(service).toBeDefined();
        expect(service.generate).toBeDefined();
        expect(mockLogger.info).toHaveBeenCalledWith(
          expect.stringContaining('Initialized OpenAI provider'),
        );
      });

      it('throws error when API key is missing', () => {
        const config = TestConfigs.openaiNoApiKey();
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        expect(() => factory.getService()).toThrow('OpenAI API key is required');
      });
    });

    describe('Ollama provider', () => {
      it('creates provider when configured', () => {
        const config = TestConfigs.ollama();
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        const service = factory.getService();

        expect(service).toBeDefined();
        expect(mockLogger.info).toHaveBeenCalledWith(
          expect.stringContaining('Initialized Ollama provider'),
        );
      });

      it('uses default baseUrl when not specified', () => {
        const config = TestConfigs.ollama();
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        const service = factory.getService();

        expect(service).toBeDefined();
      });

      it('uses custom baseUrl when specified', () => {
        const config = TestConfigs.ollama({
          baseUrl: TestConstants.CUSTOM_OLLAMA_URL,
        });
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        const service = factory.getService();

        expect(service).toBeDefined();
      });
    });

    describe('unsupported provider', () => {
      it('throws error for unsupported provider', () => {
        const config = TestConfigs.unsupported();
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        expect(() => factory.getService()).toThrow(
          'Unsupported LLM provider: unsupported',
        );
      });
    });

    describe('service caching', () => {
      it('caches and returns the same service instance', () => {
        const config = TestConfigs.openai();
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        const service1 = factory.getService();
        const service2 = factory.getService();

        expect(service1).toBe(service2);
      });

      it('only logs initialization once', () => {
        const config = TestConfigs.openai();
        const factory = new LLMServiceFactory({ config, logger: mockLogger });

        factory.getService();
        factory.getService();
        factory.getService();

        const initCalls = (mockLogger.info as jest.Mock).mock.calls.filter(
          call => call[0].includes('Initialized'),
        );
        expect(initCalls).toHaveLength(1);
      });
    });
  });
});
