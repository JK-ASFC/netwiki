// Fiabilité d'un article, d'après son en-tête : verifie (date), version_testee, source (lien officiel).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

export const MOIS_AVANT_REVISION = 12;

/** { etat: 'verifie' | 'ancien' | 'non-verifie', date, version, source } */
export function fiabilite(fm, maintenant = Date.now()) {
  const v = String(fm?.version_testee ?? '').trim();
  const s = String(fm?.source ?? '').trim();
  const out = { etat: 'non-verifie', date: null, version: v, source: /^https:\/\/[^\s"'<>]+$/.test(s) ? s : '' };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fm?.verifie ?? '').trim());
  if (!m) return out;
  const date = Date.UTC(+m[1], +m[2] - 1, +m[3], 12);
  // Date impossible (2026-02-31) ou future : ne rien affirmer.
  if (new Date(date).getUTCDate() !== +m[3] || date > maintenant + 864e5) return out;
  out.date = date;
  const limite = new Date(date);
  limite.setUTCMonth(limite.getUTCMonth() + MOIS_AVANT_REVISION);
  out.etat = limite.getTime() < maintenant ? 'ancien' : 'verifie';
  return out;
}
