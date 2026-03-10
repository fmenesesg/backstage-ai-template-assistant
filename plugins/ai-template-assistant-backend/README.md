# AI Template Assistant Backend

A Backstage backend plugin that provides the AI-powered API for generating and modifying scaffolder templates.

## Features

- **LLM Integration**: Connects to OpenAI with extensible provider support via factory pattern
- **Prompt Engineering**: Structured prompts optimized for template generation
- **Template Validation**: Validates generated YAML against Backstage scaffolder schema
- **Suggestions**: Provides improvement suggestions for generated templates
- **Singleton Services**: LLM service is initialized once at startup for better performance

## Installation

This plugin is already installed in your Backstage backend. If you need to install it manually:

1. Add the dependency to `packages/backend/package.json`:

```json
{
  "dependencies": {
    "@internal/plugin-ai-template-assistant-backend": "link:../../plugins/ai-template-assistant-backend"
  }
}
```

2. Register the plugin in `packages/backend/src/index.ts`:

```typescript
backend.add(import('@internal/plugin-ai-template-assistant-backend'));
```

## Configuration

Add the following to your `app-config.yaml`:

```yaml
aiTemplateAssistant:
  llm:
    provider: openai          # 'openai' or 'ollama'
    model: gpt-4o-mini        # Model to use
    apiKey: ${OPENAI_API_KEY} # Your OpenAI API key (not required for Ollama)
```

### Environment Variables

- `OPENAI_API_KEY`: Your OpenAI API key (required for OpenAI provider)

## Using Ollama for Local Development (Demo)

[Ollama](https://ollama.ai) allows you to run LLMs locally, which is perfect for demos and development without requiring an OpenAI API key.

### Step 1: Install Ollama

**macOS:**
```bash
brew install ollama
```

**Linux:**
```bash
curl -fsSL https://ollama.ai/install.sh | sh
```

**Windows:**

Download from [ollama.ai/download](https://ollama.ai/download)

### Step 2: Start Ollama Server

```bash
ollama serve
```

This starts the Ollama server on `http://localhost:11434`.

### Step 3: Pull a Model

For best results with template generation, use a capable model:

```bash
# Recommended: Llama 3.1 8B (good balance of speed and quality)
ollama pull llama3.1:8b

# Alternative: Mistral (faster, smaller)
ollama pull mistral

# Alternative: CodeLlama (optimized for code)
ollama pull codellama:13b

# For better quality (requires more RAM):
ollama pull llama3.1:70b
```

### Step 4: Configure Backstage

Update your `app-config.local.yaml`:

```yaml
aiTemplateAssistant:
  llm:
    provider: ollama
    model: llama3.1:8b        # Must match the model you pulled
    # baseUrl: http://localhost:11434/v1  # Optional, this is the default
```

### Step 5: Run the Demo

```bash
# Start Ollama (if not already running)
ollama serve &

# Start Backstage
yarn start
```

Navigate to `/ai-templates` and try prompts like:
- "Create a template for a Python FastAPI service"
- "Create a template for a React component library"

### Ollama Configuration Options

```yaml
aiTemplateAssistant:
  llm:
    provider: ollama
    model: llama3.1:8b              # Required: model name
    baseUrl: http://localhost:11434/v1  # Optional: Ollama API URL
```

### Recommended Models for Template Generation

| Model | Size | RAM Required | Quality | Speed |
|-------|------|--------------|---------|-------|
| `llama3.1:8b` | 4.7GB | 8GB | Good | Fast |
| `llama3.1:70b` | 40GB | 48GB | Excellent | Slow |
| `mistral` | 4.1GB | 8GB | Good | Fast |
| `codellama:13b` | 7.4GB | 16GB | Good for code | Medium |
| `qwen2.5-coder:7b` | 4.7GB | 8GB | Good for code | Fast |

### Troubleshooting Ollama

**"Connection refused" error:**
```bash
# Check if Ollama is running
curl http://localhost:11434/v1/models

# If not, start it
ollama serve
```

**Model not found:**
```bash
# List installed models
ollama list

# Pull the required model
ollama pull llama3.1:8b
```

**Slow responses:**
- Use a smaller model (`mistral` instead of `llama3.1:70b`)
- Ensure no other heavy processes are using GPU/CPU
- Consider using a model with fewer parameters

## API Reference

### POST /api/ai-template-assistant/chat

Generate or modify a scaffolder template. Requires authentication.

**Request Body:**

```json
{
  "prompt": "Create a template for a Node.js microservice",
  "existingTemplate": "..." // Optional: YAML string of existing template to modify
}
```

**Response:**

```json
{
  "generatedTemplate": "apiVersion: scaffolder.backstage.io/v1beta3\n...",
  "originalTemplate": "...",
  "suggestions": ["Consider adding a GitHub Actions workflow step"],
  "validationErrors": []
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input (missing prompt, exceeds length limits)
- `500 Internal Server Error`: LLM service error

### GET /api/ai-template-assistant/health

Health check endpoint (unauthenticated).

## Architecture

### Service Factory Pattern

The backend uses a factory pattern for LLM service initialization:

```
┌─────────────────────────────────────────────────────┐
│                    Plugin Init                       │
├─────────────────────────────────────────────────────┤
│  LLMServiceFactory                                  │
│  ├── Validates config at startup                    │
│  ├── Creates singleton LLM service                  │
│  └── Caches service instance                        │
├─────────────────────────────────────────────────────┤
│  Router                                             │
│  ├── Uses factory.getService()                      │
│  ├── PromptBuilder for prompt engineering           │
│  └── templateValidator for YAML validation          │
└─────────────────────────────────────────────────────┘
```

### Services

| Service | Responsibility |
|---------|----------------|
| `LLMServiceFactory` | Creates and caches LLM service instances |
| `OpenAIProvider` | OpenAI API integration |
| `PromptBuilder` | Structured prompt generation |
| `templateValidator` | YAML parsing and validation |

### Types

All types are centralized in `services/types.ts`:

- `LLMService` - LLM provider interface
- `LLMConfig` - LLM configuration
- `ChatRequest` / `ChatResponse` - API types
- `ValidationResult` - Validation output

## Extending Providers

To add a new LLM provider:

1. Implement the `LLMService` interface:

```typescript
import { LLMService, LLMConfig } from './services/types';

export class MyProvider implements LLMService {
  constructor(config: LLMConfig) {
    // Initialize your provider
  }

  async generate(prompt: string): Promise<string> {
    // Call your LLM API
    return response;
  }
}
```

2. Add it to `LLMServiceFactory.getService()`:

```typescript
case 'myprovider':
  this.cachedService = new MyProvider(this.llmConfig);
  break;
```

## Development

```bash
cd plugins/ai-template-assistant-backend
yarn start   # Start in development mode
yarn test    # Run tests
yarn build   # Build the plugin
yarn lint    # Run linter
```

## Testing

The plugin includes comprehensive test coverage following Backstage testing best practices.

### Running Tests

```bash
# Run all tests
yarn test

# Run tests with coverage
yarn test --coverage

# Run tests in watch mode
yarn test --watch

# Run specific test file
yarn test router.test.ts
```

### Test Structure

```
src/
├── setupTests.ts            # Shared test fixtures, mocks, and utilities
├── plugin.test.ts           # Integration tests with startTestBackend
├── router.test.ts           # Router unit tests with supertest
└── services/
    ├── LLMServiceFactory.test.ts    # Factory pattern tests
    ├── OpenAIProvider.test.ts       # LLM provider tests
    ├── PromptBuilder.test.ts        # Prompt generation tests
    └── templateValidator.test.ts    # YAML validation tests
```

### Test Categories

| Test File | Type | Description |
|-----------|------|-------------|
| `plugin.test.ts` | Integration | Tests full plugin lifecycle with `startTestBackend` |
| `router.test.ts` | Unit | Tests HTTP endpoints with mocked services |
| `LLMServiceFactory.test.ts` | Unit | Tests service factory and configuration |
| `OpenAIProvider.test.ts` | Unit | Tests LLM provider with mocked OpenAI client |
| `PromptBuilder.test.ts` | Unit | Tests prompt generation logic |
| `templateValidator.test.ts` | Unit | Tests YAML parsing and validation |

### Shared Test Utilities (`setupTests.ts`)

The tests use centralized fixtures and utilities to reduce duplication:

```typescript
import {
  createMockLogger,
  TestConfigs,
  ChatRequests,
  VALID_TEMPLATE,
  templateBuilder,
  OpenAIResponses,
} from './setupTests';

// Pre-configured test configurations
const config = TestConfigs.openai();           // OpenAI with defaults
const ollamaConfig = TestConfigs.ollama();     // Ollama with defaults
const emptyConfig = TestConfigs.empty();       // No configuration

// Mock logger with Jest spies
const mockLogger = createMockLogger();

// Template builder for custom test scenarios
const template = templateBuilder()
  .withName('my-template')
  .withTitle('My Template')
  .withSteps([{ id: 'fetch', action: 'fetch:template' }])
  .build();

// HTTP request fixtures
const request = ChatRequests.valid('Create a template');
const modifyRequest = ChatRequests.withTemplate('Modify', VALID_TEMPLATE);

// OpenAI response fixtures
mockCreate.mockResolvedValue(OpenAIResponses.success('Generated content'));
```

### Using `mockErrorHandler`

Use Backstage's `mockErrorHandler` instead of custom error handlers:

```typescript
import { mockErrorHandler } from '@backstage/backend-test-utils';
import express from 'express';

const app = express();
app.use(router);
app.use(mockErrorHandler());  // Properly propagates errors in tests
```

### Integration Tests with `startTestBackend`

```typescript
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { TestConfigs } from './setupTests';

async function createTestBackend(configType: 'openai' | 'ollama' = 'openai') {
  return startTestBackend({
    features: [
      aiTemplateAssistantPlugin,
      mockServices.rootConfig.factory({
        data: TestConfigs.asData(configType),
      }),
    ],
  });
}

it('registers endpoints', async () => {
  const { server } = await createTestBackend();
  const response = await request(server).get('/api/ai-template-assistant/health');
  expect(response.status).toBe(200);
});
```

### Mocking Patterns

**Mocking the LLM Service Factory:**

```typescript
import { VALID_TEMPLATE } from './setupTests';

jest.mock('./services/LLMServiceFactory', () => ({
  LLMServiceFactory: jest.fn().mockImplementation(() => ({
    getService: jest.fn().mockReturnValue({
      generate: jest.fn().mockResolvedValue(VALID_TEMPLATE),
    }),
  })),
}));
```

**Mocking External APIs with Response Fixtures:**

```typescript
import { OpenAIResponses, VALID_TEMPLATE } from './setupTests';

jest.mock('openai', () => jest.fn().mockImplementation(() => ({
  chat: { completions: { create: jest.fn() } },
})));

// In tests:
mockCreate.mockResolvedValue(OpenAIResponses.success(VALID_TEMPLATE));
mockCreate.mockResolvedValue(OpenAIResponses.empty());  // Test error handling
```

### Code Coverage

Current coverage (97 tests):

| Metric | Target | Current |
|--------|--------|---------|
| Statements | 90% | 97% |
| Branches | 80% | 92% |
| Functions | 90% | 100% |
| Lines | 90% | 97% |
