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

import { validateTemplate, extractYamlFromResponse } from './templateValidator';
import {
  VALID_TEMPLATE,
  TEMPLATE_WITH_WARNINGS,
  templateBuilder,
} from '../setupTests';

/**
 * Tests for the template validator service.
 *
 * These tests verify:
 * - Valid template acceptance
 * - Required field validation
 * - Warning generation for missing recommended fields
 * - YAML extraction from LLM responses
 */
describe('validateTemplate', () => {
  describe('valid templates', () => {
    it('accepts a complete valid template', () => {
      const result = validateTemplate(VALID_TEMPLATE);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('accepts minimal valid template with warnings', () => {
      const result = validateTemplate(TEMPLATE_WITH_WARNINGS);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });

  describe('YAML syntax errors', () => {
    it('reports invalid YAML syntax', () => {
      const invalidYaml = `${templateBuilder().build().slice(0, 50)}[invalid:`;

      const result = validateTemplate(invalidYaml);

      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('Invalid YAML syntax');
    });

    it('reports error for non-object YAML', () => {
      const result = validateTemplate('just a string');

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Template must be a valid YAML object');
    });
  });

  describe('apiVersion validation', () => {
    it('reports error for wrong apiVersion', () => {
      const template = templateBuilder().withApiVersion('v1').build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('apiVersion'))).toBe(true);
    });
  });

  describe('kind validation', () => {
    it('reports error for wrong kind', () => {
      const template = templateBuilder().withKind('Service').build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('kind'))).toBe(true);
    });
  });

  describe('metadata validation', () => {
    it('reports error for missing metadata', () => {
      const template = templateBuilder().withoutMetadata().build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('metadata is required');
    });

    it('reports error for missing metadata.name', () => {
      const template = `
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  title: Test
spec:
  parameters: []
  steps:
    - id: test
      action: debug:log
`;
      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('metadata.name is required');
    });

    it('warns for invalid metadata.name format', () => {
      const template = templateBuilder()
        .withName('My Template With Spaces')
        .build();

      const result = validateTemplate(template);

      expect(result.warnings.some(w => w.includes('metadata.name'))).toBe(true);
    });
  });

  describe('spec validation', () => {
    it('reports error for missing spec', () => {
      const template = templateBuilder().withoutSpec().build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('spec is required');
    });

    it('reports error for missing spec.parameters', () => {
      const template = templateBuilder().withoutParameters().build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('spec.parameters is required');
    });

    it('reports error for missing spec.steps', () => {
      const template = templateBuilder().withoutSteps().build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('spec.steps is required');
    });
  });

  describe('steps validation', () => {
    it('reports error for step without id', () => {
      const template = templateBuilder()
        .withSteps([{ name: 'Test', action: 'debug:log' }])
        .build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('steps[0].id'))).toBe(true);
    });

    it('reports error for step without action', () => {
      const template = templateBuilder()
        .withSteps([{ id: 'test', name: 'Test' }])
        .build();

      const result = validateTemplate(template);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('steps[0].action'))).toBe(true);
    });
  });

  describe('warnings for recommended fields', () => {
    it('warns for missing metadata.title', () => {
      const result = validateTemplate(TEMPLATE_WITH_WARNINGS);

      expect(result.warnings.some(w => w.includes('metadata.title'))).toBe(
        true,
      );
    });

    it('warns for missing metadata.description', () => {
      const result = validateTemplate(TEMPLATE_WITH_WARNINGS);

      expect(result.warnings.some(w => w.includes('metadata.description'))).toBe(
        true,
      );
    });

    it('warns for missing spec.owner', () => {
      const result = validateTemplate(TEMPLATE_WITH_WARNINGS);

      expect(result.warnings.some(w => w.includes('spec.owner'))).toBe(true);
    });

    it('warns for missing spec.type', () => {
      const result = validateTemplate(TEMPLATE_WITH_WARNINGS);

      expect(result.warnings.some(w => w.includes('spec.type'))).toBe(true);
    });

    it('warns for missing spec.output', () => {
      const result = validateTemplate(TEMPLATE_WITH_WARNINGS);

      expect(result.warnings.some(w => w.includes('spec.output'))).toBe(true);
    });

    it('warns when parameters is object instead of array', () => {
      const template = templateBuilder()
        .withParameters({ title: 'Single', properties: { name: { type: 'string' } } })
        .build();

      const result = validateTemplate(template);

      expect(
        result.warnings.some(w => w.includes('array of parameter groups')),
      ).toBe(true);
    });
  });
});

/**
 * Tests for YAML extraction from LLM responses.
 *
 * LLMs often wrap YAML in markdown code blocks or add explanatory text.
 * These tests verify proper extraction of the YAML content.
 */
describe('extractYamlFromResponse', () => {
  describe('code block extraction', () => {
    it('extracts YAML from markdown yaml code block', () => {
      const response = `Here is the template:

\`\`\`yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test
\`\`\`

This template does X.`;

      const result = extractYamlFromResponse(response);

      expect(result).toContain('apiVersion: scaffolder.backstage.io/v1beta3');
      expect(result).toContain('kind: Template');
      expect(result).not.toContain('```');
      expect(result).not.toContain('Here is the template');
    });

    it('extracts YAML from yml code block', () => {
      const response = `\`\`\`yml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
\`\`\``;

      const result = extractYamlFromResponse(response);

      expect(result).toContain('apiVersion:');
      expect(result).not.toContain('```');
    });
  });

  describe('raw YAML handling', () => {
    it('returns raw YAML without code blocks unchanged', () => {
      const response = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test`;

      const result = extractYamlFromResponse(response);

      expect(result).toBe(response);
    });
  });

  describe('document separator handling', () => {
    it('removes document separator at start', () => {
      const response = `---
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template`;

      const result = extractYamlFromResponse(response);

      expect(result).not.toMatch(/^---/);
      expect(result).toContain('apiVersion:');
    });

    it('removes document separator at end', () => {
      const response = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
---`;

      const result = extractYamlFromResponse(response);

      expect(result).not.toMatch(/---$/);
      expect(result).toContain('apiVersion:');
    });
  });

  describe('text extraction', () => {
    it('extracts YAML when preceded by text', () => {
      const response = `Sure, here's your template:
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template`;

      const result = extractYamlFromResponse(response);

      expect(result).toMatch(/^apiVersion:/);
    });

    it('trims whitespace from result', () => {
      const response = `   
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
   `;

      const result = extractYamlFromResponse(response);

      expect(result).not.toMatch(/^\s/);
      expect(result).not.toMatch(/\s$/);
    });
  });
});
