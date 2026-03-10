# AI Template Assistant

A Backstage frontend plugin that provides a chat interface for creating and modifying scaffolder templates using natural language.

## Features

- **Chat Interface**: Describe the template you want in natural language
- **Template Preview**: View the generated YAML with syntax highlighting
- **Diff Viewer**: Compare changes when modifying existing templates
- **Template Validation**: Automatic validation of generated templates
- **Copy & Download**: Easy export of generated templates

## Installation

This plugin is already installed in your Backstage app. If you need to install it manually:

1. Add the dependency to `packages/app/package.json`:

```json
{
  "dependencies": {
    "@internal/plugin-ai-template-assistant": "link:../../plugins/ai-template-assistant"
  }
}
```

2. Add the route to `packages/app/src/App.tsx`:

```tsx
import { AiTemplateAssistantPage } from '@internal/plugin-ai-template-assistant';

// In your routes
<Route path="/ai-templates" element={<AiTemplateAssistantPage />} />
```

3. Add the sidebar item to `packages/app/src/components/Root/Root.tsx`:

```tsx
import ChatIcon from '@material-ui/icons/Chat';

// In your sidebar
<SidebarItem icon={ChatIcon} to="ai-templates" text="AI Templates" />
```

## Usage

1. Navigate to `/ai-templates` in your Backstage app
2. Optionally paste an existing template in the "Existing Template" field to modify it
3. Describe what you want in the chat input:
   - "Create a template for a Node.js microservice with Docker support"
   - "Add a step to create a GitHub repository"
   - "Add Kubernetes deployment manifests to the template"
4. Click Send or press Enter
5. Review the generated template in the Preview tab
6. If modifying an existing template, check the Diff View tab
7. Copy or download the template when satisfied

## Architecture

### Component Structure

```
TemplateAssistantPage
├── TemplateAssistantChat
│   ├── ChatInput          # Message input with send button
│   └── ChatMessage        # Individual message display
├── TemplateSelector       # Template search and selection
├── TemplatePreview        # YAML preview with syntax highlighting
├── TemplateDiffViewer     # Side-by-side diff view
└── TemplatePlayground     # Interactive template testing
    ├── ParametersPreview  # Form field preview
    ├── StepsPreview       # Steps visualization
    ├── OutputPreview      # Output configuration display
    └── DryRunPanel        # Execute dry-run and view results
```

### Hooks

The plugin uses custom hooks for state management:

```typescript
import { useChat } from '@internal/plugin-ai-template-assistant';

const { messages, isLoading, sendMessage, clearMessages } = useChat({
  onResponseReceived: (response) => {
    console.log('Template generated:', response.generatedTemplate);
  },
});
```

### API

The plugin exports:

| Export | Type | Description |
|--------|------|-------------|
| `AiTemplateAssistantPage` | Component | Main page component |
| `aiTemplateAssistantApiRef` | ApiRef | API reference for DI |
| `useChat` | Hook | Chat state management |
| `useDryRun` | Hook | Template dry-run execution |
| `AiTemplateAssistantApi` | Type | API interface |
| `ChatRequest` / `ChatResponse` | Type | API types |
| `Message` | Type | Chat message type |

#### Template Playground Exports

| Export | Type | Description |
|--------|------|-------------|
| `TemplatePlayground` | Component | Interactive template testing UI |
| `ParametersPreview` | Component | Parameters form preview |
| `StepsPreview` | Component | Steps visualization |
| `OutputPreview` | Component | Output configuration preview |
| `DryRunPanel` | Component | Dry-run execution panel |
| `parseTemplateYaml` | Function | Parse and validate template YAML |
| `isCustomField` | Function | Check if field uses custom extension |
| `getFieldExtensionName` | Function | Get custom field extension name |
| `getTotalFieldCount` | Function | Count total fields in parameters |
| `ACTION_DESCRIPTIONS` | Constant | Descriptions for common actions |
| `SCAFFOLDER_API_VERSION` | Constant | Current scaffolder API version |
| `SCAFFOLDER_KIND` | Constant | Template kind constant |

### Using the API Directly

```tsx
import { useApi } from '@backstage/core-plugin-api';
import { aiTemplateAssistantApiRef } from '@internal/plugin-ai-template-assistant';

function MyComponent() {
  const api = useApi(aiTemplateAssistantApiRef);

  const generateTemplate = async () => {
    const response = await api.chat({
      prompt: 'Create a Node.js template',
      existingTemplate: '...' // optional
    });
    console.log(response.generatedTemplate);
  };
}
```

## Components

### TemplateAssistantPage

The main page component that orchestrates all sub-components. Uses Backstage's `Page`, `Header`, `Content`, and `SupportButton` components.

### TemplateAssistantChat

The chat interface component. Props:

| Prop | Type | Description |
|------|------|-------------|
| `existingTemplate` | `string` | Optional initial template |
| `onExistingTemplateChange` | `(template: string) => void` | Template change callback |
| `onResponseReceived` | `(response: ChatResponse) => void` | Response callback |

### TemplatePreview

Displays the generated YAML template with:
- Syntax highlighting via `CodeSnippet`
- Copy to clipboard
- Download as YAML file
- Validation status indicator

### TemplateDiffViewer

Shows differences between original and generated templates:
- Line-by-line diff using the `diff` library
- Added/removed line highlighting
- Statistics for changes

## Development

```bash
cd plugins/ai-template-assistant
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
yarn test ChatMessage.test.tsx
```

### Test Structure

```
src/
├── setupTests.ts                      # Jest setup (jest-dom, browser mocks)
├── testUtils.ts                       # Shared fixtures and mock factories
├── plugin.test.ts                     # Plugin definition tests
├── api/
│   └── AiTemplateAssistantClient.test.ts  # API client tests
├── hooks/
│   └── useChat.test.tsx               # Hook tests with TestApiProvider
└── components/
    ├── TemplateAssistantChat/
    │   └── ChatMessage.test.tsx       # Chat message component tests
    ├── TemplatePreview/
    │   └── TemplatePreview.test.tsx   # Preview component tests
    ├── TemplateDiffViewer/
    │   └── TemplateDiffViewer.test.tsx  # Diff viewer tests
    └── TemplatePlayground/
        └── TemplateParser.test.ts     # YAML parser tests
```

### Test Categories

| Test File | Type | Description |
|-----------|------|-------------|
| `plugin.test.ts` | Unit | Tests plugin definition and exports |
| `AiTemplateAssistantClient.test.ts` | Unit | Tests API client with mocked fetch |
| `useChat.test.tsx` | Unit | Tests hook state management with TestApiProvider |
| `ChatMessage.test.tsx` | Component | Tests message rendering and response details |
| `TemplatePreview.test.tsx` | Component | Tests preview, copy, and download actions |
| `TemplateDiffViewer.test.tsx` | Component | Tests diff display and statistics |
| `TemplateParser.test.ts` | Unit | Tests YAML parsing and validation |

### Test Setup Files

**`setupTests.ts`** - Jest setup file loaded before all tests:
- Imports `@testing-library/jest-dom` for DOM matchers
- Mocks browser APIs (clipboard, URL)
- Clears mocks after each test

**`testUtils.ts`** - Shared test utilities and fixtures:

```typescript
import {
  // Template YAML fixtures
  VALID_TEMPLATE_YAML,
  MINIMAL_TEMPLATE_YAML,
  TEMPLATE_WITH_CUSTOM_FIELDS,
  INVALID_TEMPLATE_YAML,

  // Mock factories
  createMockApi,
  createMockChatResponse,
  createMockMessage,
  createMockFetchApi,
  createMockScaffolderApi,
  createMockTemplateEntity,
  createMockTemplateEntities,

  // Shared mocks
  mockDiscoveryApi,

  // Constants
  TestConstants,

  // Utilities
  flushPromises,
} from '../testUtils';
```

### Testing Components with `renderInTestApp`

Use Backstage's `renderInTestApp` for component tests:

```tsx
import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import { TemplatePreview } from './TemplatePreview';
import { VALID_TEMPLATE_YAML } from '../../testUtils';

it('displays template content', async () => {
  await renderInTestApp(<TemplatePreview template={VALID_TEMPLATE_YAML} />);

  expect(screen.getByText(/scaffolder.backstage.io/)).toBeInTheDocument();
});
```

### Testing Hooks with `TestApiProvider`

Use `TestApiProvider` to provide mock APIs to hooks:

```tsx
import { renderHook, act, waitFor } from '@testing-library/react';
import { TestApiProvider } from '@backstage/test-utils';
import { aiTemplateAssistantApiRef } from '../api';
import { useChat } from './useChat';
import { createMockApi } from '../testUtils';

const createWrapper = (api = createMockApi()) => {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <TestApiProvider apis={[[aiTemplateAssistantApiRef, api]]}>
        {children}
      </TestApiProvider>
    );
  };
};

it('sends message and updates state', async () => {
  const mockApi = createMockApi();
  const { result } = renderHook(() => useChat(), {
    wrapper: createWrapper(mockApi),
  });

  await act(async () => {
    await result.current.sendMessage('Create a template');
  });

  expect(mockApi.chat).toHaveBeenCalled();
  expect(result.current.messages).toHaveLength(2); // user + assistant
});
```

### Testing API Client

```typescript
import { AiTemplateAssistantClient } from './AiTemplateAssistantClient';
import { mockDiscoveryApi, createMockFetchApi, TestConstants } from '../testUtils';

it('sends POST request to chat endpoint', async () => {
  const fetchApi = createMockFetchApi(createMockChatResponse());
  const client = new AiTemplateAssistantClient({
    discoveryApi: mockDiscoveryApi,
    fetchApi,
  });

  await client.chat({ prompt: 'Create a template' });

  expect(fetchApi.fetch).toHaveBeenCalledWith(
    `${TestConstants.API_BASE_URL}/chat`,
    expect.objectContaining({ method: 'POST' }),
  );
});
```

### Data-Driven Tests with `it.each`

Use `it.each` for testing multiple scenarios:

```tsx
it.each([
  { role: 'user' as const, content: 'User message' },
  { role: 'assistant' as const, content: 'Assistant response' },
  { role: 'error' as const, content: 'Error message' },
])('renders $role message', async ({ role, content }) => {
  const message = createMockMessage({ role, content });
  await renderInTestApp(<ChatMessage message={message} />);
  expect(screen.getByText(content)).toBeInTheDocument();
});
```

### Code Coverage

Current coverage (99 tests):

| Metric | Target | Current |
|--------|--------|---------|
| Statements | 80% | 85%+ |
| Branches | 75% | 80%+ |
| Functions | 80% | 90%+ |
| Lines | 80% | 85%+ |
