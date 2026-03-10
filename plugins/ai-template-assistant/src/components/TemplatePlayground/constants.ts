/**
 * Maps scaffolder action names to human-readable descriptions.
 */
export const ACTION_DESCRIPTIONS: Record<string, string> = {
  'fetch:template': 'Fetch and render template files',
  'fetch:plain': 'Fetch files without templating',
  'fetch:plain:file': 'Fetch a single file without templating',
  'publish:github': 'Create and push to a GitHub repository',
  'publish:github:pull-request': 'Create a GitHub pull request',
  'publish:gitlab': 'Create and push to a GitLab repository',
  'publish:gitlab:merge-request': 'Create a GitLab merge request',
  'publish:bitbucket': 'Create and push to a Bitbucket repository',
  'publish:bitbucketCloud': 'Create and push to Bitbucket Cloud',
  'publish:bitbucketServer': 'Create and push to Bitbucket Server',
  'publish:azure': 'Create and push to Azure DevOps',
  'catalog:register': 'Register entity in Backstage catalog',
  'catalog:write': 'Write catalog-info.yaml file',
  'catalog:fetch': 'Fetch entity from Backstage catalog',
  'debug:log': 'Log a message for debugging',
  'debug:wait': 'Wait for a specified duration',
  'fs:delete': 'Delete files from workspace',
  'fs:rename': 'Rename files in workspace',
  'fs:append': 'Append content to a file',
  'github:actions:dispatch': 'Trigger a GitHub Actions workflow',
  'github:webhook': 'Create a GitHub webhook',
  'github:issues:label': 'Add labels to a GitHub issue',
  'gitlab:projectVariable': 'Set a GitLab project variable',
  'http:backstage:request': 'Make an HTTP request via Backstage proxy',
  'notification:send': 'Send a notification',
};

/**
 * Expected API version for scaffolder templates.
 */
export const SCAFFOLDER_API_VERSION = 'scaffolder.backstage.io/v1beta3';

/**
 * Expected kind for scaffolder templates.
 */
export const SCAFFOLDER_KIND = 'Template';
