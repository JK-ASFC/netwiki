// Repérage d'un passage surligné par son texte et ce qui l'entoure : il est retrouvé même si l'article change ailleurs.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const AUTOUR = 32;

/** Repère d'un passage : le texte et quelques caractères de part et d'autre. */
export const creerRepere = (texte, debut, fin) => ({
  texte: texte.slice(debut, fin),
  avant: texte.slice(Math.max(0, debut - AUTOUR), debut),
  apres: texte.slice(fin, fin + AUTOUR),
});

const communs = (a, b, sens) => {
  let n = 0;
  while (n < a.length && n < b.length && (sens < 0 ? a[a.length - 1 - n] === b[b.length - 1 - n] : a[n] === b[n])) n++;
  return n;
};

/** Position [début, fin] du passage dans le texte actuel, ou null s'il a disparu. */
export function retrouver(texte, s) {
  if (!s.texte) return null;
  let mieux = null;
  for (let i = texte.indexOf(s.texte), k = 0; i >= 0 && k < 500; i = texte.indexOf(s.texte, i + 1), k++) {
    const fin = i + s.texte.length;
    const points = communs(texte.slice(Math.max(0, i - AUTOUR), i), s.avant, -1) + communs(texte.slice(fin, fin + AUTOUR), s.apres, 1);
    if (!mieux || points > mieux.points) mieux = { i, fin, points };
  }
  return mieux && [mieux.i, mieux.fin];
}
