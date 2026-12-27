// Petites fonctions utilisées un peu partout.

/** Adresse interne qui marche avec BASE = '/gamberge' comme avec BASE = '/'. */
export function lien(chemin: string): string {
  return import.meta.env.BASE_URL.replace(/\/+$/, '') + '/' + chemin.replace(/^\/+/, '');
}

/** « L'Été à Tokyo.md » devient « l-ete-a-tokyo ». */
export function slug(texte: string): string {
  return texte
    .replace(/\.md$/i, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Largeurs à fabriquer pour une image : celles demandées, sans dépasser l'originale. */
export function largeurs(image: { width: number }, voulues: number[]): number[] {
  return [...voulues.filter((l) => l < image.width), image.width];
}

/** Format et taille d'origine d'une image, pour la feuille de style. */
export function mesures(image: { width: number; height: number }): string {
  return `--ratio: ${image.width / image.height}; --largeur: ${image.width}px`;
}

// Largeur des lettres de Libre Caslon Condensed (400), en em, mesurée dans le fichier de police.
// À refaire si la police des titres change.
const LARGEURS: Record<string, string> = {
  0.17: "'", 0.19: '’', 0.21: '., \u00a0', 0.22: ':', 0.23: 'j;', 0.24: 'ilîï!', 0.28: 't', 0.29: 'fJ',
  0.3: 'IÎÏ', 0.33: '?', 0.34: 'r1', 0.35: 's«»', 0.37: '-', 0.39: '7', 0.41: 'z', 0.42: 'acgàâä',
  0.43: 'vç5', 0.44: '3', 0.45: 'eyéèêëÿ', 0.46: 'k24', 0.47: 'x689', 0.48: 'bqùüS', 0.49: 'dopuôöû',
  0.5: 'hn', 0.51: '0', 0.52: 'FL', 0.53: 'P', 0.54: 'Z', 0.55: 'EÉÈÊË', 0.56: 'BY', 0.58: 'RV',
  0.59: 'AÀÂ', 0.6: 'T', 0.62: 'CKUÇÙÛÜ', 0.63: 'X', 0.64: 'G&', 0.65: 'D', 0.66: 'wN', 0.67: 'æOQÔ',
  0.69: 'H', 0.74: 'm', 0.79: 'œ', 0.81: 'M', 0.82: 'Æ', 0.88: 'W', 0.91: 'Œ',
};
const LARGEUR_M = 0.74; // Pour une lettre absente du tableau.
const largeurLettre = new Map(
  Object.entries(LARGEURS).flatMap(([em, lettres]) => [...lettres].map((l) => [l, Number(em)] as const)),
);

// Les deux endroits où un titre s'affiche. Valeurs liées à « .fiche h1 » et « .carte h2 » dans site.css.
// espacement : le letter-spacing, en em.
// motMax : largeur, en em, du plus grand mot qui tient à la taille minimale dans la colonne
//   la plus étroite (écran de 320 px). Au-delà, le mot peut être coupé par un trait d'union.
export const TITRE_FICHE = { espacement: -0.02, motMax: (280 * 0.98) / 22 };
export const TITRE_CARTE = { espacement: -0.01, motMax: (132 * 0.98) / 16 };

// La bande qui défile sous l'en-tête. Les trois premières valeurs sont liées à « .bandeau » dans site.css.
export const BANDEAU = {
  taille: 22, // Taille des titres, en px.
  espacement: -0.01, // Letter-spacing, en em.
  vide: 3.52, // Tout ce qui sépare deux titres, carré compris, en em : 1,2 + 0,4 + 0,4 + 1,2 + 0,32.
  vitesse: 40, // En px par seconde.
  ecran: 5120, // Écran le plus large à couvrir, en px.
  maximum: 10, // Nombre de publications montrées.
};

/** Largeur d'un mot ou d'un titre sur une ligne, en em. */
export function largeurMot(mot: string, espacement: number): number {
  return [...mot].reduce((total, l) => total + (largeurLettre.get(l) ?? LARGEUR_M) + espacement, 0);
}

/** Découpe un titre aux espaces et après les traits d'union. L'apostrophe ne coupe pas le mot. */
export function morceaux(titre: string): string[] {
  return titre.normalize('NFC').split(/([ \t\n]+)|(?<=[-‐])/).filter(Boolean);
}

/** Donne à la feuille de style la largeur du mot le plus large d'un titre (--mot, en em). */
export function motLePlusLarge(titre: string, espacement: number): string {
  return `--mot: ${Math.max(...morceaux(titre).map((m) => largeurMot(m, espacement))).toFixed(3)}`;
}

/**
 * Texte seul d'une page fabriquée à partir du Markdown : sans balises, intertitres, notes, images ni tableaux.
 * Une ligne vide sépare les paragraphes ; les vers d'un poème gardent leurs retours à la ligne.
 */
export function texteSeul(html: string): string {
  const sansNotes = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<section data-footnotes[\s\S]*$/, '')
    .replace(/<sup><a [^>]*data-footnote-ref[\s\S]*?<\/sup>/g, '');
  const extraire = (source: string) =>
    source
      .replace(/\s*\n\s*/g, ' ')
      .replace(/<br\s*\/?>\s*/g, '\n')
      .replace(/<\/(p|li|h[1-6]|pre|tr|figcaption)>/g, '\n\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#(?:39|x27);|&apos;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  // Un texte fait seulement d'intertitres ou de tableaux est pris tel quel.
  return extraire(sansNotes.replace(/<(h[1-6]|pre|figure|table)\b[\s\S]*?<\/\1>/g, '')) || extraire(sansNotes);
}

/** Coupe un texte trop long à la fin d'un mot, avec « … ». */
export function raccourcir(texte: string, maximum: number): string {
  if (texte.length <= maximum) return texte;
  return texte.slice(0, maximum).replace(/\s+\S*$/, '').replace(/[\s,;:.–—-]+$/, '') + '…';
}

/**
 * Première phrase d'un texte Markdown, telle quelle, pour la description des pages.
 * Le « ! » de « Gamberge! est… » ne termine pas une phrase : il faut une majuscule ensuite.
 */
export function premierePhrase(markdown: string | undefined): string | undefined {
  const paragraphe = (markdown ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith('#'));
  if (!paragraphe) return undefined;

  const texte = paragraphe
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return texte.match(/^.+?[.!?…]+(?:\s?[»”"])?(?=\s+[«“"]?\s?\p{Lu}|$)/u)?.[0] ?? texte;
}
