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

import { aiTemplateAssistantPlugin, AiTemplateAssistantPage } from './plugin';

/**
 * Tests for the AI Template Assistant plugin definition.
 *
 * These tests verify:
 * - Plugin is properly defined
 * - Plugin has correct ID
 * - Page component is exported
 */
describe('aiTemplateAssistantPlugin', () => {
  it('should be defined', () => {
    expect(aiTemplateAssistantPlugin).toBeDefined();
  });

  it('should have the correct plugin id', () => {
    expect(aiTemplateAssistantPlugin.getId()).toBe('ai-template-assistant');
  });

  it('should provide routes', () => {
    expect(aiTemplateAssistantPlugin.routes).toBeDefined();
    expect(aiTemplateAssistantPlugin.routes.root).toBeDefined();
  });
});

describe('AiTemplateAssistantPage', () => {
  it('should be defined', () => {
    expect(AiTemplateAssistantPage).toBeDefined();
  });
});
