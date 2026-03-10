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

import { screen, fireEvent } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import { TemplatePreview } from './TemplatePreview';
import { VALID_TEMPLATE_YAML } from '../../testUtils';

/**
 * Tests for the TemplatePreview component.
 *
 * These tests verify:
 * - Empty state rendering
 * - Template code display
 * - Validation status display
 * - Copy and download actions
 */
describe('TemplatePreview', () => {
  describe('empty state', () => {
    it('displays empty state with guidance when no template', async () => {
      await renderInTestApp(<TemplatePreview />);

      expect(screen.getByText(/No template generated yet/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Use the chat to create or modify a template/i),
      ).toBeInTheDocument();
    });
  });

  describe('title', () => {
    it.each([
      { title: undefined, expected: 'Template Preview' },
      { title: 'Generated YAML', expected: 'Generated YAML' },
    ])('displays $expected title', async ({ title, expected }) => {
      await renderInTestApp(<TemplatePreview title={title} />);

      expect(screen.getByText(expected)).toBeInTheDocument();
    });
  });

  describe('template display', () => {
    it('displays template content', async () => {
      await renderInTestApp(<TemplatePreview template={VALID_TEMPLATE_YAML} />);

      expect(
        screen.getByText(/scaffolder.backstage.io\/v1beta3/i),
      ).toBeInTheDocument();
    });

    it('hides empty state when template provided', async () => {
      await renderInTestApp(<TemplatePreview template={VALID_TEMPLATE_YAML} />);

      expect(
        screen.queryByText(/No template generated yet/i),
      ).not.toBeInTheDocument();
    });
  });

  describe('validation status', () => {
    it('shows Valid chip when template is valid', async () => {
      await renderInTestApp(
        <TemplatePreview template={VALID_TEMPLATE_YAML} isValid />,
      );

      expect(screen.getByText('Valid')).toBeInTheDocument();
    });

    it('shows error count when template is invalid', async () => {
      await renderInTestApp(
        <TemplatePreview
          template={VALID_TEMPLATE_YAML}
          isValid={false}
          validationErrors={['Error 1', 'Error 2']}
        />,
      );

      expect(screen.getByText('2 issues')).toBeInTheDocument();
    });

    it('does not show validation chip when isValid is undefined', async () => {
      await renderInTestApp(<TemplatePreview template={VALID_TEMPLATE_YAML} />);

      expect(screen.queryByText('Valid')).not.toBeInTheDocument();
      expect(screen.queryByText(/issues/)).not.toBeInTheDocument();
    });
  });

  describe('action buttons', () => {
    it.each([
      { title: 'Copy to clipboard' },
      { title: 'Download as YAML' },
    ])('shows $title button when template exists', async ({ title }) => {
      await renderInTestApp(<TemplatePreview template={VALID_TEMPLATE_YAML} />);

      expect(screen.getByTitle(title)).toBeInTheDocument();
    });

    it.each([
      { title: 'Copy to clipboard' },
      { title: 'Download as YAML' },
    ])('hides $title button when no template', async ({ title }) => {
      await renderInTestApp(<TemplatePreview />);

      expect(screen.queryByTitle(title)).not.toBeInTheDocument();
    });

    it('copies template to clipboard when copy button clicked', async () => {
      await renderInTestApp(<TemplatePreview template={VALID_TEMPLATE_YAML} />);

      fireEvent.click(screen.getByTitle('Copy to clipboard'));

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        VALID_TEMPLATE_YAML,
      );
    });

    it('creates download URL when download button clicked', async () => {
      await renderInTestApp(<TemplatePreview template={VALID_TEMPLATE_YAML} />);

      fireEvent.click(screen.getByTitle('Download as YAML'));

      expect(URL.createObjectURL).toHaveBeenCalled();
      expect(URL.revokeObjectURL).toHaveBeenCalled();
    });
  });
});
