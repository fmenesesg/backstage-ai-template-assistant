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
 * @file Test fixtures and utilities for the AI Template Assistant frontend plugin.
 *
 * This module provides shared test data, mock APIs, and helper functions used
 * across the test suite. It follows Backstage testing patterns.
 *
 * @example
 * ```ts
 * import { createMockApi, VALID_TEMPLATE_YAML } from '../testUtils';
 * ```
 */

import { Entity } from '@backstage/catalog-model';
import { AiTemplateAssistantApi, ChatResponse } from './api/types';
import { Message } from './hooks';

// ============================================================================
// Template YAML Fixtures
// ============================================================================

/**
 * Valid scaffolder template YAML for testing.
 */
export const VALID_TEMPLATE_YAML = `apiVersion: scaffolder.backstage.io/v1beta3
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
          description: Name of the component
        owner:
          type: string
          title: Owner
          ui:field: OwnerPicker
  steps:
    - id: fetch
      name: Fetch template
      action: fetch:template
      input:
        url: ./skeleton
        values:
          name: \${{ parameters.name }}
    - id: publish
      name: Publish
      action: publish:github
      input:
        repoUrl: \${{ parameters.repoUrl }}
  output:
    links:
      - title: Repository
        url: \${{ steps.publish.output.remoteUrl }}
    text:
      - title: Instructions
        content: Your new component is ready!`;

/**
 * Minimal valid template YAML.
 */
export const MINIMAL_TEMPLATE_YAML = `apiVersion: scaffolder.backstage.io/v1beta3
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
 * Template YAML with custom field extensions.
 */
export const TEMPLATE_WITH_CUSTOM_FIELDS = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: custom-fields-template
  title: Custom Fields Demo
spec:
  parameters:
    - title: Repository
      properties:
        repoUrl:
          type: string
          ui:field: RepoUrlPicker
        owner:
          type: string
          ui:field: OwnerPicker
        entity:
          type: string
          ui:field: EntityPicker
  steps:
    - id: fetch
      action: fetch:template`;

/**
 * Invalid template YAML (wrong apiVersion).
 */
export const INVALID_TEMPLATE_YAML = `apiVersion: v1
kind: Template
metadata:
  name: invalid`;

// ============================================================================
// API Mock Factories
// ============================================================================

/**
 * Creates a mock ChatResponse for testing.
 */
export function createMockChatResponse(
  overrides?: Partial<ChatResponse>,
): ChatResponse {
  return {
    generatedTemplate: VALID_TEMPLATE_YAML,
    originalTemplate: undefined,
    suggestions: ['Consider adding error handling', 'Add more documentation'],
    validationErrors: [],
    ...overrides,
  };
}

/**
 * Creates a mock AI Template Assistant API for testing.
 */
export function createMockApi(
  overrides?: Partial<AiTemplateAssistantApi>,
): AiTemplateAssistantApi {
  return {
    chat: jest.fn().mockResolvedValue(createMockChatResponse()),
    health: jest.fn().mockResolvedValue({ status: 'ok' }),
    ...overrides,
  };
}

/**
 * Mock discovery API for testing.
 */
export const mockDiscoveryApi = {
  getBaseUrl: jest
    .fn()
    .mockResolvedValue('http://localhost:7007/api/ai-template-assistant'),
};

/**
 * Creates a mock fetch API for testing.
 */
export function createMockFetchApi(response: unknown = {}, ok: boolean = true) {
  return {
    fetch: jest.fn().mockResolvedValue({
      ok,
      json: jest.fn().mockResolvedValue(response),
      status: ok ? 200 : 500,
      statusText: ok ? 'OK' : 'Internal Server Error',
    }),
  };
}

/**
 * Mock scaffolder API for dry-run tests.
 */
export function createMockScaffolderApi() {
  return {
    scaffold: jest.fn().mockResolvedValue({ taskId: 'task-123' }),
    getTemplate: jest.fn(),
    streamLogs: jest.fn(),
    getTask: jest.fn(),
    listTasks: jest.fn(),
    dryRun: jest.fn().mockResolvedValue({
      directoryContents: [
        {
          path: 'README.md',
          content: 'IyBIZWxsbyBXb3JsZA==',
          executable: false,
        },
        { path: 'package.json', content: 'e30=', executable: false },
      ],
      log: [
        { body: { message: 'Starting dry run...' } },
        { body: { message: 'Completed successfully!' } },
      ],
      output: {},
    }),
    getIntegrationsList: jest.fn().mockResolvedValue([]),
  };
}

// ============================================================================
// Entity Mock Factories
// ============================================================================

/**
 * Creates a mock template entity for catalog tests.
 */
export function createMockTemplateEntity(overrides?: Partial<Entity>): Entity {
  return {
    apiVersion: 'scaffolder.backstage.io/v1beta3',
    kind: 'Template',
    metadata: {
      name: 'mock-template',
      title: 'Mock Template',
      description: 'A mock template for testing',
      namespace: 'default',
      uid: 'test-uid-123',
      ...overrides?.metadata,
    },
    spec: {
      type: 'service',
      owner: 'user:guest',
      parameters: [],
      steps: [],
      ...overrides?.spec,
    },
    ...overrides,
  } as Entity;
}

/**
 * Creates multiple mock template entities.
 */
export function createMockTemplateEntities(count: number = 3): Entity[] {
  return Array.from({ length: count }, (_, i) =>
    createMockTemplateEntity({
      metadata: {
        name: `template-${i + 1}`,
        title: `Template ${i + 1}`,
        description: `Description for template ${i + 1}`,
        namespace: 'default',
        uid: `uid-${i + 1}`,
      },
    }),
  );
}

// ============================================================================
// Message Mock Factories
// ============================================================================

/**
 * Creates a mock chat message for testing.
 */
export function createMockMessage(overrides?: Partial<Message>): Message {
  return {
    id: 'msg-1',
    role: 'user',
    content: 'Test message',
    timestamp: new Date('2024-01-15T10:00:00Z'),
    ...overrides,
  };
}

// ============================================================================
// Test Constants
// ============================================================================

/**
 * Common test constants.
 */
export const TestConstants = {
  API_BASE_URL: 'http://localhost:7007/api/ai-template-assistant',
  DEFAULT_PROMPT: 'Create a Node.js microservice template',
  EMPTY_PROMPT: '',
  WHITESPACE_PROMPT: '   ',
} as const;

// ============================================================================
// Test Helpers
// ============================================================================

/**
 * Waits for all pending promises to resolve.
 * Useful for testing async operations.
 */
export async function flushPromises(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 0));
}
