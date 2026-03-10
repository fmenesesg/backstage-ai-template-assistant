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

import { PromptBuilder } from './PromptBuilder';
import { MINIMAL_TEMPLATE } from '../setupTests';

/**
 * Tests for the Prompt Builder service.
 *
 * These tests verify:
 * - System prompt includes all required constraints
 * - Common scaffolder actions are documented
 * - UI field extensions are mentioned
 * - User prompts are properly formatted
 * - Existing templates are included for modifications
 * - Suggestion prompts are properly structured
 */
describe('PromptBuilder', () => {
  let builder: PromptBuilder;

  beforeEach(() => {
    builder = new PromptBuilder();
  });

  describe('buildPrompt', () => {
    describe('system constraints', () => {
      it('includes required apiVersion', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('scaffolder.backstage.io/v1beta3');
      });

      it('includes required kind', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('Template');
      });

      it('includes required metadata.name', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('metadata.name');
      });

      it('includes required spec.parameters', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('spec.parameters');
      });

      it('includes required spec.steps', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('spec.steps');
      });
    });

    describe('scaffolder actions', () => {
      it('includes fetch:template action', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('fetch:template');
      });

      it('includes publish:github action', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('publish:github');
      });

      it('includes catalog:register action', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('catalog:register');
      });
    });

    describe('UI field extensions', () => {
      it('includes RepoUrlPicker', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('RepoUrlPicker');
      });

      it('includes OwnerPicker', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('OwnerPicker');
      });

      it('includes EntityPicker', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('EntityPicker');
      });
    });

    describe('new template prompt', () => {
      it('includes user request section', () => {
        const userPrompt = 'Create a Python microservice template';

        const prompt = builder.buildPrompt(userPrompt);

        expect(prompt).toContain('User request:');
        expect(prompt).toContain(userPrompt);
      });

      it('includes creation instructions', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('Create a complete Backstage scaffolder template');
      });
    });

    describe('template modification prompt', () => {
      it('includes existing template', () => {
        const userPrompt = 'Add Docker support';

        const prompt = builder.buildPrompt(userPrompt, MINIMAL_TEMPLATE);

        expect(prompt).toContain('Existing template to modify:');
        expect(prompt).toContain(MINIMAL_TEMPLATE);
      });

      it('includes modification request', () => {
        const userPrompt = 'Add Docker support';

        const prompt = builder.buildPrompt(userPrompt, MINIMAL_TEMPLATE);

        expect(prompt).toContain('User request for modification:');
        expect(prompt).toContain(userPrompt);
      });

      it('includes preservation instructions', () => {
        const prompt = builder.buildPrompt('Modify', MINIMAL_TEMPLATE);

        expect(prompt).toContain('Preserve existing functionality');
      });
    });

    describe('response format', () => {
      it('requests YAML-only response', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('Return only the YAML template');
      });

      it('emphasizes valid YAML requirement', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('ONLY valid YAML');
      });
    });

    describe('template syntax', () => {
      it('mentions Nunjucks templating', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('Nunjucks');
      });

      it('includes parameter reference syntax', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('${{ parameters.');
      });

      it('includes step output reference syntax', () => {
        const prompt = builder.buildPrompt('Create a template');

        expect(prompt).toContain('${{ steps.');
      });
    });
  });

  describe('buildSuggestionsPrompt', () => {
    it('includes analysis instruction', () => {
      const prompt = builder.buildSuggestionsPrompt(MINIMAL_TEMPLATE);

      expect(prompt).toContain('Analyze this Backstage scaffolder template');
    });

    it('includes the template for analysis', () => {
      const prompt = builder.buildSuggestionsPrompt(MINIMAL_TEMPLATE);

      expect(prompt).toContain(MINIMAL_TEMPLATE);
    });

    it('requests concise suggestions', () => {
      const prompt = builder.buildSuggestionsPrompt(MINIMAL_TEMPLATE);

      expect(prompt).toContain('2-3 brief suggestions');
    });

    it('specifies format requirements', () => {
      const prompt = builder.buildSuggestionsPrompt(MINIMAL_TEMPLATE);

      expect(prompt).toContain('one line per suggestion');
      expect(prompt).toContain('no numbering or bullets');
    });
  });
});
