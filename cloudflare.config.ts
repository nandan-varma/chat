import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'chat',
    compatibilityDate: '2026-12-17',
    assets: {
      notFoundHandling: 'single-page-application',
    },
    domains: ['chat.nandanvarma.com'],
  },
});
