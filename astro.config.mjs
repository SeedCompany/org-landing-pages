import node from '@astrojs/node';
import react from '@astrojs/react';
import babel from '@rolldown/plugin-babel';
import sanity from '@sanity/astro';
import icon from 'astro-icon';
import { defineConfig, sessionDrivers } from 'astro/config';
import { env } from 'node:process';
import { graphqlBabelPlugin as graphql } from './src/integrations/graphql/babel-plugin.js';
import { posthogAstro as posthog } from './src/integrations/posthog/posthog.astro-plugin.js';

export default defineConfig({
  // Astro 7 defaults to 'jsx' whitespace rules; keep the HTML-aware compression
  // we had so rendered output doesn't shift.
  compressHTML: true,
  integrations: [
    react(),
    sanity({
      projectId: env.PUBLIC_SANITY_PROJECT_ID,
      dataset: env.PUBLIC_SANITY_DATASET,
      studioBasePath: '/studio',
      // Opt-in per environment (production only). The CDN is faster & cheaper under load,
      // but content edits can take ~30-60s to appear. Local dev & staging want instant edits.
      useCdn: env.PUBLIC_SANITY_USE_CDN === 'true',
    }),
    posthog(env.PUBLIC_POSTHOG_KEY, {
      api_host: env.PUBLIC_POSTHOG_API_HOST,
      ui_host: env.PUBLIC_POSTHOG_UI_HOST,
      defaults: '2025-05-24',
    }),
    icon({
      include: {
        lucide: ['check', 'heart', 'chevron-down', 'calendar', 'book', 'users'],
      },
    }),
  ],
  vite: {
    build: {
      // Vite 8 minifies CSS with Lightning CSS, which emits range media queries
      // (`width>=768px`) for Astro's `esnext` client target. Safari/iOS < 16.4 ignores
      // those, so keep the CSS browser floor we had before Astro 7.
      cssTarget: ['chrome87', 'edge88', 'firefox78', 'safari14'],
    },
    plugins: [
      // @astrojs/react 7 dropped its `babel` option.
      babel({ plugins: [graphql] }),
    ],
    optimizeDeps: {
      // Found late by the dev server. A late find triggers a re-optimize and stale chunk names.
      include: ['@sanity/client', 'zod/v4/core'],
    },
  },
  output: 'server',
  adapter: node({
    mode: 'standalone',
  }),
  session: {
    ...(env.REDIS_URL && {
      driver: sessionDrivers.redis({
        url: env.REDIS_URL,
        base: env.REDIS_NS,
      }),
    }),
  },
});
