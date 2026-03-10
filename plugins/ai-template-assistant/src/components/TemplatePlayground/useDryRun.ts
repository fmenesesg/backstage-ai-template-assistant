import { useState, useCallback } from 'react';
import { useApi } from '@backstage/core-plugin-api';
import { scaffolderApiRef } from '@backstage/plugin-scaffolder-react';
import { JsonObject } from '@backstage/types';
import { parse as yamlParse } from 'yaml';
import { ParsedTemplate, DryRunResult } from './types';

interface UseDryRunOptions {
  template: ParsedTemplate | null;
  formValues?: JsonObject;
}

interface UseDryRunResult {
  isRunning: boolean;
  result: DryRunResult | null;
  hasDryRunSupport: boolean;
  execute: () => Promise<void>;
  reset: () => void;
}

/**
 * Custom hook for managing scaffolder template dry-run execution.
 * Provides state management and execution logic for testing templates
 * without creating actual resources.
 */
export function useDryRun({ template, formValues = {} }: UseDryRunOptions): UseDryRunResult {
  const scaffolderApi = useApi(scaffolderApiRef);

  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<DryRunResult | null>(null);

  const hasDryRunSupport = typeof scaffolderApi.dryRun === 'function';

  const execute = useCallback(async () => {
    if (!template || !template.valid || !hasDryRunSupport) {
      return;
    }

    setIsRunning(true);
    setResult(null);

    try {
      const templateEntity = yamlParse(template.raw);

      const response = await scaffolderApi.dryRun!({
        template: templateEntity,
        values: formValues,
        secrets: {},
        directoryContents: [],
      });

      const files = response.directoryContents?.map(f => ({
        path: f.path,
        content: decodeBase64Content(f.base64Content),
      })) || [];

      const logs = response.log?.map(l => 
        l.body?.message || JSON.stringify(l.body)
      ) || [];

      setResult({
        success: true,
        files,
        logs,
        steps: response.steps?.map(s => ({
          name: s.name,
          status: 'completed',
        })),
      });
    } catch (e) {
      setResult({
        success: false,
        error: e instanceof Error ? e.message : 'Unknown error during dry-run',
      });
    } finally {
      setIsRunning(false);
    }
  }, [template, formValues, scaffolderApi, hasDryRunSupport]);

  const reset = useCallback(() => {
    setResult(null);
  }, []);

  return {
    isRunning,
    result,
    hasDryRunSupport,
    execute,
    reset,
  };
}

/**
 * Safely decodes base64 content with error handling.
 */
function decodeBase64Content(base64Content: string): string {
  try {
    return atob(base64Content);
  } catch {
    return `[Unable to decode content: ${base64Content.slice(0, 50)}...]`;
  }
}
