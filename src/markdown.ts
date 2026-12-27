// Réglages du Markdown : typographie française, vers, images légendées, tableaux.
// Branché dans astro.config.mjs. Après une modification ici, « npm run build » refait tous les textes.
import { satteri } from '@astrojs/markdown-satteri';
import { slug } from './outils.ts';

const INSECABLE = '\u00a0';

/** Ce qu'il faut retenir d'un bout de texte à l'autre d'un même paragraphe (« *mot* » le coupe en trois). */
interface Etat {
  /** Guillemets ouverts et pas encore fermés. */
  ouverts: string[];
  /** Dernier caractère lu. */
  precedent: string;
}

/**
 * Typographie française : "mot" devient « mot » (et “mot” à l'intérieur de « »), ' devient ’,
 * et l'espace devant : ; ! ? » ou après « devient insécable, pour ne pas commencer une ligne
 * par un signe. Une espace absente n'est pas ajoutée (« Gamberge! »). Les adresses web sont laissées telles quelles.
 */
export function typographier(texte: string, etat: Etat = { ouverts: [], precedent: '' }): string {
  return texte
    .split(/((?:https?:\/\/|www\.)\S+)/)
    .map((partie, i) => {
      if (i % 2 === 1) {
        etat.precedent = 'x';
        return partie;
      }
      let sortie = '';
      const lettres = [...partie];
      for (const [n, c] of lettres.entries()) {
        if (c === '"') {
          // Après une apostrophe, il n'ouvre que devant une lettre : l'"idée", mais "dit 'oui'".
          const ouvre = /['’]/.test(etat.precedent)
            ? /[\p{L}\p{N}]/u.test(lettres[n + 1] ?? '')
            : /^$|[\s([{«“—–\-/]/.test(etat.precedent);
          if (ouvre) {
            const dedans = etat.ouverts.length > 0;
            etat.ouverts.push(dedans ? '“' : '«"');
            sortie += dedans ? '“' : `«${INSECABLE}`;
          } else {
            // Rien à fermer : c'est un signe de mesure (5"), on n'y touche pas.
            const ouvert = etat.ouverts.at(-1);
            if (ouvert === '“' || ouvert === '«"') etat.ouverts.pop();
            sortie += ouvert === '“' ? '”' : ouvert === '«"' ? `${INSECABLE}»` : c;
          }
        } else {
          if (c === '«') etat.ouverts.push(c);
          if (c === '»' && etat.ouverts.at(-1) === '«') etat.ouverts.pop();
          sortie += c === "'" ? '’' : c;
        }
        etat.precedent = c;
      }
      return sortie.replace(/ +(?=[:;!?»])/g, INSECABLE).replace(/« +/g, `«${INSECABLE}`);
    })
    .join('');
}

const estPublication = (url: URL | undefined) => url?.pathname.includes('/publications/') ?? false;

const estPoeme = (ctx: any) =>
  estPublication(ctx.fileURL) && String(ctx.data.astro?.frontmatter?.genre ?? '').trim().normalize('NFC') === 'Poésie';

const corrigerTexte = {
  name: 'typographie',
  paragraph: corrigerBloc,
  heading(noeud: any, ctx: any) {
    // Le grand titre de la page est celui de la publication : un « # » dans le texte vaut « ## ».
    if (noeud.depth === 1 && estPublication(ctx.fileURL)) ctx.setField(noeud, 'depth', 2);
    corrigerBloc(noeud, ctx);
  },
  tableCell: corrigerBloc,
};

function corrigerBloc(bloc: any, ctx: any): void {
  // Un poème garde ses retours à la ligne, que le Markdown remplacerait par des espaces.
  const vers = estPoeme(ctx);
  const etat: Etat = { ouverts: [], precedent: '' };

  const parcourir = (noeud: any) => {
    if (noeud.type === 'text') {
      const texte = typographier(noeud.value, etat);
      if (vers && texte.includes('\n')) {
        const lignes = texte.split('\n');
        ctx.replaceNode(noeud, lignes.flatMap((ligne, i) => [
          ...(i > 0 ? [{ type: 'break' }] : []),
          ...(ligne ? [{ type: 'text', value: ligne }] : []),
        ]));
      } else if (texte !== noeud.value) {
        ctx.setField(noeud, 'value', texte);
      }
    } else if (noeud.type === 'image') {
      for (const champ of ['alt', 'title']) {
        if (noeud[champ]) ctx.setField(noeud, champ, typographier(noeud[champ]));
      }
      etat.precedent = 'x';
    } else if (noeud.type === 'break') {
      etat.precedent = '\n';
    } else if (noeud.children) {
      noeud.children.forEach(parcourir);
    } else if (noeud.type !== 'html') {
      etat.precedent = 'x';
    }
  };
  bloc.children.forEach(parcourir);
}

// Largeurs à fabriquer pour une image du texte, et place qu'elle occupe à l'écran (voir « .lecture » dans site.css).
const LARGEURS_IMAGE = [360, 640, 960, 1280, 1920];
const PLACE_IMAGE = '(min-width: 700px) 64vw, 92vw';

/** Sépare un contenu à chaque retour à la ligne, même à l'intérieur d'un mot en italique ou d'un lien. */
function lignes(noeuds: any[]): any[][] {
  const resultat: any[][] = [[]];
  for (const n of noeuds) {
    if (n.tagName === 'br') {
      resultat.push([]);
    } else if (n.type === 'element') {
      lignes(n.children).forEach((enfants, i) => {
        if (i > 0) resultat.push([]);
        resultat.at(-1)!.push(i === 0 && enfants.length === n.children.length ? n : { ...copie(n), children: enfants });
      });
    } else if (n.type !== 'text' || n.value.trim() || resultat.at(-1)!.length) {
      resultat.at(-1)!.push(n);
    }
  }
  return resultat;
}
const copie = (n: any) => ({ type: 'element', tagName: n.tagName, properties: { ...n.properties } });

/**
 * Met chaque vers dans son propre bloc, pour que la feuille de style puisse décaler la suite d'un vers
 * trop long. Le <br> reste, à la fin du bloc : il ne se voit pas, mais garde les vers séparés quand on
 * copie le texte ou qu'on le lit sans la feuille de style.
 */
function couperEnVers(enfants: any[]): any[] {
  const vers = lignes(enfants);
  return vers.map((contenu, i) => ({
    type: 'element',
    tagName: 'span',
    properties: { className: ['vers'] },
    children: i < vers.length - 1 ? [...contenu, { type: 'element', tagName: 'br', properties: {}, children: [] }] : contenu,
  }));
}

/** Sort les images de leur paragraphe et met la légende, écrite entre guillemets, sous l'image. */
function mettreEnParagraphes(paragraphe: any, ctx: any): void {
  // Les listes et les notes d'un poème restent des lignes ordinaires.
  const poeme = estPoeme(ctx) && ctx.parent(paragraphe)?.tagName !== 'li';
  if (!poeme && !paragraphe.children.some((n: any) => n.tagName === 'img')) return;
  const blocs: any[] = [];
  let reste: any[] = [];
  const estVide = (n: any) => n.tagName === 'br' || (n.type === 'text' && !n.value.trim());
  const finirParagraphe = () => {
    while (reste.length && estVide(reste[0])) reste.shift();
    while (reste.length && estVide(reste.at(-1))) reste.pop();
    if (reste.length) {
      blocs.push({ type: 'element', tagName: 'p', properties: {}, children: poeme ? couperEnVers(reste) : reste });
    }
    reste = [];
  };
  for (const n of paragraphe.children) {
    if (n.tagName !== 'img') {
      reste.push(n);
      continue;
    }
    finirParagraphe();
    const { title: legende, ...proprietes } = n.properties;
    const locale = !/^([a-z]+:|\/)/i.test(proprietes.src) && !/\.svg$/i.test(proprietes.src);
    const image = {
      type: 'element',
      tagName: 'img',
      properties: locale ? { ...proprietes, widths: LARGEURS_IMAGE, sizes: PLACE_IMAGE } : proprietes,
      children: [],
    };
    const enfants: any[] = [image];
    if (legende) {
      enfants.push({ type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: legende }] });
    }
    blocs.push({ type: 'element', tagName: 'figure', properties: {}, children: enfants });
  }
  finirParagraphe();
  ctx.replaceNode(paragraphe, blocs);
}

const mettreEnForme = () => {
  const pris = new Set<string>();
  return {
    name: 'mise-en-forme',
    element: [
      {
        // Le préfixe évite qu'un intertitre « Contact » prenne l'adresse #contact du pied de page.
        filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
        visit(titre: any, ctx: any) {
          if (titre.properties.id) return;
          const base = `partie-${slug(ctx.textContent(titre)) || 'sans-nom'}`;
          let id = base;
          for (let n = 2; pris.has(id); n++) id = `${base}-${n}`;
          pris.add(id);
          ctx.setProperty(titre, 'id', id);
        },
      },
      { filter: ['p'], visit: mettreEnParagraphes },
      {
        // Un tableau trop large défile dans son cadre, aussi au clavier (tabindex).
        filter: ['table'],
        visit(tableau: any, ctx: any) {
          ctx.wrapNode(tableau, {
            type: 'element',
            tagName: 'div',
            properties: { className: ['defile'], tabIndex: 0, role: 'region', ariaLabel: 'Tableau' },
            children: [],
          });
        },
      },
      { filter: ['pre'], visit(code: any, ctx: any) { ctx.setProperty(code, 'tabIndex', 0); } },
    ],
  };
};

export const processeur = satteri({
  mdastPlugins: [corrigerTexte as any],
  hastPlugins: [mettreEnForme as any],
  features: {
    // Les guillemets et l'apostrophe sont traités par « typographier ».
    smartPunctuation: { quotes: false },
    gfm: {
      footnotes: {
        label: 'Notes',
        backContent: (_note, rang) => (rang > 1 ? `Retour ${rang}` : 'Retour'),
        backLabel: (note, rang) => `Retour au texte, note ${note}${rang > 1 ? `, appel ${rang}` : ''}`,
      },
    },
  },
});
