/**
 * Request payload for the chat endpoint.
 */
export interface ChatRequest {
  /** The user's prompt describing what template to generate or modify */
  prompt: string;
  /** Optional existing template YAML to modify */
  existingTemplate?: string;
}

/**
 * Response from the chat endpoint containing the generated template.
 */
export interface ChatResponse {
  /** The generated or modified template YAML */
  generatedTemplate: string;
  /** The original template if one was provided (for diff comparison) */
  originalTemplate?: string;
  /** AI-generated suggestions for improvements */
  suggestions?: string[];
  /** Any validation errors or warnings found in the generated template */
  validationErrors?: string[];
}

/**
 * API interface for the AI Template Assistant plugin.
 * Use `aiTemplateAssistantApiRef` to access this API via `useApi`.
 *
 * @example
 * ```tsx
 * const api = useApi(aiTemplateAssistantApiRef);
 * const response = await api.chat({ prompt: 'Create a Node.js template' });
 * ```
 */
export interface AiTemplateAssistantApi {
  /**
   * Generates or modifies a Backstage scaffolder template using AI.
   *
   * @param request - The chat request containing the prompt and optional existing template
   * @returns Promise resolving to the generated template and metadata
   */
  chat(request: ChatRequest): Promise<ChatResponse>;

  /**
   * Checks the health status of the backend service.
   *
   * @returns Promise resolving to the health status
   */
  health(): Promise<{ status: string }>;
}
