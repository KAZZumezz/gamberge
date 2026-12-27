import { defineConfig } from 'astro/config';
import { processeur } from './src/markdown.ts';

// ─── Adresse du site ────────────────────────────────────────────────
// Aujourd'hui : https://kazzumezz.github.io/gamberge/
//
// Pour passer au nom de domaine gamberge.moe, remplacer les deux lignes par :
//   const SITE = 'https://gamberge.moe';
//   const BASE = '/';
// (La marche à suivre complète est dans le README, partie 4.)
const SITE = 'https://kazzumezz.github.io';
const BASE = '/gamberge';
// ────────────────────────────────────────────────────────────────────

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'always',
  markdown: {
    processor: processeur,
    // Pas de code en couleurs : le site n'en a que deux.
    syntaxHighlight: false,
  },
});
