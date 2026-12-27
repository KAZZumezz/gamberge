# Gamberge!

Site officiel du collectif Gamberge! : <https://kazzumezz.github.io/gamberge/>

Tout ce qui se modifie au quotidien se trouve dans ces dossiers. Le site GitHub suffit, il n'y a rien à installer.

| Dossier | Contenu |
| --- | --- |
| `publications/` | un fichier par publication |
| `covers/` | les images de couverture |
| `images/` | les images placées dans les textes (facultatif) |
| `textes/` | la présentation du collectif et l'adresse e-mail |
| `public/pdf/` | les PDF à proposer en lecture (facultatif) |

Le reste (`src/`, `astro.config.mjs`, `.github/`, `package.json`, `package-lock.json`) fait fonctionner le site.

## 1. Ajouter une publication

Un livre, un essai, une nouvelle ou un poème : une publication, c'est toujours un fichier.

1. **Envoyer la couverture**, s'il y en a une. Ouvrir le dossier `covers/`, puis **Add file → Upload files**. Déposer l'image (PNG, JPG, WebP ou AVIF), de préférence au format portrait 3:4 et large d'au moins 1000 pixels. Choisir un nom simple, sans espace ni accent, comme `mon-livre.png`. Cliquer sur **Commit changes**.
2. **Copier le modèle.** Ouvrir `publications/_modele.md` et cliquer sur l'icône de copie (**Copy raw file**), en haut à droite du texte.
3. **Créer le fichier.** Revenir dans `publications/`, puis **Add file → Create new file**. Le nommer par exemple `mon-livre.md` : ce nom devient l'adresse de la page. Coller le modèle et remplir les champs. La présentation ou le texte à lire s'écrit tout en bas, sous la deuxième ligne `---`.
4. Cliquer sur **Commit changes**, en restant sur la branche `main`.

Le site se met à jour en quelques minutes.

`titre` et `auteur` sont obligatoires, et il faut au moins une couverture ou un texte. Un champ laissé vide n'apparaît pas sur le site. Les publications sont classées de la plus récente à la plus ancienne ; celles qui n'ont pas de date viennent à la fin.

À partir de la quatrième publication, la page d'accueil change toute seule de disposition sur grand écran : quatre publications par rangée, avec les genres au-dessus. Il n'y a rien à régler.

Si un titre ou un résumé contient des guillemets, utiliser « » ou “ ”, car les guillemets droits `"` servent déjà à l'entourer.

**Pour proposer un PDF**, l'envoyer dans `public/pdf/`, puis écrire `pdf: pdf/mon-livre.pdf`. GitHub refuse les fichiers de plus de 25 Mo envoyés depuis le navigateur ; dans ce cas, déposer le PDF ailleurs et indiquer son adresse complète (`https://…`).

**Pour corriger une publication**, ouvrir son fichier, cliquer sur le crayon, modifier, puis **Commit changes**.

### Publier un texte à lire sur le site

Coller le texte sous la deuxième ligne `---`. Le site choisit seul où le placer :

- **Une courte présentation** (moins de 1200 caractères environ, sans intertitre ni image) s'affiche sous le titre, à côté de la couverture.
- **Un texte long** a sa propre partie, plus bas sur la page, avec un lien « Lire le texte ». À partir de deux intertitres `##`, un sommaire s'ajoute.
- **Sans couverture**, le texte est toujours placé dans cette partie, et la carte de l'accueil montre ses premières lignes.

Pour un texte long, remplir aussi `resume` : une à trois phrases, affichées près du titre et dans les aperçus de liens. Dès que `resume` est rempli, le texte va dans la partie du bas, même s'il est court.

Le gras, les titres et les notes de Word disparaissent au collage. Voici comment les remettre :

| Dans Word | Dans le fichier |
| --- | --- |
| Nouveau paragraphe | laisser une ligne vide |
| Intertitre, sous-intertitre | `## Intertitre`, `### Sous-intertitre` |
| *Italique*, **gras** | `*italique*`, `**gras**` |
| Citation | `> Texte cité` |
| Dialogue | `— Bonjour.` (tiret long ; `-` ferait une liste) |
| Liste | `- élément` ou `1. élément`, un par ligne |
| Séparation entre deux scènes | `---`, avec une ligne vide avant et après |
| Lien | `[mots à cliquer](https://…)` |
| Note de bas de page | `[^1]` dans le texte, puis `[^1]: Texte de la note.` à la fin |
| Image | `![description](../images/mon-image.jpg)` |
| Image avec légende | `![description](../images/mon-image.jpg "Légende")` |

- **Images** : les envoyer d'abord dans `images/`, comme une couverture. La description est lue aux personnes qui ne voient pas l'image.
- **Poèmes** : avec `genre: Poésie`, chaque retour à la ligne est gardé. Laisser une ligne vide entre les strophes.
- **Alinéas** : ne pas commencer une ligne par des espaces ou une tabulation, le texte serait pris pour du code.
- **Guillemets et espaces** : `"mot"` devient « mot », et une ligne ne commence jamais par « ? » ou « : ». Il n'y a rien à faire.

L'onglet **Preview** de GitHub donne une idée du résultat avant **Commit changes**.

### Si la mise à jour échoue

La version précédente du site reste en ligne : rien n'est cassé.

Ouvrir l'onglet **Actions**, cliquer sur la ligne marquée d'une croix rouge, puis sur **Fabrication** et sur l'étape en rouge. Le message indique le fichier à corriger et les valeurs possibles, par exemple :

```
• publications/mon-livre.md
  Genre inconnu : « Essai ». Genres possibles : Essais, Zines, Fictions, Poésie, Art (ou laisser vide).
```

Corriger le fichier et refaire **Commit changes** : la mise à jour repart toute seule.

Si le message est en anglais et parle de `YAML`, c'est en général un guillemet oublié entre les deux lignes `---` du fichier.

## 2. Modifier la présentation et l'adresse e-mail

- **Présentation du collectif** : `textes/collectif.md`. Une ligne qui commence par `##` est un titre, une ligne qui commence par `###` est le nom d'un membre. Laisser une ligne vide entre les paragraphes. La toute première phrase sert aussi de description dans les moteurs de recherche.
- **Adresse e-mail** : `textes/contact.md`. L'écrire entre les guillemets, à la ligne `email:`. Tant qu'elle est vide, le site affiche « Adresse e-mail à venir ».

## 3. À faire une seule fois, avant la première mise en ligne

Dans le dépôt : **Settings → Pages → Build and deployment → Source**, choisir **GitHub Actions**.

Ensuite, ouvrir l'onglet **Actions**, choisir **Mise en ligne du site**, puis **Run workflow**.

## 4. Passer au nom de domaine gamberge.moe

À faire une fois le nom de domaine acheté.

1. Chez le vendeur du domaine, régler les DNS en suivant [le guide de GitHub](https://docs.github.com/fr/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
2. Dans **Settings → Pages → Custom domain**, écrire `gamberge.moe` et enregistrer.
3. Juste après, dans `astro.config.mjs`, remplacer les deux lignes d'adresse par :

   ```js
   const SITE = 'https://gamberge.moe';
   const BASE = '/';
   ```

   Entre les étapes 2 et 3, le site peut s'afficher sans mise en forme : c'est normal.
4. Quand GitHub le permet, cocher **Enforce HTTPS** dans **Settings → Pages**.
5. Mettre à jour l'adresse en haut de ce README.

## 5. Faire tourner le site sur son ordinateur

Facultatif. Il faut [Node.js](https://nodejs.org/) 24 ou plus récent.

```sh
npm install
npm run dev
```

Puis ouvrir <http://localhost:4321/gamberge/>. `npm run build` fabrique le site dans `dist/` et signale les erreurs, comme sur GitHub.
