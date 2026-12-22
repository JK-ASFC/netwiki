// Détection des doublons : un même service présenté par deux fiches situées dans des dossiers différents.
//   node scripts/doublons.mjs                        tout le wiki (rapport)
//   node scripts/doublons.mjs --depuis origin/main   échoue si un article AJOUTÉ depuis cette référence recouvre une fiche existante
//   node scripts/doublons.mjs --cherche "quickwit"   où ce service est-il déjà documenté ? (à lancer avant toute nouvelle fiche)
// Les recouvrements volontaires sont déclarés dans docs/catalogue/doublons-acceptes.json : { "service": "raison" }.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9.+#]+/g, ' ').trim();

// Références générées et pages transversales : elles citent des services sans en être la fiche.
const IGNORES = /^(27-commandes|05-web\/(02-apache|03-nginx)\/1\d)|\/(90-|_)|interface-graphique/;

/** Noms de services contenus dans un titre : « Celery, Dramatiq et RQ (Python) — files » → celery, dramatiq, rq. */
export function noms(titre) {
  const tete = String(titre).split(/\s+[—–:]\s+/)[0];
  return [...new Set([tete, ...tete.split(/\s*[,/;()+&]\s*|\s+(?:et|ou|vs)\s+/)].map(norm).filter((s) => s.length > 1))];
}

/** Emplacements de chaque service connu : Map nom → [{ fiche, chemin }]. « pages » : [{ chemin, titre }], « dossiers » : [{ chemin, titre }]. */
export function emplacements(pages, dossiers, connus) {
  const map = new Map();
  const ajouter = (nom, chemin, fiche) => {
    if (!connus.has(nom)) return;
    const l = map.get(nom) || map.set(nom, []).get(nom);
    if (!l.some((x) => x.chemin === chemin)) l.push({ chemin, fiche });
  };
  for (const d of dossiers) if (d.chemin.split('/').length === 2 && !IGNORES.test(d.chemin)) for (const n of noms(d.titre)) ajouter(n, d.chemin, d.chemin);
  // Dossier consacré à un seul service : ses articles traitent de ce service (« Apache → PHP et applications »), pas d'un autre.
  const mono = new Set(dossiers.filter((d) => noms(d.titre).length === 1 && connus.has(norm(d.titre))).map((d) => d.chemin));
  for (const p of pages) {
    const parts = p.chemin.split('/');
    const fiche = parts.slice(0, 2).join('/');
    if (parts.length < 3 || IGNORES.test(p.chemin) || mono.has(fiche)) continue;
    // Les parenthèses précisent le contexte (« files de tâches (Python) »), pas le service.
    for (const n of noms(p.titre.replace(/\([^)]*\)/g, ' '))) ajouter(n, p.chemin, fiche);
  }
  return map;
}

/** Services présentés dans plusieurs dossiers de service. */
export function doublons(map, acceptes = {}) {
  return [...map].filter(([n, l]) => !acceptes[n] && new Set(l.map((x) => x.fiche)).size > 1).map(([nom, lieux]) => ({ nom, lieux }));
}

function lireWiki(dir) {
  const pages = [];
  const dossiers = [];
  const walk = (abs, rel) => {
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(abs, e.name), r);
      else if (e.name === '_folder.json') dossiers.push({ chemin: rel, titre: JSON.parse(fs.readFileSync(path.join(abs, e.name), 'utf8')).title || '' });
      else if (e.name.endsWith('.md')) {
        const t = /^title:\s*(.+)$/m.exec(fs.readFileSync(path.join(abs, e.name), 'utf8').slice(0, 1500))?.[1] || '';
        pages.push({ chemin: r, titre: t.replace(/^["']|["']$/g, '') });
      }
    }
  };
  walk(dir, '');
  return { pages, dossiers };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
  const { pages, dossiers } = lireWiki(path.join(root, 'content'));
  const services = JSON.parse(fs.readFileSync(path.join(root, 'docs/catalogue/suivi.json'), 'utf8')).services;
  const cherche = arg('--cherche');
  if (cherche) {
    const q = norm(cherche);
    const vus = new Set();
    for (const s of services) if (norm(s.nom).includes(q)) console.log(`catalogue : ${s.nom} → ${s.wiki || '(à faire, cible ' + s.cible + ')'}`);
    for (const x of [...dossiers, ...pages]) if (norm(x.titre).includes(q) && !/^27-/.test(x.chemin) && !vus.has(x.chemin) && vus.add(x.chemin)) console.log(`wiki      : ${x.chemin} (${x.titre})`);
    process.exit(0);
  }
  const acceptes = JSON.parse(fs.readFileSync(path.join(root, 'docs/catalogue/doublons-acceptes.json'), 'utf8'));
  const connus = new Set(services.flatMap((s) => noms(s.nom)).filter((n) => n.length > 2));
  // Une nouvelle fiche peut porter un nom absent du catalogue : son titre de dossier compte aussi.
  for (const d of dossiers) if (d.chemin.split('/').length === 2 && !d.chemin.startsWith('27-')) connus.add(norm(d.titre));
  let liste = doublons(emplacements(pages, dossiers, connus), acceptes);
  const base = arg('--depuis');
  if (base) {
    const ajouts = new Set(execFileSync('git', ['diff', '--name-only', '-z', '--diff-filter=A', '-M', `${base}...HEAD`, '--', 'content'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean).map((f) => f.replace(/^content\//, '').replace(/\/_folder\.json$/, '')));
    liste = liste.filter((d) => d.lieux.some((l) => ajouts.has(l.chemin)));
  }
  for (const d of liste) {
    const msg = `« ${d.nom} » est présenté à ${d.lieux.length} endroits : ${d.lieux.map((l) => l.chemin).join(' · ')}`;
    console.log(base ? `::error title=Doublon::${msg}. Enrichir la fiche existante, ou justifier dans docs/catalogue/doublons-acceptes.json.` : ` - ${msg}`);
  }
  console.log(`Doublons : ${liste.length} service(s) présenté(s) plusieurs fois${base ? ' par un ajout' : ''}.`);
  if (base && liste.length) process.exitCode = 1;
}
