// Dates de fin de support des logiciels du catalogue, lues dans le dépôt public endoflife-date/endoflife.date (licence MIT).
//   node scripts/fins-de-vie.mjs   → met à jour docs/catalogue/fins-de-vie.json
// Seuls des faits sont repris (cycles, dates, dernière version, adresse des notes de version). Aucune date n'est écrite à la main.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireProduit } from './fins-de-vie-lecture.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = path.join(racine, 'docs', 'catalogue', 'fins-de-vie.json');
const BASE = 'https://raw.githubusercontent.com/endoflife-date/endoflife.date/master/products/';
// Systèmes et logiciels traités par le wiki sans identifiant dans le catalogue des services.
const EN_PLUS = ['windows-server', 'windows', 'mssqlserver', 'msexchange', 'fortios'];

const { services } = JSON.parse(fs.readFileSync(path.join(racine, 'docs', 'catalogue', 'suivi.json'), 'utf8'));
const ids = [...new Set([...services.map((s) => s.eol).filter(Boolean), ...EN_PLUS])].sort();
const ancien = fs.existsSync(SORTIE) ? JSON.parse(fs.readFileSync(SORTIE, 'utf8')).produits : {};
const produits = {};
const absents = [];

const lire = async (id) => {
  try {
    const r = await fetch(`${BASE}${id}.md`);
    if (!r.ok) throw new Error(String(r.status));
    const p = lireProduit(await r.text());
    if (!p.cycles.length) throw new Error('aucun cycle');
    // Les cycles anciens ne servent qu'à reconnaître une version périmée : cycle et date de fin suffisent.
    p.cycles = p.cycles.map((c, i) => (i < 12 ? c : { c: c.c, f: c.f }));
    produits[id] = p;
  } catch (err) {
    absents.push(`${id} (${err.message})`);
    if (ancien[id]) produits[id] = ancien[id]; // une panne passagère n'efface pas des dates connues
  }
};
for (let i = 0; i < ids.length; i += 12) await Promise.all(ids.slice(i, i + 12).map(lire));

const tri = Object.fromEntries(Object.keys(produits).sort().map((k) => [k, produits[k]]));
fs.writeFileSync(SORTIE, `{\n"genere": "${new Date().toISOString().slice(0, 10)}",\n"source": "https://endoflife.date",\n"produits": {\n${Object.entries(tri).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n}\n`);
console.log(`${Object.keys(tri).length} logiciels écrits dans ${path.relative(racine, SORTIE)}.`);
if (absents.length) console.log(`Non lus : ${absents.join(', ')}`);
