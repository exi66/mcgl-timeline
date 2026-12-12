import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { parse } from 'yaml';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

// src/content/**/*.md → a module with the frontmatter fields, the "# " heading as `title` and the rest as `text`.
// Parsed while building, so the site carries no YAML parser; a broken file fails the build.
const slides = (): Plugin => ({
  name: 'slides',
  transform(code, id) {
    if (!id.endsWith('.md')) return;
    const match = /^(?:---\r?\n([\s\S]*?)\r?\n---\r?\n)?\s*# (.+)([\s\S]*)$/.exec(code);
    if (!match) throw new Error(`${id}: expected optional frontmatter followed by a "# Title" line`);
    const [, front = '', title, body] = match;
    const text = body.replace(/\r\n/g, '\n').trim();
    const data = { ...parse(front), title: title.trim(), ...(text && { text }) };
    return { code: `export default ${JSON.stringify(data)};`, map: null };
  },
});

// Relative base: the build works from any sub-path (GitHub Pages /<repo>/ included).
export default defineConfig({
  base: './',
  plugins: [slides(), react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // i18n is initialised for tests too: code outside React translates with i18next.t().
    setupFiles: ['src/lib/i18n.ts'],
  },
});
