/** Arrête la fabrication du site avec la liste de tout ce qu'il faut corriger. */
export function arreterSiErreurs(erreurs: string[]) {
  if (erreurs.length === 0) return;
  const erreur = new Error(
    `Le site n'a pas été mis à jour. À corriger :\n\n${erreurs.map((e) => `• ${e}`).join('\n\n')}\n`,
  );
  erreur.name = 'Contenu à corriger';
  // Sans la liste des appels de fonctions, qui noierait le message.
  erreur.stack = `${erreur.name}: ${erreur.message}`;
  throw erreur;
}
