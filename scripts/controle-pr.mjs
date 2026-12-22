// Garde-fous des demandes de fusion, surtout de celles préparées par un agent IA (branches « autopilot/ » et « agent/ »).
//   BRANCHE=… TITRE=… node scripts/controle-pr.mjs origin/main
// Erreurs : message de commit ou titre parasite (« ``` docs: … »), section de README en double,
//           fichier hors du périmètre d'un agent (content/ et docs/catalogue/ seulement), article vidé.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Problème d'un titre de commit ou de demande de fusion, ou null. */
export function titreParasite(t) {
  const s = String(t).trim();
  if (s.length < 5) return 'trop court';
  if (/```|~~~/.test(s)) return 'contient une clôture de bloc de code (```)';
  if (/^[^\p{L}\p{N}[«"(]/u.test(s)) return 'commence par un caractère parasite';
  if (/^(voici|here('s| is)|sure|bien sûr|commit message|message de commit)\b/i.test(s)) return 'reprend une phrase de l’assistant au lieu de décrire le changement';
  return null;
}

/** Titres de section répétés au même niveau, sous le même parent. */
export function sectionsEnDouble(md) {
  const pile = [];
  const vus = new Set();
  const out = [];
  let code = false;
  for (const l of String(md).split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(l)) code = !code;
    const m = !code && /^(#{1,6})\s+(.+?)\s*#*$/.exec(l);
    if (!m) continue;
    pile.length = m[1].length - 1;
    pile[m[1].length - 1] = m[2].toLowerCase();
    const cle = Array.from(pile, (x) => x || '').join('\u0000');
    if (vus.has(cle)) out.push(m[2]);
    vus.add(cle);
  }
  return out;
}

export const horsPerimetre = (fichiers) => fichiers.filter((f) => !/^(content|docs\/catalogue)\//.test(f));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.argv[2] || 'origin/main';
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 64e6 });
  const branche = process.env.BRANCHE || '';
  const agent = /^(autopilot|agent)\//.test(branche);
  const erreurs = [];
  const p = process.env.TITRE && titreParasite(process.env.TITRE);
  if (p) erreurs.push(`Titre de la demande de fusion « ${process.env.TITRE} » : ${p}.`);
  for (const s of git('log', '--no-merges', '--format=%s', `${base}..HEAD`).split('\n').filter(Boolean)) {
    const c = titreParasite(s);
    if (c) erreurs.push(`Message de commit « ${s} » : ${c}.`);
  }
  const modifies = git('diff', '--name-only', '-z', `${base}...HEAD`).split('\0').filter(Boolean);
  if (agent) for (const f of horsPerimetre(modifies)) erreurs.push(`${f} : un agent ne modifie que content/ et docs/catalogue/.`);
  if (modifies.includes('README.md')) for (const t of sectionsEnDouble(git('show', 'HEAD:README.md'))) erreurs.push(`README.md : section « ${t} » présente deux fois.`);
  // Article existant dont plus de la moitié du texte disparaît : souvent une réécriture ratée.
  const fusion = git('merge-base', base, 'HEAD').trim();
  for (const l of git('diff', '--numstat', '--diff-filter=M', `${base}...HEAD`, '--', 'content').split('\n').filter(Boolean)) {
    const [plus, moins, f] = l.split('\t');
    if (!f.endsWith('.md') || moins === '-' || Number(moins) < 40 || Number(moins) <= Number(plus)) continue;
    const mots = (r) => git('show', `${r}:${f}`).split(/\s+/).length;
    if (mots('HEAD') < mots(fusion) / 2) erreurs.push(`${f} : l'article perd plus de la moitié de son contenu.`);
  }
  for (const e of erreurs) console.log(`::error title=Contrôle de la demande::${e.replace(/%/g, '%25').replace(/\r?\n/g, ' ')}`);
  console.log(`Contrôle de la demande : ${modifies.length} fichier(s), ${erreurs.length} erreur(s)${agent ? ' (branche d’agent)' : ''}.`);
  if (erreurs.length) process.exitCode = 1;
}
