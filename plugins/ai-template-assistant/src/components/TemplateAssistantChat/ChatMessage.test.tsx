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

import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import { ChatMessage } from './ChatMessage';
import { createMockChatResponse, createMockMessage } from '../../testUtils';

/**
 * Tests for the ChatMessage component.
 *
 * These tests verify:
 * - Different message role styling
 * - Message content display
 * - Response details (suggestions, validation warnings)
 */
describe('ChatMessage', () => {
  describe('message roles', () => {
    it.each([
      { role: 'user' as const, content: 'Create a Python template' },
      { role: 'assistant' as const, content: 'Template generated successfully!' },
      { role: 'error' as const, content: 'Failed to generate template' },
    ])('renders $role message content', async ({ role, content }) => {
      const message = createMockMessage({ role, content });

      await renderInTestApp(<ChatMessage message={message} />);

      expect(screen.getByText(content)).toBeInTheDocument();
    });
  });

  describe('response details', () => {
    it('displays suggestions when present', async () => {
      const message = createMockMessage({
        role: 'assistant',
        content: 'Template generated!',
        response: createMockChatResponse({
          suggestions: ['Add error handling', 'Add tests'],
        }),
      });

      await renderInTestApp(<ChatMessage message={message} />);

      expect(screen.getByText(/Suggestions/i)).toBeInTheDocument();
      expect(screen.getByText('Add error handling')).toBeInTheDocument();
      expect(screen.getByText('Add tests')).toBeInTheDocument();
    });

    it('displays validation warnings when present', async () => {
      const message = createMockMessage({
        role: 'assistant',
        content: 'Template generated!',
        response: createMockChatResponse({
          validationErrors: ['Missing spec.owner', 'Invalid step ID'],
          suggestions: [],
        }),
      });

      await renderInTestApp(<ChatMessage message={message} />);

      expect(screen.getByText(/Validation Warnings/i)).toBeInTheDocument();
      expect(screen.getByText('Missing spec.owner')).toBeInTheDocument();
      expect(screen.getByText('Invalid step ID')).toBeInTheDocument();
    });

    it('displays both suggestions and validation warnings', async () => {
      const message = createMockMessage({
        role: 'assistant',
        content: 'Template generated!',
        response: createMockChatResponse({
          suggestions: ['Add documentation'],
          validationErrors: ['Missing owner'],
        }),
      });

      await renderInTestApp(<ChatMessage message={message} />);

      expect(screen.getByText(/Suggestions/i)).toBeInTheDocument();
      expect(screen.getByText(/Validation Warnings/i)).toBeInTheDocument();
    });

    it('does not display response details for user messages', async () => {
      const message = createMockMessage({
        role: 'user',
        content: 'Create a template',
      });

      await renderInTestApp(<ChatMessage message={message} />);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('does not display empty suggestions', async () => {
      const message = createMockMessage({
        role: 'assistant',
        content: 'Template generated!',
        response: createMockChatResponse({
          suggestions: [],
          validationErrors: [],
        }),
      });

      await renderInTestApp(<ChatMessage message={message} />);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('error messages', () => {
    it('renders error message without response details', async () => {
      const message = createMockMessage({
        role: 'error',
        content: 'API connection failed',
      });

      await renderInTestApp(<ChatMessage message={message} />);

      expect(screen.getByText('API connection failed')).toBeInTheDocument();
      expect(screen.queryByText('Suggestions')).not.toBeInTheDocument();
    });
  });
});
