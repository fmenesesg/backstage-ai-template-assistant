import { useState, useCallback, useRef } from 'react';
import { useApi } from '@backstage/core-plugin-api';
import { aiTemplateAssistantApiRef } from '../api';
import { ChatResponse } from '../api/types';

/**
 * Represents a single message in the chat conversation.
 */
export interface Message {
  /** Unique identifier for the message */
  id: string;
  /** Role of the message sender */
  role: 'user' | 'assistant' | 'error';
  /** Text content of the message */
  content: string;
  /** Response data from the API (only for assistant messages) */
  response?: ChatResponse;
  /** Timestamp when the message was created */
  timestamp: Date;
}

/**
 * Options for the useChat hook.
 */
export interface UseChatOptions {
  /** Callback invoked when a successful response is received from the API */
  onResponseReceived?: (response: ChatResponse) => void;
}

/**
 * Return type of the useChat hook.
 */
export interface UseChatResult {
  /** Array of all messages in the conversation */
  messages: Message[];
  /** Whether a request is currently in progress */
  isLoading: boolean;
  /** The most recent error, if any */
  error: Error | undefined;
  /** Send a new message to generate a template */
  sendMessage: (prompt: string, existingTemplate?: string) => Promise<void>;
  /** Clear all messages from the conversation */
  clearMessages: () => void;
  /** Clear the current error state */
  clearError: () => void;
}

/**
 * Generates a unique message ID using a combination of counter and timestamp.
 */
function createMessageIdGenerator(): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return `msg-${counter}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };
}

/**
 * Custom hook for managing chat state and interactions with the AI Template Assistant API.
 *
 * @example
 * ```tsx
 * function ChatComponent() {
 *   const { messages, isLoading, sendMessage } = useChat({
 *     onResponseReceived: (response) => console.log('Template generated:', response),
 *   });
 *
 *   return (
 *     <div>
 *       {messages.map(msg => <ChatMessage key={msg.id} message={msg} />)}
 *       <button onClick={() => sendMessage('Create a Node.js template')}>
 *         Generate
 *       </button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useChat(options: UseChatOptions = {}): UseChatResult {
  const { onResponseReceived } = options;
  const api = useApi(aiTemplateAssistantApiRef);

  const generateIdRef = useRef(createMessageIdGenerator());
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | undefined>();

  const sendMessage = useCallback(
    async (prompt: string, existingTemplate?: string) => {
      const trimmedPrompt = prompt.trim();
      if (!trimmedPrompt || isLoading) return;

      const generateId = generateIdRef.current;

      const userMessage: Message = {
        id: generateId(),
        role: 'user',
        content: trimmedPrompt,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, userMessage]);
      setIsLoading(true);
      setError(undefined);

      try {
        const response = await api.chat({
          prompt: trimmedPrompt,
          existingTemplate: existingTemplate || undefined,
        });

        const assistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: 'Template generated successfully!',
          response,
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, assistantMessage]);
        onResponseReceived?.(response);
      } catch (err) {
        const errorInstance = err instanceof Error ? err : new Error('Unknown error');

        const errorMessage: Message = {
          id: generateId(),
          role: 'error',
          content: errorInstance.message,
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, errorMessage]);
        setError(errorInstance);
      } finally {
        setIsLoading(false);
      }
    },
    [api, isLoading, onResponseReceived],
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(undefined);
  }, []);

  const clearError = useCallback(() => {
    setError(undefined);
  }, []);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    clearError,
  };
}
