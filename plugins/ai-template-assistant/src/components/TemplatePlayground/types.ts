import { JsonObject } from '@backstage/types';

/**
 * Represents a parsed parameter step from a scaffolder template.
 */
export interface ParsedParameter {
  title: string;
  description?: string;
  required?: string[];
  properties: Record<string, ParameterProperty>;
}

/**
 * Represents a single property within a parameter step.
 */
export interface ParameterProperty {
  title?: string;
  type: string;
  description?: string;
  default?: unknown;
  enum?: unknown[];
  'ui:field'?: string;
  'ui:options'?: Record<string, unknown>;
  'ui:widget'?: string;
}

/**
 * Represents a step in a scaffolder template.
 */
export interface ParsedStep {
  id: string;
  name: string;
  action: string;
  input?: Record<string, unknown>;
  if?: string;
}

/**
 * Represents the output section of a scaffolder template.
 */
export interface ParsedOutput {
  links?: Array<{
    title?: string;
    url?: string;
    icon?: string;
    entityRef?: string;
  }>;
  text?: Array<{
    title?: string;
    content?: string;
  }>;
}

/**
 * Represents a fully parsed scaffolder template with validation results.
 */
export interface ParsedTemplate {
  apiVersion: string;
  kind: string;
  metadata: {
    name: string;
    title?: string;
    description?: string;
    tags?: string[];
  };
  spec: {
    type?: string;
    owner?: string;
    parameters: ParsedParameter[];
    steps: ParsedStep[];
    output?: ParsedOutput;
  };
  raw: string;
  valid: boolean;
  errors: string[];
}

/**
 * Result of a dry-run execution.
 */
export interface DryRunResult {
  success: boolean;
  error?: string;
  files?: Array<{ path: string; content: string }>;
  logs?: string[];
  steps?: Array<{ name: string; status: string }>;
}

/**
 * Props for the DryRunPanel component.
 */
export interface DryRunPanelProps {
  template: ParsedTemplate | null;
  formValues?: JsonObject;
}

/**
 * Props for the TemplatePlayground component.
 */
export interface TemplatePlaygroundProps {
  templateYaml?: string;
  onRefresh?: () => void;
}

/**
 * Props for the ParametersPreview component.
 */
export interface ParametersPreviewProps {
  parameters: ParsedParameter[];
}

/**
 * Props for the StepsPreview component.
 */
export interface StepsPreviewProps {
  steps: ParsedStep[];
}

/**
 * Props for the OutputPreview component.
 */
export interface OutputPreviewProps {
  output?: ParsedOutput;
}
