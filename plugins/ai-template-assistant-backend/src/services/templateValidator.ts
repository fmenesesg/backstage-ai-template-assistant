import { parse } from 'yaml';
import { ValidationResult } from './types';

/**
 * Expected API version for scaffolder templates.
 */
const SCAFFOLDER_API_VERSION = 'scaffolder.backstage.io/v1beta3';

/**
 * Expected kind for scaffolder templates.
 */
const SCAFFOLDER_KIND = 'Template';

/**
 * Validates a Backstage scaffolder template YAML string.
 *
 * Checks for:
 * - Valid YAML syntax
 * - Correct apiVersion and kind
 * - Required metadata fields (name)
 * - Required spec fields (parameters, steps)
 * - Recommended fields (title, description, owner, type, output)
 *
 * @param yamlContent - The template YAML string to validate
 * @returns ValidationResult with errors and warnings
 *
 * @example
 * ```ts
 * const result = validateTemplate(templateYaml);
 * if (!result.valid) {
 *   console.error('Template errors:', result.errors);
 * }
 * if (result.warnings.length > 0) {
 *   console.warn('Template warnings:', result.warnings);
 * }
 * ```
 */
export function validateTemplate(yamlContent: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let parsed: unknown;
  try {
    parsed = parse(yamlContent);
  } catch (e) {
    return {
      valid: false,
      errors: [`Invalid YAML syntax: ${e instanceof Error ? e.message : 'Unknown error'}`],
      warnings: [],
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      valid: false,
      errors: ['Template must be a valid YAML object'],
      warnings: [],
    };
  }

  const template = parsed as Record<string, unknown>;

  if (template.apiVersion !== SCAFFOLDER_API_VERSION) {
    errors.push(
      `apiVersion must be '${SCAFFOLDER_API_VERSION}', got '${template.apiVersion}'`,
    );
  }

  if (template.kind !== SCAFFOLDER_KIND) {
    errors.push(`kind must be '${SCAFFOLDER_KIND}', got '${template.kind}'`);
  }

  validateMetadata(template, errors, warnings);
  validateSpec(template, errors, warnings);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validates the metadata section of a template.
 */
function validateMetadata(
  template: Record<string, unknown>,
  errors: string[],
  warnings: string[],
): void {
  if (!template.metadata || typeof template.metadata !== 'object') {
    errors.push('metadata is required');
    return;
  }

  const metadata = template.metadata as Record<string, unknown>;

  if (!metadata.name) {
    errors.push('metadata.name is required');
  } else if (typeof metadata.name === 'string' && !/^[a-z0-9-]+$/.test(metadata.name)) {
    warnings.push('metadata.name should be lowercase with hyphens only');
  }

  if (!metadata.title) {
    warnings.push('metadata.title is recommended');
  }

  if (!metadata.description) {
    warnings.push('metadata.description is recommended');
  }
}

/**
 * Validates the spec section of a template.
 */
function validateSpec(
  template: Record<string, unknown>,
  errors: string[],
  warnings: string[],
): void {
  if (!template.spec || typeof template.spec !== 'object') {
    errors.push('spec is required');
    return;
  }

  const spec = template.spec as Record<string, unknown>;

  if (!spec.owner) {
    warnings.push('spec.owner is recommended (e.g., user:guest or group:platform-team)');
  }

  if (!spec.type) {
    warnings.push('spec.type is recommended (e.g., service, website, library)');
  }

  validateParameters(spec, errors, warnings);
  validateSteps(spec, errors, warnings);

  if (!spec.output) {
    warnings.push('spec.output with links is recommended for better user experience');
  }
}

/**
 * Validates the parameters section of a template spec.
 */
function validateParameters(
  spec: Record<string, unknown>,
  errors: string[],
  warnings: string[],
): void {
  if (!spec.parameters) {
    errors.push('spec.parameters is required');
    return;
  }

  if (!Array.isArray(spec.parameters)) {
    if (typeof spec.parameters === 'object') {
      warnings.push('spec.parameters should be an array of parameter groups for multi-step forms');
    } else {
      errors.push('spec.parameters must be an array or object');
    }
  }
}

/**
 * Validates the steps section of a template spec.
 */
function validateSteps(
  spec: Record<string, unknown>,
  errors: string[],
  warnings: string[],
): void {
  if (!spec.steps) {
    errors.push('spec.steps is required');
    return;
  }

  if (!Array.isArray(spec.steps)) {
    errors.push('spec.steps must be an array');
    return;
  }

  const steps = spec.steps as Array<Record<string, unknown>>;
  steps.forEach((step, index) => {
    if (!step.id) {
      errors.push(`spec.steps[${index}].id is required`);
    }
    if (!step.name) {
      warnings.push(`spec.steps[${index}].name is recommended`);
    }
    if (!step.action) {
      errors.push(`spec.steps[${index}].action is required`);
    }
  });
}

/**
 * Extracts clean YAML from an LLM response.
 *
 * Handles various response formats:
 * - YAML in markdown code blocks (```yaml ... ```)
 * - Raw YAML starting with apiVersion
 * - YAML with document separators (---)
 *
 * @param response - The raw LLM response string
 * @returns Clean YAML string ready for parsing
 *
 * @example
 * ```ts
 * const rawResponse = '```yaml\napiVersion: scaffolder.backstage.io/v1beta3\n...```';
 * const yaml = extractYamlFromResponse(rawResponse);
 * ```
 */
export function extractYamlFromResponse(response: string): string {
  let yaml = response.trim();

  const codeBlockMatch = yaml.match(/```(?:yaml|yml)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    yaml = codeBlockMatch[1].trim();
  }

  const yamlStartPatterns = [
    /^apiVersion:/m,
    /^---\s*\napiVersion:/m,
  ];

  for (const pattern of yamlStartPatterns) {
    const match = yaml.match(pattern);
    if (match && match.index !== undefined) {
      yaml = yaml.substring(match.index);
      break;
    }
  }

  yaml = yaml.replace(/^---\s*\n/, '');

  const yamlEndMatch = yaml.match(/\n---\s*$/);
  if (yamlEndMatch && yamlEndMatch.index !== undefined) {
    yaml = yaml.substring(0, yamlEndMatch.index);
  }

  return yaml.trim();
}
