import {
  createPlugin,
  createApiFactory,
  discoveryApiRef,
  fetchApiRef,
  createRoutableExtension,
} from '@backstage/core-plugin-api';

import { rootRouteRef } from './routes';
import { aiTemplateAssistantApiRef, AiTemplateAssistantClient } from './api';

export const aiTemplateAssistantPlugin = createPlugin({
  id: 'ai-template-assistant',
  routes: {
    root: rootRouteRef,
  },
  apis: [
    createApiFactory({
      api: aiTemplateAssistantApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory: ({ discoveryApi, fetchApi }) =>
        new AiTemplateAssistantClient({ discoveryApi, fetchApi }),
    }),
  ],
});

export const AiTemplateAssistantPage = aiTemplateAssistantPlugin.provide(
  createRoutableExtension({
    name: 'AiTemplateAssistantPage',
    component: () =>
      import('./components/TemplateAssistantPage').then(m => m.TemplateAssistantPage),
    mountPoint: rootRouteRef,
  }),
);
