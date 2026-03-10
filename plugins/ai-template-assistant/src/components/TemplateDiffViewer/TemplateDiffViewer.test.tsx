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

import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import { TemplateDiffViewer } from './TemplateDiffViewer';

/**
 * Tests for the TemplateDiffViewer component.
 *
 * These tests verify:
 * - Empty state rendering
 * - Diff calculation and display
 * - Added/removed line styling
 * - Statistics display
 */
describe('TemplateDiffViewer', () => {
  describe('empty states', () => {
    it.each([
      { props: {}, expectedMessage: /Provide an existing template/i },
      { props: { generatedTemplate: 'apiVersion: v1' }, expectedMessage: /No original template provided/i },
      { props: { originalTemplate: 'apiVersion: v1' }, expectedMessage: /Generate a new template/i },
    ])('shows appropriate message for incomplete props', async ({ props, expectedMessage }) => {
      await renderInTestApp(<TemplateDiffViewer {...props} />);

      expect(screen.getByText('No Diff Available')).toBeInTheDocument();
      expect(screen.getByText(expectedMessage)).toBeInTheDocument();
    });
  });

  describe('diff display', () => {
    it('displays diff when both templates provided', async () => {
      const original = `apiVersion: v1
kind: Template
metadata:
  name: original`;

      const generated = `apiVersion: v1
kind: Template
metadata:
  name: updated`;

      await renderInTestApp(
        <TemplateDiffViewer
          originalTemplate={original}
          generatedTemplate={generated}
        />,
      );

      expect(screen.queryByText('No Diff Available')).not.toBeInTheDocument();
    });

    it('shows added lines statistics', async () => {
      const original = 'line1';
      const generated = 'line1\nline2\nline3';

      await renderInTestApp(
        <TemplateDiffViewer
          originalTemplate={original}
          generatedTemplate={generated}
        />,
      );

      expect(screen.getByText(/added/)).toBeInTheDocument();
    });

    it('shows removed lines statistics', async () => {
      const original = 'line1\nline2\nline3';
      const generated = 'line1';

      await renderInTestApp(
        <TemplateDiffViewer
          originalTemplate={original}
          generatedTemplate={generated}
        />,
      );

      expect(screen.getByText(/removed/)).toBeInTheDocument();
    });

    it('shows both added and removed when both exist', async () => {
      const original = 'old line';
      const generated = 'new line';

      await renderInTestApp(
        <TemplateDiffViewer
          originalTemplate={original}
          generatedTemplate={generated}
        />,
      );

      expect(screen.getByText(/added/)).toBeInTheDocument();
      expect(screen.getByText(/removed/)).toBeInTheDocument();
    });

    it('displays unchanged lines', async () => {
      const original = 'unchanged\nold';
      const generated = 'unchanged\nnew';

      await renderInTestApp(
        <TemplateDiffViewer
          originalTemplate={original}
          generatedTemplate={generated}
        />,
      );

      expect(screen.getByText('unchanged')).toBeInTheDocument();
    });
  });

  describe('title', () => {
    it('displays Diff View title', async () => {
      await renderInTestApp(<TemplateDiffViewer />);

      expect(screen.getByText('Diff View')).toBeInTheDocument();
    });
  });

  describe('identical templates', () => {
    it('shows 0 added and 0 removed for identical templates', async () => {
      const template = 'line1\nline2';

      await renderInTestApp(
        <TemplateDiffViewer
          originalTemplate={template}
          generatedTemplate={template}
        />,
      );

      expect(screen.getByText('+0 added')).toBeInTheDocument();
      expect(screen.getByText('-0 removed')).toBeInTheDocument();
    });
  });

  describe('multiline changes', () => {
    it('handles complete template replacement', async () => {
      const original = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: old-template`;

      const generated = `apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: new-template
  title: New Template`;

      await renderInTestApp(
        <TemplateDiffViewer
          originalTemplate={original}
          generatedTemplate={generated}
        />,
      );

      // Should show statistics
      expect(screen.getByText(/added/)).toBeInTheDocument();
      expect(screen.getByText(/removed/)).toBeInTheDocument();
    });
  });
});
