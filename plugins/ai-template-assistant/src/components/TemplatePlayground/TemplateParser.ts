import { parse as yamlParse } from 'yaml';
import { SCAFFOLDER_API_VERSION, SCAFFOLDER_KIND } from './constants';
import {
  ParsedTemplate,
  ParsedParameter,
  ParsedStep,
  ParsedOutput,
  ParameterProperty,
} from './types';

/**
 * Creates an empty/invalid ParsedTemplate with the given errors.
 */
function createInvalidTemplate(yaml: string, errors: string[]): ParsedTemplate {
  return {
    apiVersion: '',
    kind: '',
    metadata: { name: '' },
    spec: { parameters: [], steps: [] },
    raw: yaml,
    valid: false,
    errors,
  };
}

/**
 * Parses parameters from the template spec.
 * Handles both array format (multi-step) and single object format.
 */
function parseParameters(rawParams: unknown): ParsedParameter[] {
  const parameters: ParsedParameter[] = [];

  if (Array.isArray(rawParams)) {
    for (const param of rawParams) {
      if (isValidObject(param)) {
        parameters.push(createParameter(param));
      }
    }
  } else if (isValidObject(rawParams)) {
    parameters.push(createParameter(rawParams));
  }

  return parameters;
}

/**
 * Creates a ParsedParameter from a raw parameter object.
 */
function createParameter(param: Record<string, unknown>): ParsedParameter {
  return {
    title: (param.title as string) || 'Untitled Step',
    description: param.description as string | undefined,
    required: param.required as string[] | undefined,
    properties: (param.properties as Record<string, ParameterProperty>) || {},
  };
}

/**
 * Parses steps from the template spec.
 */
function parseSteps(rawSteps: unknown): ParsedStep[] {
  const steps: ParsedStep[] = [];

  if (Array.isArray(rawSteps)) {
    for (const step of rawSteps) {
      if (isValidObject(step)) {
        steps.push({
          id: (step.id as string) || `step-${steps.length}`,
          name: (step.name as string) || 'Unnamed Step',
          action: (step.action as string) || 'unknown',
          input: step.input as Record<string, unknown> | undefined,
          if: step.if as string | undefined,
        });
      }
    }
  }

  return steps;
}

/**
 * Type guard to check if a value is a non-null object.
 */
function isValidObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Parses a YAML string into a ParsedTemplate object.
 * Validates the template structure and returns any errors found.
 */
export function parseTemplateYaml(yaml: string): ParsedTemplate {
  const errors: string[] = [];
  let parsed: unknown;

  try {
    parsed = yamlParse(yaml);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return createInvalidTemplate(yaml, [`YAML parsing error: ${message}`]);
  }

  if (!isValidObject(parsed)) {
    return createInvalidTemplate(yaml, ['Template must be a valid YAML object']);
  }

  const apiVersion = (parsed.apiVersion as string) || '';
  const kind = (parsed.kind as string) || '';
  const metadata = (parsed.metadata as Record<string, unknown>) || {};
  const spec = (parsed.spec as Record<string, unknown>) || {};

  if (apiVersion !== SCAFFOLDER_API_VERSION) {
    errors.push(
      `Invalid apiVersion: expected '${SCAFFOLDER_API_VERSION}', got '${apiVersion}'`,
    );
  }

  if (kind !== SCAFFOLDER_KIND) {
    errors.push(`Invalid kind: expected '${SCAFFOLDER_KIND}', got '${kind}'`);
  }

  const parameters = parseParameters(spec.parameters);
  const steps = parseSteps(spec.steps);
  const output = spec.output as ParsedOutput | undefined;

  return {
    apiVersion,
    kind,
    metadata: {
      name: (metadata.name as string) || '',
      title: metadata.title as string | undefined,
      description: metadata.description as string | undefined,
      tags: metadata.tags as string[] | undefined,
    },
    spec: {
      type: spec.type as string | undefined,
      owner: spec.owner as string | undefined,
      parameters,
      steps,
      output,
    },
    raw: yaml,
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Returns the custom field extension name if present.
 */
export function getFieldExtensionName(property: ParameterProperty): string | undefined {
  return property['ui:field'];
}

/**
 * Checks if a property uses a custom field extension.
 */
export function isCustomField(property: ParameterProperty): boolean {
  return Boolean(property['ui:field']);
}

/**
 * Gets the total number of fields across all parameter steps.
 */
export function getTotalFieldCount(parameters: ParsedParameter[]): number {
  return parameters.reduce(
    (acc, param) => acc + Object.keys(param.properties).length,
    0,
  );
}
