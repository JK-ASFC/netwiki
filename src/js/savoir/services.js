// Ce que les articles disent des services : ports, comparaisons, conseils de choix, fichiers Compose.
// Rien n'est inventé ici : chaque réponse est une ligne d'article, rendue avec son chemin.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { cellules, simple, tableaux, texte } from './tableaux.js';

const IMPORTES = /^27-|^05-web\/(02-apache|03-nginx)\/1\d-/;
const utile = (p) => !IMPORTES.test(p.path);
const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Vrai si le texte cite ce nom en entier (« Go » n'est pas trouvé dans « Gogs »). */
export function cite(t, nom) {
  const n = simple(nom).replace(/\s*\(.*?\)\s*/g, ' ').trim();
  return !!n && new RegExp(`(^|[^a-z0-9])${echapper(n)}(?![a-z0-9])`).test(simple(t));
}

/** Articles d'un service du catalogue : ceux qui portent son nom, sinon tout son dossier. */
export function pagesDe(service, pages) {
  const dossier = pages.filter((p) => (p.path.startsWith(service.wiki + '/') || p.path === service.wiki) && utile(p));
  const nommes = dossier.filter((p) => cite(p.title, service.nom) || cite(p.path.split('/').pop().replace(/[-.]/g, ' '), service.nom));
  if (!nommes.length) {
    if (cite(dossier[0]?.parent?.title || '', service.nom)) return dossier;
    const cites = dossier.filter((p) => cite(`${p.description} ${[...p.body.matchAll(/^#+ .+$/gm)].join(' ')}`, service.nom));
    return cites.length ? cites : dossier.filter((p) => cite(p.body, service.nom));
  }
  // Dossier d'un seul service : ses autres articles (« Zones », « Sauvegarde ») n'en répètent pas le nom.
  const titre = dossier[0].parent?.title || '';
  return cite(titre, service.nom) && !/,| et |\/|&/.test(titre) ? dossier : nommes;
}

// ---------------------------------------------------------------- ports

const PORT = /^ports?(?![a-z])/;
const PRODUIT = /^(outil|produit|serveur|panneau|baas|courtier|moteur|ged|application|solution|logiciel|composant|service|worker|interface)s?$/;
const PARTIE = /^(composant|service|worker|interface|serveur)s?$/;

/** Numéros de port d'une cellule (« 137-138/UDP », « 8080 / 8443 »), avec leur protocole. */
export function lirePorts(t) {
  const brut = texte(t).replace(/\([^)]*\)/g, ' ').replace(/IP \d+/g, ' ');
  const ports = [...brut.matchAll(/(?<![\w.:$/-])(\d{1,5})(?:\s*(?:-|–|à)\s*(\d{1,5}))?(?![\w.:-])/g)]
    .map((m) => [+m[1], +(m[2] || m[1])])
    .filter(([a, b]) => a > 0 && b <= 65535 && a <= b);
  const proto = [/tcp/i.test(t) && 'TCP', /udp/i.test(t) && 'UDP'].filter(Boolean).join(' et ');
  return { ports, proto };
}

/** Ports trouvés dans les tableaux des articles, une ligne par port et par service. */
export function indexPorts(pages) {
  const out = new Map();
  for (const p of pages) {
    if (!utile(p)) continue;
    for (const t of tableaux(p.body)) {
      const tetes = t.tetes.map((h) => simple(texte(h)));
      const c = tetes.findIndex((h) => PORT.test(h));
      if (c < 0) continue;
      const iProto = tetes.findIndex((h) => h.startsWith('protocole'));
      const iNom = tetes.findIndex((h, i) => i !== c && PRODUIT.test(h));
      for (const l of t.lignes) {
        const { ports, proto } = lirePorts(l[c] || '');
        if (!ports.length) continue;
        const dossier = p.parent?.title || p.title;
        const nom = iNom >= 0 ? texte(l[iNom] || '') : '';
        const partie = iNom >= 0 && PARTIE.test(tetes[iNom]);
        const service = nom && !partie ? nom : /[,&]| et /.test(dossier) && !/aide-m/i.test(p.title) ? p.title.replace(/ ?[:(—].*$/, '') : dossier;
        const reste = l.filter((_, i) => i !== c && i !== iProto && !(i === iNom && !partie)).map(texte).filter(Boolean).join(', ');
        const protos = [iProto >= 0 ? lirePorts(l[iProto] || '').proto : '', proto].find(Boolean) || '';
        // Le même tableau figure souvent dans la présentation et dans l'aide-mémoire.
        const cle = `${service}|${ports}|${protos}`;
        const ligne = { ports, texte: texte(l[c]), proto: protos, service, usage: reste || t.section, path: p.path };
        const deja = out.get(cle);
        if (!deja || ligne.usage.length > deja.usage.length) out.set(cle, ligne);
      }
    }
  }
  return [...out.values()].sort((a, b) => a.ports[0][0] - b.ports[0][0] || a.service.localeCompare(b.service, 'fr'));
}

/** Recherche par numéro (« 8080 ») ou par mots (« zabbix agent »). */
export function chercherPorts(index, q) {
  const mots = simple(q).split(/[\s,;]+/).filter(Boolean);
  return index.filter((l) => {
    const t = simple(`${l.service} ${l.usage} ${l.proto} ${l.texte}`);
    return mots.every((m) => (/^\d+$/.test(m) ? l.ports.some(([a, b]) => +m >= a && +m <= b) : t.includes(m)));
  });
}

// ---------------------------------------------------------------- conseils et comparaisons

const BESOIN = /^(besoin|situation|contexte|on veut mesurer)/;

/** Lignes « Besoin | Outil » des articles : { besoin, conseil, section, path }. */
export function conseils(pages) {
  const out = [];
  for (const p of pages) {
    if (!utile(p)) continue;
    for (const t of tableaux(p.body)) {
      if (t.tetes.length !== 2 || !BESOIN.test(simple(texte(t.tetes[0]))) || !/choi|compar|alternat|lequel|quand|quel|critere/.test(simple(t.section))) continue;
      for (const l of t.lignes) if (l[1]) out.push({ besoin: texte(l[0]), conseil: texte(l[1]), section: t.section, path: p.path });
    }
  }
  return out;
}

const FACILE = /\b(simples?|simplicite|faciles?|legers?|legeres?|un seul binaire|binaire unique|en un binaire|tout-en-un|minimalistes?|sans configuration|quelques minutes|prete? a l emploi|cle en main|sans (serveur|base) |rapide a (installer|mettre))/;
const PETIT = /\b(petite?s?|pme|tpe|equipe|familial\w*|domicile|maison|homelab|legere?s?|modestes?|seul serveur)\b/;
const GRAND = /\b(grande?s? (parc|infrastructure|echelle|environnement|entreprise|deploiement|volume)s?|milliers|millions|cluster|haute disponibilite|multi-?sites?|en entreprise|geo-?replication)\b/;

/** Première phrase d'un texte qui répond au motif, pour citer l'article. */
function phrase(body, motif) {
  const prose = body.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').split('\n').filter((l) => !/^\s*(\||#|!|<!--|>?\s*\[!)/.test(l)).map((l) => texte(l.replace(/^\s*(?:[-*>]|\d+\.)\s+/, '')));
  for (const l of prose) for (const s of l.split(/(?<=[.!?;])\s+/)) if (s.length > 25 && s.length < 260 && motif.test(simple(s))) return s;
  return '';
}

/** Ce que l'on cite de chaque fiche dans le comparateur. */
const DITS = {
  Licence: /\b(licences? (libre|agpl|gpl|lgpl|mit|bsd|apache|mpl|sspl|bsl|elastic|commerciale|proprietaire|gratuite)|(agpl|gpl|lgpl)v?\d?|apache 2|open source|logiciel libre)/,
  'Mise en route': FACILE,
  Données: /\b(postgresql|mariadb|mysql|sqlite|mongodb|base de donnees|rrd|influxdb|elasticsearch|stockage)\b/,
  Taille: new RegExp(`${GRAND.source}|${PETIT.source}`),
  Limites: /\b(ne (gere|convient|permet|propose|fournit|supporte|prend) (pas|plus)|n est plus maintenu|abandonne|payant|reserve[es]* a)/,
};

/** Comparaison de services : faits de chaque fiche, tableaux qui en citent au moins deux, conseils qui en citent un. */
export function comparer(services, pages, ports, avis) {
  const fiches = services.map((s) => {
    const siennes = pagesDe(s, pages);
    const chemins = new Set(siennes.map((p) => p.path));
    const siens = [...new Map(ports.filter((l) => chemins.has(l.path) && (cite(l.service, s.nom) || siennes.length > 0 && !services.some((x) => x !== s && cite(l.service, x.nom)))).map((l) => [l.texte, l])).values()];
    const prose = siennes.map((p) => p.body).join('\n\n');
    const dit = Object.fromEntries(Object.entries(DITS).map(([k, motif]) => [k, phrase(prose, motif)]).filter(([, x]) => x));
    const premiere = siennes[0];
    const description = !premiere ? '' : premiere.parent && cite(premiere.parent.title, s.nom) && !/[,&]| et /.test(premiere.parent.title) ? premiere.parent.description : premiere.description;
    return { service: s, pages: siennes, ports: siens, dit, description, verifiee: siennes.map((p) => p.fm?.version_testee).find(Boolean) || '', compose: siennes.some((p) => /^services:/m.test(p.body)) };
  });
  const criteres = [];
  for (const p of pages) {
    if (!utile(p)) continue;
    if (services.filter((s) => cite(p.body, s.nom)).length < 2) continue;
    for (const t of tableaux(p.body)) {
      const colonnes = services.map((s) => t.tetes.findIndex((h, i) => i > 0 && cite(texte(h), s.nom)));
      if (colonnes.filter((c) => c > 0).length > 1 && new Set(colonnes.filter((c) => c > 0)).size > 1) {
        for (const l of t.lignes) criteres.push({ critere: texte(l[0]), valeurs: colonnes.map((c) => (c > 0 ? texte(l[c] || '') : '')), path: p.path });
        continue;
      }
      const lignes = services.map((s) => t.lignes.findIndex((l) => cite(texte(l[0]), s.nom)));
      if (lignes.filter((x) => x >= 0).length > 1 && new Set(lignes.filter((x) => x >= 0)).size > 1 && t.tetes.length > 1)
        t.tetes.slice(1).forEach((h, i) => criteres.push({ critere: texte(h), valeurs: lignes.map((x) => (x >= 0 ? texte(t.lignes[x][i + 1] || '') : '')), path: p.path }));
    }
  }
  const vus = new Set();
  return {
    fiches,
    criteres: criteres.filter((c) => c.critere && c.valeurs.filter(Boolean).length > 1 && !vus.has(simple(c.critere) + c.valeurs) && vus.add(simple(c.critere) + c.valeurs)).slice(0, 40),
    avis: services.map((s) => avis.filter((a) => cite(a.conseil, s.nom)).slice(0, 6)),
  };
}

const VIDES = new Set('avec pour dans sans une des les aux par sur plus peu pas mes mon son ses nos que qui quelle quel quels quoi cette ces ai avons je nous il faut veux voudrais prendre choisir solution solutions outil outils logiciel besoin temps postes poste serveurs serveur utilisateurs machines ordinateurs entreprise petite petit grande grand simple gestion equipe rapidement vite personne pc'.split(' '));
const racine = (m) => m.replace(/[sx]$/, '');
export const motsUtiles = (q) => [...new Set(simple(q).split(/[^a-z0-9+#.]+/).filter((m) => m.length > 2 && !VIDES.has(m) && !VIDES.has(racine(m)) && !/^\d+$/.test(m)).map(racine))];

/**
 * Aide au choix. `besoin` : phrase libre ; `postes` : nombre ; `presse` : peu de temps ; `systeme` : « linux », « windows » ou vide.
 * Chaque proposition est justifiée par une phrase de l'article.
 */
export function conseiller({ besoin, postes, presse, systeme }, catalogue, pages, avis) {
  const mots = motsUtiles(besoin);
  if (!mots.length) return { mots, avis: [], services: [] };
  const n = postes || +(/(\d+)\s*(postes|machines|serveurs|utilisateurs|ordinateurs|personnes|pc)/.exec(simple(besoin))?.[1] || 0);
  const vite = presse || /peu de temps|vite|rapidement|simple/.test(simple(besoin));
  const compter = (t) => {
    const s = simple(t).split(/[^a-z0-9+#.]+/).map(racine);
    return mots.filter((m) => s.some((x) => x === m || (m.length > 5 && x.startsWith(m)))).length;
  };
  const taille = !n ? null : n <= 100 ? PETIT : n >= 1000 ? GRAND : null;
  const services = [];
  for (const s of catalogue) {
    const surNom = compter(`${s.nom} ${s.role}`);
    if (!surNom) continue;
    if (systeme && !simple(s.plateformes || '').includes(systeme)) continue;
    const siennes = pagesDe(s, pages);
    if (!siennes.length) continue;
    const page = siennes[0];
    const nomme = siennes.length > 1 && siennes.length === page.parent?.children?.filter((c) => c.type === 'page').length && !cite(page.parent.title, s.nom);
    const intro = nomme ? '' : `${page.description}\n${page.parent && !/[,]| et /.test(page.parent.title) ? page.parent.description : ''}\n${page.body.slice(0, 5000)}`;
    const raisons = [];
    let points = (surNom / mots.length) * 10;
    const ajouter = (genre, motif, p) => {
      const q = phrase(intro, motif);
      if (!q) return;
      points += p;
      if (!raisons.some((r) => r.phrase === q)) raisons.push({ genre, phrase: q });
    };
    if (vite) ajouter('Mise en route', FACILE, 4);
    if (taille) ajouter('Taille', taille, 3);
    const lui = avis.filter((a) => cite(a.conseil, s.nom) && compter(a.besoin));
    points += Math.min(lui.length, 2) * 2;
    if (siennes.some((p) => /^services:/m.test(p.body))) {
      if (vite) points += 1;
      raisons.push({ genre: 'Essai', phrase: 'Un fichier Docker Compose est prêt dans l’article.' });
    }
    services.push({ service: s, page, points, raisons });
  }
  const lignes = avis.map((a) => {
    const juste = compter(`${a.besoin} ${a.conseil}`) * 2 + compter(a.path.replace(/[-/.]/g, ' '));
    return { ...a, points: juste / mots.length < 1 ? 0 : juste + (vite && FACILE.test(simple(a.besoin)) ? 1 : 0) + (taille?.test(simple(a.besoin)) ? 1 : 0) };
  });
  return {
    mots, postes: n, presse: vite,
    avis: lignes.filter((a) => a.points).sort((a, b) => b.points - a.points).slice(0, 6),
    services: services.sort((a, b) => b.points - a.points).slice(0, 8),
  };
}

// ---------------------------------------------------------------- Docker Compose

/** Limite les ports publiés à la machine elle-même : "8080:80" devient "127.0.0.1:8080:80". */
export function fermerPorts(yaml) {
  let zone = -1;
  return yaml.split('\n').map((l) => {
    const cle = /^(\s*)ports:\s*(\[.*\])?\s*(#.*)?$/.exec(l);
    if (cle) {
      zone = cle[2] ? -1 : cle[1].length;
      return cle[2] ? l.replace(/(["'])(\d[\d-]*:\d[\d-]*(?:\/\w+)?)\1/g, '$1127.0.0.1:$2$1') : l;
    }
    if (zone >= 0 && l.trim()) {
      const e = /^(\s*)-\s*(["']?)(\d[\d-]*:\d[\d-]*(?:\/\w+)?)\2(\s*(?:#.*)?)$/.exec(l);
      if (e && e[1].length >= zone) return `${e[1]}- "127.0.0.1:${e[3]}"${e[4]}`;
      if (/^(\s*)/.exec(l)[1].length <= zone && !/^\s*-/.test(l)) zone = -1;
    }
    return l;
  }).join('\n');
}

/** Fichiers Compose complets des articles. `aRemplir` : il reste une valeur à choisir avant de lancer. */
export function fichiersCompose(pages) {
  const out = [];
  for (const p of pages) {
    if (!utile(p)) continue;
    let section = '';
    for (const m of p.body.matchAll(/^#{2,6}\s+(.+)$|^```ya?ml([^\n]*)\n([\s\S]*?)^```/gm)) {
      if (m[1]) section = texte(m[1]);
      else if (/^services:\n(\s*#.*\n)*\s+[\w.-]+:/m.test(m[3]) && /^\s+image:/m.test(m[3])) {
        const code = m[3].trimEnd();
        out.push({
          path: p.path, titre: p.title, section, code,
          images: [...new Set([...code.matchAll(/^\s+image:\s*["']?([^\s"'#]+)/gm)].map((x) => x[1]))],
          aRemplir: /<[a-zé][^>\n]*>|…|changez|à changer|a-changer|changeme|change-?me/i.test(code),
        });
      }
    }
  }
  return out;
}

export { cellules, simple, tableaux, texte };
