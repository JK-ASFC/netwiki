// Greffon esbuild : « import services from 'netwiki:catalogue' » donne à l'application les seuls champs utiles
// de docs/catalogue/suivi.json, sans embarquer le fichier entier ni créer un second fichier à tenir à jour.
// « netwiki:fins-de-vie » : dates de fin de support (docs/catalogue/fins-de-vie.json).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'catalogue');
const SUIVI = path.join(DOSSIER, 'suivi.json');
const FINS = path.join(DOSSIER, 'fins-de-vie.json');

export const lireCatalogue = () =>
  JSON.parse(fs.readFileSync(SUIVI, 'utf8'))
    .services.filter((s) => s.wiki)
    .map(({ id, nom, role, plateformes, wiki, eol }) => ({ id, nom, role, plateformes, wiki, ...(eol ? { eol } : {}) }));

export const catalogueApp = {
  name: 'netwiki-catalogue',
  setup(b) {
    b.onResolve({ filter: /^netwiki:catalogue$/ }, () => ({ path: SUIVI, namespace: 'netwiki-catalogue' }));
    b.onLoad({ filter: /.*/, namespace: 'netwiki-catalogue' }, () => ({ contents: JSON.stringify(lireCatalogue()), loader: 'json', watchFiles: [SUIVI] }));
    b.onResolve({ filter: /^netwiki:fins-de-vie$/ }, () => ({ path: FINS }));
  },
};
