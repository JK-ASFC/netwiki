// Repérage des sigles dans un texte.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

/** [[sigle, nom, explication], …] → Map sigle → [{ nom, texte }, …] (un sigle peut avoir plusieurs sens). */
export function indexSigles(lignes) {
  const m = new Map();
  for (const [sigle, nom, texte] of lignes) m.set(sigle, [...(m.get(sigle) || []), { nom, texte }]);
  return m;
}

/** Positions des sigles connus, hors noms composés (DC-01, tcp/IP) et hors sigles déjà vus. */
export function trouverSigles(texte, index, vus = new Set()) {
  const trouves = [];
  for (const m of texte.matchAll(/(?<![\p{L}\p{N}_/.-])(?:E\/S|[\p{L}][\p{L}\p{N}]{1,7})(?![\p{L}\p{N}_-]|\.\p{L})/gu)) {
    if (!index.has(m[0]) || vus.has(m[0])) continue;
    vus.add(m[0]);
    trouves.push({ sigle: m[0], debut: m.index });
  }
  return trouves;
}
