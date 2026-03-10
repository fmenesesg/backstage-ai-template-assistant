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

/**
 * @file Test fixtures and utilities for the AI Template Assistant backend plugin.
 *
 * This file provides shared test data, configuration factories, and helper
 * functions used across the test suite. It follows Backstage testing patterns
 * and is designed to be imported only by test files (*.test.ts).
 */

import { ConfigReader } from '@backstage/config';
import { mockServices } from '@backstage/backend-test-utils';
import type { LLMService } from './services/types';

/**
 * Test constants for consistent test data across the test suite.
 */
export const TestConstants = {
  /** Default test API key */
  API_KEY: 'test-api-key',
  /** Default test model */
  MODEL: 'gpt-4o-mini',
  /** Default Ollama model */
  OLLAMA_MODEL: 'llama3.1:8b',
  /** Custom Ollama base URL */
  CUSTOM_OLLAMA_URL: 'http://custom-ollama:11434/v1',
  /** Max prompt length for validation */
  MAX_PROMPT_LENGTH: 10000,
  /** Max template length for validation */
  MAX_TEMPLATE_LENGTH: 50000,
} as const;

/**
 * Valid scaffolder template for testing.
 * This template includes all required and recommended fields.
 */
export const VALID_TEMPLATE = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test-template
  title: Test Template
  description: A test template for unit testing
spec:
  owner: user:guest
  type: service
  parameters:
    - title: Configuration
      required:
        - name
      properties:
        name:
          type: string
          title: Component name
  steps:
    - id: fetch
      name: Fetch template
      action: fetch:template
      input:
        url: ./skeleton
  output:
    links:
      - title: Repository
        url: \${{ steps.publish.output.remoteUrl }}`;

/**
 * Minimal valid template with only required fields.
 */
export const MINIMAL_TEMPLATE = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: minimal-template
spec:
  parameters: []
  steps:
    - id: log
      action: debug:log
      input:
        message: Hello`;

/**
 * Template with validation warnings but no errors.
 */
export const TEMPLATE_WITH_WARNINGS = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test
spec:
  parameters: []
  steps:
    - id: test
      action: fetch:template`;

/**
 * Creates a mock LLM service for testing.
 *
 * @param overrides - Optional overrides for the generate function
 * @returns Mock LLM service
 */
export function createMockLLMService(
  overrides?: Partial<LLMService>,
): LLMService {
  return {
    generate: jest.fn().mockResolvedValue(VALID_TEMPLATE),
    ...overrides,
  };
}

/**
 * Creates a mock LLMServiceFactory for jest.mock().
 *
 * @param template - Template to return from generate()
 * @returns Factory mock configuration
 */
export function createLLMServiceFactoryMock(template: string = VALID_TEMPLATE) {
  return {
    LLMServiceFactory: jest.fn().mockImplementation(() => ({
      getService: jest.fn().mockReturnValue({
        generate: jest.fn().mockResolvedValue(template),
      }),
    })),
  };
}

/**
 * Configuration presets for different test scenarios.
 */
export const TestConfigs = {
  /**
   * Creates OpenAI provider configuration.
   */
  openai(options?: { model?: string; apiKey?: string }) {
    return new ConfigReader({
      aiTemplateAssistant: {
        llm: {
          provider: 'openai',
          model: options?.model ?? TestConstants.MODEL,
          apiKey: options?.apiKey ?? TestConstants.API_KEY,
        },
      },
    });
  },

  /**
   * Creates Ollama provider configuration.
   */
  ollama(options?: { model?: string; baseUrl?: string }) {
    return new ConfigReader({
      aiTemplateAssistant: {
        llm: {
          provider: 'ollama',
          model: options?.model ?? TestConstants.OLLAMA_MODEL,
          ...(options?.baseUrl && { baseUrl: options.baseUrl }),
        },
      },
    });
  },

  /**
   * Creates empty configuration.
   */
  empty() {
    return new ConfigReader({});
  },

  /**
   * Creates configuration with unsupported provider.
   */
  unsupported() {
    return new ConfigReader({
      aiTemplateAssistant: {
        llm: {
          provider: 'unsupported',
          model: 'test',
          apiKey: 'key',
        },
      },
    });
  },

  /**
   * Creates OpenAI configuration without API key.
   */
  openaiNoApiKey() {
    return new ConfigReader({
      aiTemplateAssistant: {
        llm: {
          provider: 'openai',
          model: 'gpt-4',
        },
      },
    });
  },

  /**
   * Creates config data object for mockServices.rootConfig.factory().
   */
  asData(config: 'openai' | 'ollama') {
    if (config === 'openai') {
      return {
        aiTemplateAssistant: {
          llm: {
            provider: 'openai',
            model: TestConstants.MODEL,
            apiKey: TestConstants.API_KEY,
          },
        },
      };
    }
    return {
      aiTemplateAssistant: {
        llm: {
          provider: 'ollama',
          model: TestConstants.OLLAMA_MODEL,
        },
      },
    };
  },
};

/**
 * Creates a fresh mock logger instance.
 * Use this in beforeEach to ensure clean state.
 */
export function createMockLogger() {
  return mockServices.logger.mock();
}

/**
 * Template builder for creating test templates with specific characteristics.
 */
export class TestTemplateBuilder {
  private template: Record<string, unknown> = {
    apiVersion: 'scaffolder.backstage.io/v1beta3',
    kind: 'Template',
    metadata: { name: 'test' },
    spec: {
      parameters: [],
      steps: [{ id: 'test', action: 'debug:log' }],
    },
  };

  withName(name: string): this {
    (this.template.metadata as Record<string, unknown>).name = name;
    return this;
  }

  withTitle(title: string): this {
    (this.template.metadata as Record<string, unknown>).title = title;
    return this;
  }

  withDescription(description: string): this {
    (this.template.metadata as Record<string, unknown>).description =
      description;
    return this;
  }

  withOwner(owner: string): this {
    (this.template.spec as Record<string, unknown>).owner = owner;
    return this;
  }

  withType(type: string): this {
    (this.template.spec as Record<string, unknown>).type = type;
    return this;
  }

  withApiVersion(apiVersion: string): this {
    this.template.apiVersion = apiVersion;
    return this;
  }

  withKind(kind: string): this {
    this.template.kind = kind;
    return this;
  }

  withoutMetadata(): this {
    delete this.template.metadata;
    return this;
  }

  withoutSpec(): this {
    delete this.template.spec;
    return this;
  }

  withoutParameters(): this {
    delete (this.template.spec as Record<string, unknown>).parameters;
    return this;
  }

  withoutSteps(): this {
    delete (this.template.spec as Record<string, unknown>).steps;
    return this;
  }

  withParameters(params: unknown): this {
    (this.template.spec as Record<string, unknown>).parameters = params;
    return this;
  }

  withSteps(steps: unknown[]): this {
    (this.template.spec as Record<string, unknown>).steps = steps;
    return this;
  }

  withOutput(output: unknown): this {
    (this.template.spec as Record<string, unknown>).output = output;
    return this;
  }

  /**
   * Builds and returns the template as a YAML string.
   */
  build(): string {
    const yaml = require('yaml');
    return yaml.stringify(this.template);
  }

  /**
   * Builds and returns the template as an object.
   */
  buildObject(): Record<string, unknown> {
    return { ...this.template };
  }
}

/**
 * Creates a new TestTemplateBuilder instance.
 */
export function templateBuilder(): TestTemplateBuilder {
  return new TestTemplateBuilder();
}

/**
 * OpenAI API response fixtures for mocking.
 */
export const OpenAIResponses = {
  /**
   * Creates a successful chat completion response.
   */
  success(content: string) {
    return {
      choices: [
        {
          message: { content },
        },
      ],
    };
  },

  /**
   * Creates an empty response (no content).
   */
  empty() {
    return {
      choices: [
        {
          message: { content: null },
        },
      ],
    };
  },

  /**
   * Creates a response with empty choices array.
   */
  noChoices() {
    return { choices: [] };
  },

  /**
   * Creates a response with undefined message.
   */
  undefinedMessage() {
    return {
      choices: [{ message: undefined }],
    };
  },

  /**
   * Creates a response with empty string content.
   */
  emptyString() {
    return {
      choices: [
        {
          message: { content: '' },
        },
      ],
    };
  },
};

/**
 * HTTP request body fixtures for testing the chat endpoint.
 */
export const ChatRequests = {
  /**
   * Valid request with just a prompt.
   */
  valid(prompt: string = 'Create a Node.js template') {
    return { prompt };
  },

  /**
   * Valid request with prompt and existing template.
   */
  withTemplate(prompt: string, existingTemplate: string) {
    return { prompt, existingTemplate };
  },

  /**
   * Empty request body.
   */
  empty() {
    return {};
  },

  /**
   * Request with whitespace-only prompt.
   */
  whitespacePrompt() {
    return { prompt: '   ' };
  },

  /**
   * Request with non-string prompt.
   */
  invalidPromptType() {
    return { prompt: 123 };
  },

  /**
   * Request with prompt exceeding max length.
   */
  oversizedPrompt() {
    return { prompt: 'a'.repeat(TestConstants.MAX_PROMPT_LENGTH + 1) };
  },

  /**
   * Request with template exceeding max length.
   */
  oversizedTemplate() {
    return {
      prompt: 'Modify this template',
      existingTemplate: 'a'.repeat(TestConstants.MAX_TEMPLATE_LENGTH + 1),
    };
  },

  /**
   * Request with non-string template.
   */
  invalidTemplateType() {
    return {
      prompt: 'Modify this template',
      existingTemplate: 123,
    };
  },
};
