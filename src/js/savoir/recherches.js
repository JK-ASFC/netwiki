// Recherches restées sans résultat, gardées sur l'appareil.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { simple } from './tableaux.js';

const MAX = 200;
const cle = (q) => simple(q).replace(/\s+/g, ' ').trim();

/** Ajoute une recherche à la liste ; la même recherche augmente son compteur. */
export function ajouterRecherche(liste, q, maintenant = Date.now()) {
  const texte = String(q).replace(/\s+/g, ' ').trim().slice(0, 100);
  const k = cle(texte);
  if (k.length < 3 || texte.startsWith('>')) return liste;
  const avant = liste.find((r) => cle(r.q) === k);
  return [{ q: texte, n: (avant?.n || 0) + 1, date: maintenant }, ...liste.filter((r) => r !== avant)].sort((a, b) => b.date - a.date).slice(0, MAX);
}
export const retirerRecherche = (liste, q) => liste.filter((r) => cle(r.q) !== cle(q));
/** Les plus demandées d'abord, puis les plus récentes. */
export const parDemande = (liste) => [...liste].sort((a, b) => b.n - a.n || b.date - a.date);
