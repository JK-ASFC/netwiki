// Liens entre services, d'après les liens des articles et les images de leurs fichiers Compose.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { simple, texte } from './tableaux.js';
import { fichiersCompose } from './services.js';

// Image Docker → fiche du service.
const FICHES = {
  postgres: '11-bases-de-donnees/02-postgresql', mariadb: '11-bases-de-donnees/01-mariadb-mysql', mysql: '11-bases-de-donnees/01-mariadb-mysql',
  redis: '11-bases-de-donnees/04-redis', valkey: '11-bases-de-donnees/04-redis', mongo: '11-bases-de-donnees/03-mongodb', memcached: '11-bases-de-donnees/05-memcached',
  elasticsearch: '12-recherche-messages/01-elasticsearch', opensearch: '12-recherche-messages/02-opensearch', rabbitmq: '12-recherche-messages/03-rabbitmq',
  nginx: '05-web/03-nginx', traefik: '07-proxy-cache/04-traefik', caddy: '05-web/04-caddy', minio: '09-fichiers-partage/07-minio', clickhouse: '11-bases-de-donnees/24-clickhouse', 'clickhouse-server': '11-bases-de-donnees/24-clickhouse',
  influxdb: '06-supervision/10-influxdb', prometheus: '06-supervision/02-prometheus', grafana: '06-supervision/03-grafana', mosquitto: '12-recherche-messages/05-mosquitto', 'eclipse-mosquitto': '12-recherche-messages/05-mosquitto',
};

// Noms cherchés dans les phrases qui disent un besoin (« nécessite PostgreSQL 14 ou plus »).
const NOMS = [
  ['postgresql', FICHES.postgres], ['mariadb', FICHES.mariadb], ['mysql', FICHES.mysql], ['redis', FICHES.redis], ['valkey', FICHES.valkey], ['mongodb', FICHES.mongo], ['memcached', FICHES.memcached],
  ['elasticsearch', FICHES.elasticsearch], ['opensearch', FICHES.opensearch], ['rabbitmq', FICHES.rabbitmq], ['kafka', '12-recherche-messages/04-kafka'], ['influxdb', FICHES.influxdb], ['clickhouse', FICHES.clickhouse],
  ['minio', FICHES.minio], ['prometheus', FICHES.prometheus], ['docker', '13-conteneurs/01-docker'], ['kubernetes', '13-conteneurs/04-kubernetes'], ['php', '05-web/05-php-fpm'], ['java', '05-web/09-openjdk'], ['node.js', '05-web/06-nodejs'],
  ['active directory', '01-annuaire-identite/01-active-directory'], ['wireguard', '08-acces-distant-vpn/03-wireguard'], ['etcd', '11-bases-de-donnees/18-etcd-consul'],
].map(([nom, id]) => [new RegExp(`(^|[^a-z0-9])${nom.replace('.', '\\.')}(?![a-z0-9])`), id]);
const BESOIN = /\b(necessite\w*|requiert|requis\w*|exige|exigent|depend de|s appuie sur|repose sur|a besoin d|obligatoire|prerequis)\b/;
const SANS = /\b(sans|ni|aucun\w*|ne (necessite|requiert|depend|demande)|n exige|n a pas besoin|optionnel\w*|facultati\w*)\b/;

const service = (path) => {
  const s = path.split('/');
  return s.length > 2 && !s[0].startsWith('27-') ? s.slice(0, 2).join('/') : null;
};

/** Résolution rapide des liens wiki : mêmes règles que store.js, avec un index des fins de chemin. */
function resolveur(pages) {
  const entiers = new Map(pages.map((p) => [p.path.toLowerCase(), p]));
  const fins = new Map();
  for (const p of pages) {
    const s = p.path.toLowerCase().split('/');
    for (let i = 1; i < s.length; i++) {
      const k = s.slice(i).join('/');
      if (!fins.has(k)) fins.set(k, p);
    }
  }
  return (cible, de) => {
    const c = cible.split('#')[0].trim().toLowerCase().replace(/(\.md)?$/, '.md');
    const dir = de.path.toLowerCase().split('/').slice(0, -1);
    for (;;) {
      const p = entiers.get([...dir, c].join('/'));
      if (p) return p;
      if (!dir.length) break;
      dir.pop();
    }
    return fins.get(c) || null;
  };
}

/** { appuis: Map service → Map service → raison, cites: Map service → Map service → nombre } */
export function graphe(pages) {
  const trouver = resolveur(pages);
  const appuis = new Map();
  const cites = new Map();
  const noter = (m, a, b, v) => {
    if (!a || !b || a === b) return;
    if (!m.has(a)) m.set(a, new Map());
    m.get(a).set(b, v(m.get(a).get(b)));
  };
  const existants = new Set(pages.map((p) => service(p.path)).filter(Boolean));
  for (const p of pages) {
    const a = service(p.path);
    if (!a) continue;
    let section = '';
    let code = false;
    for (const l of p.body.split('\n')) {
      if (/^\s*(```|~~~)/.test(l)) code = !code;
      if (code) continue;
      const h = /^#{2,6}\s+(.+)$/.exec(l);
      if (h) section = simple(texte(h[1]));
      for (const m of l.matchAll(/\[\[([^\]|\\]+)/g)) {
        const b = service(trouver(m[1], p)?.path || '');
        noter(cites, a, b, (n = 0) => n + 1);
      }
      // Appui : une phrase qui dit le besoin, ou une ligne de la section « Prérequis ».
      for (const morceau of l.split(/(?<=[.;])\s+/)) {
        const t = simple(texte(morceau));
        if (SANS.test(t) || !(BESOIN.test(t) || (/^prerequis/.test(section) && t.length > 3))) continue;
        const dit = texte(morceau.replace(/^\s*(?:[-*>]|\d+\.)\s+/, '')).replace(/^\|\s*|\s*\|$/g, '').replace(/\s*\|\s*/g, ' : ');
        for (const [motif, b] of NOMS) if (existants.has(b) && motif.test(t)) noter(appuis, a, b, (r) => r || dit.slice(0, 220));
      }
    }
  }
  for (const c of fichiersCompose(pages)) {
    if (c.images.length < 2) continue;
    for (const i of c.images) {
      const b = FICHES[i.split('/').pop().split(':')[0]];
      if (existants.has(b)) noter(appuis, service(c.path), b, (r) => r || 'Présent dans son fichier Docker Compose.');
    }
  }
  return { appuis, cites };
}

/** Voisins d'un service : ce dont il dépend, ce qui dépend de lui, et les services liés par leurs articles. */
export function voisins({ appuis, cites }, s) {
  const dependDe = [...(appuis.get(s) || [])].map(([id, raison]) => ({ id, raison }));
  const utilisePar = [...appuis].filter(([a, m]) => a !== s && m.has(s)).map(([id, m]) => ({ id, raison: m.get(s) }));
  const deja = new Set([s, ...dependDe.map((x) => x.id), ...utilisePar.map((x) => x.id)]);
  const poids = new Map();
  for (const [id, n] of cites.get(s) || []) poids.set(id, n);
  for (const [a, m] of cites) if (m.has(s)) poids.set(a, (poids.get(a) || 0) + m.get(s));
  return { dependDe, utilisePar, lies: [...poids].filter(([id]) => !deja.has(id)).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n })) };
}
