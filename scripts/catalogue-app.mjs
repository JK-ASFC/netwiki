// Greffon esbuild : « import services from 'netwiki:catalogue' » donne à l'application les seuls champs utiles
// de docs/catalogue/suivi.json, sans embarquer le fichier entier ni créer un second fichier à tenir à jour.
// « netwiki:fins-de-vie » : dates de fin de support (docs/catalogue/fins-de-vie.json).
// « netwiki:glossaire » : sigles et définitions (docs/catalogue/glossaire.txt).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'catalogue');
const SUIVI = path.join(DOSSIER, 'suivi.json');
const FINS = path.join(DOSSIER, 'fins-de-vie.json');
const GLOSSAIRE = path.join(DOSSIER, 'glossaire.txt');

export const lireCatalogue = () =>
  JSON.parse(fs.readFileSync(SUIVI, 'utf8'))
    .services.filter((s) => s.wiki)
    .map(({ id, nom, role, plateformes, wiki, eol }) => ({ id, nom, role, plateformes, wiki, ...(eol ? { eol } : {}) }));

/** [[sigle, nom complet, explication], …], un sens par ligne du fichier. */
export const lireGlossaire = (texte = fs.readFileSync(GLOSSAIRE, 'utf8')) =>
  texte
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => {
      const c = l.split(' | ').map((x) => x.trim());
      if (c.length !== 3 || c.some((x) => !x)) throw new Error(`Ligne de glossaire invalide : ${l}`);
      return c;
    });

export const catalogueApp = {
  name: 'netwiki-catalogue',
  setup(b) {
    b.onResolve({ filter: /^netwiki:catalogue$/ }, () => ({ path: SUIVI, namespace: 'netwiki-catalogue' }));
    b.onLoad({ filter: /.*/, namespace: 'netwiki-catalogue' }, () => ({ contents: JSON.stringify(lireCatalogue()), loader: 'json', watchFiles: [SUIVI] }));
    b.onResolve({ filter: /^netwiki:fins-de-vie$/ }, () => ({ path: FINS }));
    b.onResolve({ filter: /^netwiki:glossaire$/ }, () => ({ path: GLOSSAIRE, namespace: 'netwiki-glossaire' }));
    b.onLoad({ filter: /.*/, namespace: 'netwiki-glossaire' }, () => ({ contents: JSON.stringify(lireGlossaire()), loader: 'json', watchFiles: [GLOSSAIRE] }));
  },
};
