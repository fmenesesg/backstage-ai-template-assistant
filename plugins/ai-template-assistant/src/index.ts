export { aiTemplateAssistantPlugin, AiTemplateAssistantPage } from './plugin';
export { aiTemplateAssistantApiRef } from './api';
export type { AiTemplateAssistantApi, ChatRequest, ChatResponse } from './api';
export { useChat } from './hooks';
export type { Message, UseChatOptions, UseChatResult } from './hooks';

export {
  TemplatePlayground,
  ParametersPreview,
  StepsPreview,
  OutputPreview,
  DryRunPanel,
  parseTemplateYaml,
  isCustomField,
  getFieldExtensionName,
  getTotalFieldCount,
  useDryRun,
  ACTION_DESCRIPTIONS,
  SCAFFOLDER_API_VERSION,
  SCAFFOLDER_KIND,
} from './components/TemplatePlayground';

export type {
  TemplatePlaygroundProps,
  ParsedTemplate,
  ParsedParameter,
  ParsedStep,
  ParsedOutput,
  ParameterProperty,
  DryRunResult,
  DryRunPanelProps,
  ParametersPreviewProps,
  StepsPreviewProps,
  OutputPreviewProps,
} from './components/TemplatePlayground';
