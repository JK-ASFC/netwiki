// « J'ai ce message » : retrouve, dans les tableaux de dépannage des articles, la ligne qui explique une erreur.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const sansAccents = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cellules = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
const ENTETE = /^(sympt[oô]me|message|erreur|contr[oô]le \/ sympt|probl[eè]me)/i;

/** Lignes de dépannage d'un article : [{ message, colonnes: [[titre, texte]] }]. */
export function lignesDepannage(corps) {
  if (!/sympt|message|erreur|probl/i.test(corps)) return [];
  const out = [];
  const lignes = corps.split('\n');
  for (let i = 0; i + 2 < lignes.length; i++) {
    if (!lignes[i].startsWith('|') || !/^\|[\s:|-]+\|\s*$/.test(lignes[i + 1])) continue;
    const tetes = cellules(lignes[i]);
    const garder = ENTETE.test(tetes[0]) && tetes.length > 1;
    for (i += 2; i < lignes.length && lignes[i].startsWith('|'); i++) {
      if (!garder) continue;
      const c = cellules(lignes[i]);
      if (c[0]) out.push({ message: c[0], colonnes: tetes.slice(1).map((t, k) => [t, c[k + 1] || '']) });
    }
  }
  return out;
}

const VIDES = new Set('le la les un une des de du et ou en au aux est sont pas par pour sur dans avec sans que qui ne se the of and to in is on for not no a an at by be was has it from'.split(' '));
/** Mots utiles d'un message : dates, adresses, numéros de processus et identifiants variables retirés. */
export function motsMessage(t) {
  return [...new Set(
    sansAccents(t)
      .replace(/\b\d{4}-\d\d-\d\d[t ]\d\d:\d\d:\d\d\S*/g, ' ')
      .replace(/\b\d{1,2}:\d\d:\d\d\b/g, ' ')
      .replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b/g, ' ')
      .replace(/\[\d+\]/g, ' ')
      .replace(/\b(?=\w*\d)[0-9a-f]{12,}\b/g, ' ')
      .split(/[^a-z0-9_.-]+/).map((m) => m.replace(/^[.-]+|[.-]+$/g, '')).filter((m) => m.length > 1 && !VIDES.has(m))
  )];
}

/** Index de toutes les lignes de dépannage : { lignes, poids }. */
export function indexErreurs(pages) {
  const lignes = [];
  const freq = new Map();
  for (const p of pages)
    for (const l of lignesDepannage(p.body)) {
      const mots = new Set(motsMessage(l.message));
      if (!mots.size) continue;
      // Le nom du service (chemin et titre) aide à départager « connection refused » de deux produits.
      const service = new Set(motsMessage(`${p.path.replace(/[/-]/g, ' ')} ${p.title}`));
      lignes.push({ ...l, path: p.path, mots, service });
      for (const m of mots) freq.set(m, (freq.get(m) || 0) + 1);
    }
  return { lignes, poids: (m) => Math.log(1 + lignes.length / (freq.get(m) || 0.5)) };
}

/** Meilleures explications d'un message collé : [{ message, colonnes, path, score }]. */
export function chercherErreur(texte, { lignes, poids }, max = 8) {
  const q = motsMessage(texte).slice(0, 80);
  if (!q.length) return [];
  const mots = new Set(q);
  const brut = sansAccents(texte).replace(/\s+/g, ' ');
  return lignes.map((l) => {
    let commun = 0;
    let total = 0;
    for (const m of l.mots) {
      total += poids(m);
      if (mots.has(m)) commun += poids(m);
    }
    let score = commun / total; // part du message connu qui se retrouve dans le texte collé
    if (!commun) return { ...l, score: 0 };
    // Un message cité tel quel dans l'article compte double.
    const cite = Math.max(0, ...[...l.message.matchAll(/`([^`]{6,})`/g)].map(([, c]) => sansAccents(c).replace(/\s*(…|\.\.\.)\s*$/, '').replace(/\s+/g, ' ')).filter((c) => brut.includes(c)).map((c) => c.length));
    if (cite) score += 1 + Math.min(1, cite / 100); // plus la citation est longue, plus elle est précise
    else score *= Math.min(1, commun / 8); // un seul mot courant en commun ne suffit pas
    if ([...l.service].some((m) => mots.has(m))) score *= 1.4;
    return { ...l, score };
  }).filter((l) => l.score >= 0.4).sort((a, b) => b.score - a.score).slice(0, max);
}
