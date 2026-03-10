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

/**
 * Jest setup file for the AI Template Assistant frontend plugin.
 *
 * This file is automatically loaded before tests run and sets up:
 * - Extended Jest matchers from @testing-library/jest-dom
 * - Browser API mocks (clipboard, URL)
 */

import '@testing-library/jest-dom';

/**
 * Mock clipboard API for copy functionality tests.
 */
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: jest.fn().mockResolvedValue(undefined),
    readText: jest.fn().mockResolvedValue(''),
  },
  writable: true,
  configurable: true,
});

/**
 * Mock URL APIs for download functionality tests.
 */
const originalURL = global.URL;
global.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = jest.fn();

afterEach(() => {
  jest.clearAllMocks();
});

afterAll(() => {
  global.URL = originalURL;
});
