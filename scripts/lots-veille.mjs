// Découpe les nouveautés de la veille en petits lots pour l'agent IA : sécurité d'abord, puis changements, puis le reste.
//   node scripts/lots-veille.mjs <nouveautes.json> <dossier de sortie>
// Variables : TAILLE_LOT (15 services par lot), LOTS_MAX (6 lots par passage)
// Sorties   : lot-1.json, lot-2.json… et reportes.json (services laissés de côté, cités dans la demande de fusion)
// Les services d'une même fiche restent dans le même lot : la fiche n'est relue et modifiée qu'une fois.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const rang = (n) => (n.drapeaux?.includes('sécurité') ? 0 : n.drapeaux?.includes('changements') ? 1 : 2);

export function decouper(nouveautes, taille = 15, max = 6) {
  const fiches = new Map();
  for (const n of nouveautes) fiches.set(n.wiki, [...(fiches.get(n.wiki) || []), n]);
  const priorite = (groupe) => Math.min(...groupe.map(rang));
  const groupes = [...fiches.values()].sort((a, b) => priorite(a) - priorite(b));
  const lots = [];
  const reportes = [];
  for (const g of groupes) {
    const dernier = lots.at(-1);
    if (dernier && dernier.length + g.length <= taille) dernier.push(...g);
    else if (lots.length < max) lots.push([...g]);
    else reportes.push(...g);
  }
  return { lots, reportes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [entree, sortie] = process.argv.slice(2);
  const { lots, reportes } = decouper(
    JSON.parse(fs.readFileSync(entree, 'utf8')),
    Number(process.env.TAILLE_LOT) || 15,
    Number(process.env.LOTS_MAX) || 6,
  );
  fs.mkdirSync(sortie, { recursive: true });
  lots.forEach((lot, i) => fs.writeFileSync(path.join(sortie, `lot-${i + 1}.json`), JSON.stringify(lot, null, 1) + '\n'));
  fs.writeFileSync(path.join(sortie, 'reportes.json'), JSON.stringify(reportes, null, 1) + '\n');
  console.log(`${lots.length} lot(s) (${lots.map((l) => l.length).join(', ')}) · ${reportes.length} service(s) reporté(s)`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `lots=${JSON.stringify(lots.map((_, i) => i + 1))}\n`);
}
