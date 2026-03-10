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

import { renderHook, act, waitFor } from '@testing-library/react';
import { TestApiProvider } from '@backstage/test-utils';
import { ReactNode } from 'react';
import { aiTemplateAssistantApiRef } from '../api';
import { useChat } from './useChat';
import {
  createMockApi,
  createMockChatResponse,
  TestConstants,
  VALID_TEMPLATE_YAML,
} from '../testUtils';

/**
 * Tests for the useChat hook.
 *
 * These tests verify:
 * - Message management (add, clear)
 * - Loading state handling
 * - Error handling
 * - API interaction
 * - Callback invocation
 */
describe('useChat', () => {
  const createWrapper = (api = createMockApi()) => {
    return function Wrapper({ children }: { children: ReactNode }) {
      return (
        <TestApiProvider apis={[[aiTemplateAssistantApiRef, api]]}>
          {children}
        </TestApiProvider>
      );
    };
  };

  describe('initial state', () => {
    it('starts with empty messages', () => {
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(),
      });

      expect(result.current.messages).toHaveLength(0);
    });

    it('starts with isLoading false', () => {
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(false);
    });

    it('starts with no error', () => {
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(),
      });

      expect(result.current.error).toBeUndefined();
    });
  });

  describe('sendMessage', () => {
    it('adds user message when sending', async () => {
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      const userMessage = result.current.messages.find(m => m.role === 'user');
      expect(userMessage).toBeDefined();
      expect(userMessage?.content).toBe(TestConstants.DEFAULT_PROMPT);
    });

    it('adds assistant message on success', async () => {
      const mockApi = createMockApi();
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      const assistantMessage = result.current.messages.find(
        m => m.role === 'assistant',
      );
      expect(assistantMessage).toBeDefined();
      expect(assistantMessage?.response).toBeDefined();
    });

    it('sets isLoading during request', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockImplementation(
          () => new Promise(resolve => setTimeout(() => resolve(createMockChatResponse()), 100)),
        ),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      act(() => {
        result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
    });

    it('calls API with prompt', async () => {
      const mockApi = createMockApi();
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(mockApi.chat).toHaveBeenCalledWith({
        prompt: TestConstants.DEFAULT_PROMPT,
        existingTemplate: undefined,
      });
    });

    it('calls API with existing template', async () => {
      const mockApi = createMockApi();
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage('Add Docker support', VALID_TEMPLATE_YAML);
      });

      expect(mockApi.chat).toHaveBeenCalledWith({
        prompt: 'Add Docker support',
        existingTemplate: VALID_TEMPLATE_YAML,
      });
    });

    it('trims whitespace from prompt', async () => {
      const mockApi = createMockApi();
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage('  Create a template  ');
      });

      expect(mockApi.chat).toHaveBeenCalledWith({
        prompt: 'Create a template',
        existingTemplate: undefined,
      });
    });

    it('ignores empty prompts', async () => {
      const mockApi = createMockApi();
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.EMPTY_PROMPT);
      });

      expect(mockApi.chat).not.toHaveBeenCalled();
      expect(result.current.messages).toHaveLength(0);
    });

    it('ignores whitespace-only prompts', async () => {
      const mockApi = createMockApi();
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.WHITESPACE_PROMPT);
      });

      expect(mockApi.chat).not.toHaveBeenCalled();
    });

    it('prevents concurrent requests by checking isLoading', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockImplementation(
          () => new Promise(resolve => setTimeout(() => resolve(createMockChatResponse()), 50)),
        ),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      // Send first message - it will start loading
      act(() => {
        result.current.sendMessage('First');
      });

      // Verify loading is true
      expect(result.current.isLoading).toBe(true);

      // Try to send second message while loading - should be ignored due to isLoading check
      act(() => {
        result.current.sendMessage('Second');
      });

      // Wait for completion
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Only first message should result in a user message being added
      // (the hook ignores messages while isLoading is true)
      const userMessages = result.current.messages.filter(m => m.role === 'user');
      expect(userMessages.length).toBe(1);
      expect(userMessages[0].content).toBe('First');
    });

    it('generates unique message IDs', async () => {
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        await result.current.sendMessage('First message');
      });

      await act(async () => {
        await result.current.sendMessage('Second message');
      });

      const ids = result.current.messages.map(m => m.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('error handling', () => {
    it('adds error message on API failure', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockRejectedValue(new Error('API Error')),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      const errorMessage = result.current.messages.find(m => m.role === 'error');
      expect(errorMessage).toBeDefined();
      expect(errorMessage?.content).toBe('API Error');
    });

    it('sets error state on API failure', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockRejectedValue(new Error('API Error')),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('API Error');
    });

    it('handles non-Error exceptions', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockRejectedValue('String error'),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(result.current.error?.message).toBe('Unknown error');
    });

    it('clears previous error on new request', async () => {
      const mockApi = createMockApi({
        chat: jest
          .fn()
          .mockRejectedValueOnce(new Error('First error'))
          .mockResolvedValueOnce(createMockChatResponse()),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage('First');
      });

      expect(result.current.error).toBeDefined();

      await act(async () => {
        await result.current.sendMessage('Second');
      });

      expect(result.current.error).toBeUndefined();
    });
  });

  describe('clearMessages', () => {
    it('clears all messages', async () => {
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(result.current.messages.length).toBeGreaterThan(0);

      act(() => {
        result.current.clearMessages();
      });

      expect(result.current.messages).toHaveLength(0);
    });

    it('clears error state', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockRejectedValue(new Error('Error')),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(result.current.error).toBeDefined();

      act(() => {
        result.current.clearMessages();
      });

      expect(result.current.error).toBeUndefined();
    });
  });

  describe('clearError', () => {
    it('clears error state', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockRejectedValue(new Error('Error')),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(result.current.error).toBeDefined();

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeUndefined();
    });

    it('preserves messages when clearing error', async () => {
      const mockApi = createMockApi({
        chat: jest.fn().mockRejectedValue(new Error('Error')),
      });

      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      const messageCount = result.current.messages.length;

      act(() => {
        result.current.clearError();
      });

      expect(result.current.messages.length).toBe(messageCount);
    });
  });

  describe('onResponseReceived callback', () => {
    it('calls callback on successful response', async () => {
      const onResponseReceived = jest.fn();
      const mockResponse = createMockChatResponse();
      const mockApi = createMockApi({
        chat: jest.fn().mockResolvedValue(mockResponse),
      });

      const { result } = renderHook(() => useChat({ onResponseReceived }), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(onResponseReceived).toHaveBeenCalledWith(mockResponse);
    });

    it('does not call callback on error', async () => {
      const onResponseReceived = jest.fn();
      const mockApi = createMockApi({
        chat: jest.fn().mockRejectedValue(new Error('Error')),
      });

      const { result } = renderHook(() => useChat({ onResponseReceived }), {
        wrapper: createWrapper(mockApi),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      expect(onResponseReceived).not.toHaveBeenCalled();
    });
  });

  describe('message timestamps', () => {
    it('includes timestamp in messages', async () => {
      const { result } = renderHook(() => useChat(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        await result.current.sendMessage(TestConstants.DEFAULT_PROMPT);
      });

      result.current.messages.forEach(message => {
        expect(message.timestamp).toBeInstanceOf(Date);
      });
    });
  });
});
