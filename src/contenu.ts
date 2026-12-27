// Lit et vérifie les fichiers de publications/ et de textes/.
// Une faute de frappe arrête la fabrication du site avec un message qui dit
// quel fichier corriger, ce qui ne va pas et ce qu'on peut écrire à la place.
import { existsSync, readdirSync } from 'node:fs';
import type { ImageMetadata } from 'astro';
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { arreterSiErreurs } from './erreurs';
import { typographier } from './markdown';
import { lien, premierePhrase, raccourcir, slug, texteSeul } from './outils';

export const GENRES = ['Essais', 'Zines', 'Fictions', 'Poésie', 'Art'];
const CHAMPS = ['titre', 'auteur', 'couverture', 'resume', 'genre', 'date', 'pdf'];

export interface Publication {
  slug: string;
  titre: string;
  auteur: string;
  couverture?: ImageMetadata;
  resume?: string;
  /** Pour les moteurs de recherche et les aperçus de liens : le résumé, sinon la première phrase du texte. */
  description?: string;
  genre?: string;
  date?: Date;
  pdf?: string;
  /** Absent si rien n'est écrit sous les trois tirets. « seul » : les mots, sans mise en forme. */
  texte?: { place: 'court' | 'long'; seul: string };
  entree: CollectionEntry<'publications'>;
}

// Toutes les images de covers/, rangées par nom de fichier.
const couvertures = new Map(
  Object.entries(
    import.meta.glob<{ default: ImageMetadata }>(
      '/covers/*.{png,PNG,jpg,JPG,jpeg,JPEG,webp,WEBP,avif,AVIF}',
      { eager: true },
    ),
  ).map(([chemin, module]) => [chemin.split('/').pop()!.normalize('NFC'), module.default]),
);

/** Un champ vide compte comme un champ absent. */
function texte(valeur: unknown): string | undefined {
  return valeur == null ? undefined : String(valeur).trim() || undefined;
}

/**
 * Où va le texte écrit sous les trois tirets ?
 * - « court » : une simple présentation. Elle tient sous le titre, à côté de la couverture.
 * - « long » : un texte à lire. À côté de la couverture, la colonne serait étroite et interminable :
 *   il a donc sa propre partie, plus bas sur la page.
 * Est long tout texte qui dépasse 1200 caractères, qui a des intertitres, des images ou des tableaux,
 * ou qui accompagne un « resume » (la présentation, c'est alors le résumé).
 * Sans couverture, le texte est l'œuvre elle-même, même s'il ne fait que quelques vers : il est long aussi.
 */
function placerTexte(html: string, resume: string | undefined, couverture: ImageMetadata | undefined): Publication['texte'] {
  if (!html.replace(/<!--[\s\S]*?-->/g, '').trim()) return undefined;
  const seul = texteSeul(html);
  const long = !!resume || !couverture || seul.length > 1200 || /<(h[12]|img|table|pre)\b/.test(html);
  return { place: long ? 'long' : 'court', seul };
}

/** Repère les fichiers qui seraient ignorés ou écrasés sans prévenir. */
function verifierNomsDeFichiers(erreurs: string[]) {
  const vus = new Map<string, string>();
  for (const nom of readdirSync('publications')) {
    if (/^[._]/.test(nom)) continue;
    if (!nom.endsWith('.md')) {
      erreurs.push(`publications/${nom}\n  Le nom du fichier doit se terminer par « .md ».`);
      continue;
    }
    const adresse = slug(nom);
    if (!adresse) {
      erreurs.push(`publications/${nom}\n  Le nom du fichier doit contenir des lettres sans accent ou des chiffres.`);
    } else if (vus.has(adresse)) {
      erreurs.push(`publications/${nom}\n  Même adresse que publications/${vus.get(adresse)} : renommer l'un des deux.`);
    }
    vus.set(adresse, nom);
  }
}

function lirePublication(entree: CollectionEntry<'publications'>, erreurs: string[]): Publication {
  const donnees = entree.data as Record<string, unknown>;
  const fichier = entree.filePath ?? `publications/${entree.id}.md`;
  const signaler = (message: string) => erreurs.push(`${fichier}\n  ${message}`);

  for (const champ of Object.keys(donnees)) {
    if (!CHAMPS.includes(champ)) {
      signaler(`Champ inconnu : « ${champ} ». Champs possibles : ${CHAMPS.join(', ')}.`);
    }
  }

  const titre = texte(donnees.titre);
  if (!titre) signaler('Le champ « titre » est obligatoire.');

  const auteur = texte(donnees.auteur);
  if (!auteur) signaler('Le champ « auteur » est obligatoire.');

  const nomCouverture = texte(donnees.couverture)?.normalize('NFC');
  const couverture = nomCouverture ? couvertures.get(nomCouverture) : undefined;
  if (nomCouverture && !couverture) {
    signaler(
      `Couverture introuvable : « ${nomCouverture} » n'existe pas dans le dossier covers/ (majuscules et extension comptent).` +
        `\n  Images disponibles : ${[...couvertures.keys()].sort().join(', ') || 'aucune'}.`,
    );
  }

  const resumeBrut = texte(donnees.resume)?.replace(/\s+/g, ' ');
  const resume = resumeBrut && typographier(resumeBrut);
  const contenu = placerTexte(entree.rendered?.html ?? '', resume, couverture);
  if (!nomCouverture && !contenu) {
    signaler(
      'Il faut au moins une couverture ou un texte : remplir le champ « couverture », ' +
        'ou écrire le texte sous la deuxième ligne de trois tirets.',
    );
  }
  const description = resume ?? raccourcir(premierePhrase(contenu?.seul) ?? '', 300);

  const genre = texte(donnees.genre)?.normalize('NFC');
  if (genre && !GENRES.includes(genre)) {
    signaler(`Genre inconnu : « ${genre} ». Genres possibles : ${GENRES.join(', ')} (ou laisser vide).`);
  }

  let date: Date | undefined;
  if (donnees.date instanceof Date) {
    date = donnees.date;
  } else if (texte(donnees.date)) {
    const brut = texte(donnees.date)!;
    date = /^\d{4}-\d{2}-\d{2}$/.test(brut) ? new Date(brut) : undefined;
    if (!date || Number.isNaN(date.getTime())) {
      signaler(`Date illisible : « ${brut} ». L'écrire année-mois-jour, par exemple 2027-03-15 (ou laisser vide).`);
    }
  }

  let pdf = texte(donnees.pdf);
  if (pdf && !/^https?:\/\//i.test(pdf)) {
    const chemin = pdf.replace(/^\/+/, '').replace(/^public\//, '');
    if (!existsSync(`public/${chemin}`)) {
      signaler(
        `PDF introuvable : « ${pdf} ». Écrire une adresse complète (https://…) ` +
          'ou le chemin d\'un fichier du dossier public/, par exemple pdf/mon-livre.pdf (ou laisser vide).',
      );
    }
    pdf = lien(chemin.split('/').map(encodeURIComponent).join('/'));
  }

  // S'il manque quelque chose, une erreur est déjà notée et rien ne sera publié.
  return {
    slug: entree.id,
    titre: titre!,
    auteur: auteur!,
    couverture,
    resume,
    description: description || undefined,
    genre,
    date,
    pdf,
    texte: contenu,
    entree,
  };
}

/** Les plus récentes d'abord, puis celles sans date ; à égalité, par nom de fichier. */
function comparer(a: Publication, b: Publication): number {
  const dateA = a.date?.getTime() ?? -Infinity;
  const dateB = b.date?.getTime() ?? -Infinity;
  if (dateA !== dateB) return dateA > dateB ? -1 : 1;
  return a.slug < b.slug ? -1 : 1;
}

export async function lirePublications(): Promise<Publication[]> {
  const erreurs: string[] = [];
  verifierNomsDeFichiers(erreurs);
  const entrees = await getCollection('publications');
  const publications = entrees.map((entree) => lirePublication(entree, erreurs));
  arreterSiErreurs(erreurs);
  return publications.sort(comparer);
}

export async function lireCollectif() {
  const entree = await getEntry('textes', 'collectif');
  if (!entree) arreterSiErreurs(['textes/collectif.md\n  Ce fichier est introuvable.']);
  return entree!;
}

export async function lireEmail(): Promise<string | undefined> {
  const entree = await getEntry('textes', 'contact');
  const email = texte((entree?.data as Record<string, unknown> | undefined)?.email);
  if (email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    arreterSiErreurs([
      `textes/contact.md\n  Adresse e-mail incorrecte : « ${email} ». Écrire seulement l'adresse, du type nom@domaine (ou laisser vide).`,
    ]);
  }
  return email;
}
