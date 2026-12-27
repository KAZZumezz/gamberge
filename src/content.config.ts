import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { defineCollection } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { arreterSiErreurs } from './erreurs';
import { slug } from './outils';

const FORMATS = /\.(png|jpe?g|webp|avif|gif|svg)$/i;

/** Vérifie les images d'un texte. Renvoie un message par image à corriger. */
function verifierImages(fichier: string, html: string, chemins: string[]): string[] {
  const sansCode = html.replace(/<code[\s\S]*?<\/code>/g, '');
  const disponibles = () =>
    (existsSync('images') ? readdirSync('images') : []).filter((n) => FORMATS.test(n)).sort().join(', ') || 'aucune';
  const erreurs: string[] = [];

  // Images écrites avec un chemin relatif, comme ../images/mon-image.jpg.
  for (const chemin of chemins.filter((c) => !URL.canParse(c))) {
    if (!FORMATS.test(chemin)) {
      erreurs.push(`Format d'image inconnu : « ${chemin} ». Formats possibles : png, jpg, webp, avif, gif, svg.`);
    } else if (!existsSync(join(dirname(fichier), chemin))) {
      erreurs.push(
        `Image introuvable : « ${chemin} » (majuscules et extension comptent). ` +
          'L\'écrire ainsi : ![description](../images/mon-image.jpg).' +
          `\n  Images disponibles dans images/ : ${disponibles()}.`,
      );
    }
  }
  // Les autres, que le site ne saurait pas retrouver : /images/…, balise <img> écrite à la main.
  for (const [, adresse] of sansCode.matchAll(/<img\b[^>]*?\ssrc="([^"]*)"/g)) {
    if (!/^(https?:|data:)/i.test(adresse)) {
      erreurs.push(`Image mal écrite : « ${adresse} ». L'écrire ainsi : ![description](../images/mon-image.jpg).`);
    }
  }
  // Une espace dans le nom du fichier : le Markdown n'y reconnaît pas une image.
  for (const [ecrit] of sansCode.matchAll(/!\[[^\]<]*\]\([^)<]*\)/g)) {
    erreurs.push(`Image illisible : « ${ecrit} ». Le nom du fichier ne doit contenir ni espace ni parenthèse.`);
  }
  return erreurs.map((e) => `${fichier}\n  ${e}`);
}

/** Lit un dossier de textes, puis vérifie les images avant qu'Astro ne s'arrête sur un message en anglais. */
function lireDossier(options: Parameters<typeof glob>[0]): Loader {
  const lecteur = glob(options);
  return {
    ...lecteur,
    async load(contexte) {
      // Refait tous les textes à chaque fois : Astro garderait sinon l'ancienne version
      // d'un texte inchangé après une modification de markdown.ts.
      contexte.store.clear();
      await lecteur.load(contexte);
      arreterSiErreurs(
        contexte.store.values().flatMap((entree) =>
          verifierImages(
            entree.filePath ?? entree.id,
            entree.rendered?.html ?? '',
            (entree.rendered?.metadata?.imagePaths as string[] | undefined) ?? [],
          ),
        ),
      );
    },
  };
}

// Pas de schéma ici : les autres vérifications sont dans contenu.ts,
// pour que les messages d'erreur soient entièrement en français.
export const collections = {
  publications: defineCollection({
    loader: lireDossier({
      base: './publications',
      pattern: ['*.md', '!_*.md'],
      generateId: ({ entry }) => slug(entry),
    }),
  }),
  textes: defineCollection({
    loader: lireDossier({ base: './textes', pattern: '*.md' }),
  }),
};
