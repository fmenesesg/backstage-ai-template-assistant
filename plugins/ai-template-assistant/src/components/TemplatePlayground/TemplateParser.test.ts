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

import {
  parseTemplateYaml,
  getFieldExtensionName,
  isCustomField,
  getTotalFieldCount,
} from './TemplateParser';
import {
  VALID_TEMPLATE_YAML,
  MINIMAL_TEMPLATE_YAML,
  TEMPLATE_WITH_CUSTOM_FIELDS,
  INVALID_TEMPLATE_YAML,
} from '../../testUtils';

/**
 * Tests for the Template Parser utility.
 *
 * These tests verify:
 * - YAML parsing and validation
 * - Template structure extraction
 * - Custom field detection
 * - Error handling for invalid templates
 */
describe('parseTemplateYaml', () => {
  describe('valid templates', () => {
    it('parses a valid template', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('extracts apiVersion and kind', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.apiVersion).toBe('scaffolder.backstage.io/v1beta3');
      expect(result.kind).toBe('Template');
    });

    it('extracts metadata', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.metadata.name).toBe('test-template');
      expect(result.metadata.title).toBe('Test Template');
      expect(result.metadata.description).toBe('A test template for unit testing');
    });

    it('extracts spec properties', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.spec.type).toBe('service');
      expect(result.spec.owner).toBe('user:guest');
    });

    it('extracts parameters', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.spec.parameters).toHaveLength(1);
      expect(result.spec.parameters[0].title).toBe('Configuration');
      expect(result.spec.parameters[0].required).toContain('name');
      expect(result.spec.parameters[0].properties).toHaveProperty('name');
      expect(result.spec.parameters[0].properties).toHaveProperty('owner');
    });

    it('extracts parameter properties with ui:field', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      const ownerProperty = result.spec.parameters[0].properties.owner;
      expect(ownerProperty['ui:field']).toBe('OwnerPicker');
    });

    it('extracts steps', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.spec.steps).toHaveLength(2);
      expect(result.spec.steps[0]).toEqual(
        expect.objectContaining({
          id: 'fetch',
          name: 'Fetch template',
          action: 'fetch:template',
        }),
      );
      expect(result.spec.steps[1]).toEqual(
        expect.objectContaining({
          id: 'publish',
          name: 'Publish',
          action: 'publish:github',
        }),
      );
    });

    it('extracts step input', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.spec.steps[0].input).toBeDefined();
      expect(result.spec.steps[0].input?.url).toBe('./skeleton');
    });

    it('extracts output links and text', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.spec.output).toBeDefined();
      expect(result.spec.output?.links).toHaveLength(1);
      expect(result.spec.output?.text).toHaveLength(1);
    });

    it('preserves raw YAML', () => {
      const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

      expect(result.raw).toBe(VALID_TEMPLATE_YAML);
    });
  });

  describe('minimal templates', () => {
    it('parses a minimal template', () => {
      const result = parseTemplateYaml(MINIMAL_TEMPLATE_YAML);

      expect(result.valid).toBe(true);
      expect(result.metadata.name).toBe('minimal-template');
      expect(result.spec.parameters).toHaveLength(0);
      expect(result.spec.steps).toHaveLength(1);
    });

    it('handles missing optional fields', () => {
      const result = parseTemplateYaml(MINIMAL_TEMPLATE_YAML);

      expect(result.metadata.title).toBeUndefined();
      expect(result.metadata.description).toBeUndefined();
      expect(result.spec.type).toBeUndefined();
      expect(result.spec.owner).toBeUndefined();
      expect(result.spec.output).toBeUndefined();
    });
  });

  describe('invalid templates', () => {
    it('reports error for invalid apiVersion', () => {
      const result = parseTemplateYaml(INVALID_TEMPLATE_YAML);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('apiVersion'))).toBe(true);
    });

    it('reports error for invalid YAML syntax', () => {
      const invalidYaml = 'apiVersion: [invalid:';

      const result = parseTemplateYaml(invalidYaml);

      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('YAML parsing error');
    });

    it('reports error for non-object YAML', () => {
      const result = parseTemplateYaml('just a string');

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Template must be a valid YAML object');
    });

    it('handles empty YAML', () => {
      const result = parseTemplateYaml('');

      expect(result.valid).toBe(false);
    });

    it('reports error for wrong kind', () => {
      const wrongKind = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Component
metadata:
  name: test`;

      const result = parseTemplateYaml(wrongKind);

      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('kind'))).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('handles parameters as single object instead of array', () => {
      const template = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test
spec:
  parameters:
    title: Single Step
    properties:
      name:
        type: string
  steps:
    - id: test
      action: debug:log`;

      const result = parseTemplateYaml(template);

      expect(result.valid).toBe(true);
      expect(result.spec.parameters).toHaveLength(1);
      expect(result.spec.parameters[0].title).toBe('Single Step');
    });

    it('generates step IDs when missing', () => {
      const template = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test
spec:
  parameters: []
  steps:
    - name: Test Step
      action: debug:log`;

      const result = parseTemplateYaml(template);

      expect(result.spec.steps[0].id).toBe('step-0');
    });

    it('handles steps without names', () => {
      const template = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test
spec:
  parameters: []
  steps:
    - id: test
      action: debug:log`;

      const result = parseTemplateYaml(template);

      expect(result.spec.steps[0].name).toBe('Unnamed Step');
    });

    it('handles conditional steps with if', () => {
      const template = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: test
spec:
  parameters: []
  steps:
    - id: test
      action: debug:log
      if: \${{ parameters.includeTests }}`;

      const result = parseTemplateYaml(template);

      expect(result.spec.steps[0].if).toBe('${{ parameters.includeTests }}');
    });
  });
});

describe('getFieldExtensionName', () => {
  it('returns the ui:field value when present', () => {
    const property = { type: 'string', 'ui:field': 'RepoUrlPicker' };

    expect(getFieldExtensionName(property)).toBe('RepoUrlPicker');
  });

  it('returns undefined when ui:field is not present', () => {
    const property = { type: 'string', title: 'Name' };

    expect(getFieldExtensionName(property)).toBeUndefined();
  });
});

describe('isCustomField', () => {
  it('returns true for properties with ui:field', () => {
    const property = { type: 'string', 'ui:field': 'OwnerPicker' };

    expect(isCustomField(property)).toBe(true);
  });

  it('returns false for standard properties', () => {
    const property = { type: 'string', title: 'Name' };

    expect(isCustomField(property)).toBe(false);
  });
});

describe('getTotalFieldCount', () => {
  it('counts fields across all parameters', () => {
    const result = parseTemplateYaml(VALID_TEMPLATE_YAML);

    const count = getTotalFieldCount(result.spec.parameters);

    expect(count).toBe(2); // name and owner
  });

  it('returns 0 for empty parameters', () => {
    const result = parseTemplateYaml(MINIMAL_TEMPLATE_YAML);

    const count = getTotalFieldCount(result.spec.parameters);

    expect(count).toBe(0);
  });

  it('counts fields with custom field extensions', () => {
    const result = parseTemplateYaml(TEMPLATE_WITH_CUSTOM_FIELDS);

    const count = getTotalFieldCount(result.spec.parameters);

    expect(count).toBe(3); // repoUrl, owner, entity
  });
});
