// Cartes de révision espacées, tirées des aide-mémoire (commandes) et des tableaux de ports.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { simple, texte } from './tableaux.js';

/** Jours avant de revoir une carte, selon le nombre de bonnes réponses de suite. */
export const INTERVALLES = [1, 3, 7, 16, 35, 90];

const cle = (t) => {
  let h = 5381;
  for (const c of t) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
};

/** Une carte par commande commentée d'un aide-mémoire : « commande   # à quoi elle sert ». */
export function cartesCommandes(pages) {
  const out = new Map();
  for (const p of pages) {
    if (p.path.startsWith('27-') || !/\/90-aide-memoire\.md$/.test(p.path)) continue;
    const sujet = p.title.replace(/\s*[—:(].*$/, '');
    for (const b of p.body.matchAll(/^```(?:bash|sh|console|powershell|cmd|bat)[^\n]*\n([\s\S]*?)^```/gm)) {
      for (const l of b[1].split('\n')) {
        const m = /^(\S.{2,110}?)\s{2,}#\s+(.{6,140})$/.exec(l);
        // Une ligne en plusieurs parties ou un commentaire qui renvoie à la ligne du dessus n'a pas de sens seul.
        if (!m || m[1].startsWith('#') || /[\\`]$|<<|^[})\]|]/.test(m[1]) || /^(idem|pareil|ou|même|puis|et|voir|←|→)\b/i.test(m[2])) continue;
        const question = texte(m[2]);
        const id = cle(`${sujet}|${question}`);
        if (!out.has(id)) out.set(id, { id, sujet, question: question[0].toUpperCase() + question.slice(1), reponse: m[1].trim(), code: true, path: p.path });
      }
    }
  }
  return [...out.values()];
}

/** « Quel port utilise… ? » pour les services dont l'usage est décrit. */
export function cartesPorts(index) {
  const out = new Map();
  for (const l of index) {
    if (l.ports.length > 2 || l.usage.length < 3 || l.usage.length > 90 || simple(l.usage) === 'ports') continue;
    const question = `${l.service} : ${l.usage}`;
    const id = cle(`port|${question}`);
    if (!out.has(id)) out.set(id, { id, sujet: 'Quel port ?', question, reponse: l.texte, code: false, path: l.path });
  }
  return [...out.values()];
}

/** État d'une carte après une réponse : [réussites de suite, jour où la revoir]. */
export function noter(etat, reponse, jour) {
  const n = etat?.[0] || 0;
  if (reponse === 'oublie') return [0, jour];
  const suivant = reponse === 'difficile' ? Math.max(1, n) : n + 1;
  const attente = INTERVALLES[Math.min(suivant, INTERVALLES.length) - 1];
  return [suivant, jour + (reponse === 'difficile' ? Math.max(1, Math.round(attente / 2)) : attente)];
}

/** Mélange stable pour une journée donnée : la même séance se retrouve après une coupure. */
const melange = (cartes, jour) => [...cartes].map((c) => [cle(`${c.id}${jour}`), c]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, c]) => c);

/** Séance du jour : cartes à revoir (les plus en retard d'abord), puis `nouvelles` cartes jamais vues. */
export function seance(cartes, etats, jour, nouvelles = 10) {
  const dues = cartes.filter((c) => etats[c.id] && etats[c.id][1] <= jour).sort((a, b) => etats[a.id][1] - etats[b.id][1]);
  return [...dues, ...melange(cartes.filter((c) => !etats[c.id]), jour).slice(0, Math.max(0, nouvelles))];
}

export const jourDe = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
