// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Le site Vizion : cours, exercices et suivi de la licence, en un seul endroit.
export default defineConfig({
  integrations: [mdx(), react()],
  markdown: {
    remarkPlugins: [remarkMath],
    // MathML seul : les navigateurs l'affichent sans feuille de style à charger.
    rehypePlugins: [[rehypeKatex, { output: 'mathml' }]],
  },
  build: {
    // Les feuilles de style des pages restent dans des fichiers : la politique de sécurité du site n'a pas à autoriser de style en ligne.
    inlineStylesheets: 'never',
  },
});
