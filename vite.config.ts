/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// The site's public address, without a trailing slash, for the link-preview tags in index.html,
// which need absolute URLs. CI passes the Pages URL in SITE_URL.
const siteUrl = (process.env.SITE_URL || 'https://joshmaker.github.io/drinkmenu').replace(/\/$/, '');

// GitHub Pages serves a project site from /<repo>/; CI passes that path in BASE_PATH.
// Locally (and on a custom domain) the site lives at /.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [
    svelte(),
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    },
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
