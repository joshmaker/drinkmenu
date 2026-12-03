/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// GitHub Pages serves a project site from /<repo>/; CI passes that path in BASE_PATH.
// Locally (and on a custom domain) the site lives at /.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [svelte()],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
