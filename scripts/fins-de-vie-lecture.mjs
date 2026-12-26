// Lecture de l'en-tête d'une fiche produit d'endoflife.date (YAML simple, sans dépendance).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const valeur = (v) => {
  const t = v.replace(/^(?!["']).*?\s+#.*$/, (x) => x.replace(/\s+#.*$/, '')).trim();
  const g = /^"(.*)"(\s+#.*)?$|^'(.*)'(\s+#.*)?$/.exec(t);
  return g ? g[1] ?? g[3] : t;
};
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : v === 'true' ? true : v === 'false' ? false : null);
const https = (u) => (/^https:\/\/[^\s"'<>{}]+$/.test(u || '') ? u : '');

/** { titre, politique, cycles: [{ c, s, f, e, l, v, d, n }] } : cycle, sortie, fin, fin étendue, LTS, version, sa date, notes. */
export function lireProduit(texte) {
  const entete = /^---\n([\s\S]*?)\n---/.exec(texte)?.[1] || '';
  const racine = {};
  const cycles = [];
  let dans = false;
  for (const l of entete.split('\n')) {
    const haut = /^(\w+):\s*(.*)$/.exec(l);
    if (haut) {
      dans = haut[1] === 'releases';
      if (haut[2]) racine[haut[1]] = valeur(haut[2]);
      continue;
    }
    if (!dans) continue;
    const debut = /^\s*-\s+(\w+):\s*(.*)$/.exec(l);
    const suite = /^\s+(\w+):\s*(.*)$/.exec(l);
    if (debut) cycles.push({ [debut[1]]: valeur(debut[2]) });
    else if (suite && cycles.length) cycles.at(-1)[suite[1]] ??= valeur(suite[2]);
  }
  const notes = (r) => {
    if (r.link === 'null') return '';
    const u = (r.link || racine.changelogTemplate || '')
      .replaceAll('__RELEASE_CYCLE__', r.releaseCycle)
      .replaceAll('__LATEST__', r.latest || '')
      .replaceAll('__CODENAME__', (r.codename || '').toLowerCase())
      .replaceAll('__LATEST_RELEASE_DATE__', r.latestReleaseDate || '');
    return /__|\{\{/.test(u) ? '' : https(u);
  };
  return {
    titre: racine.title || '',
    ...(https(racine.releasePolicyLink) ? { politique: racine.releasePolicyLink } : {}),
    cycles: cycles.filter((r) => r.releaseCycle).map((r) => {
      const o = { c: r.releaseCycle, s: date(r.releaseDate), f: date(r.eol), e: date(r.eoes), l: r.lts && r.lts !== 'false' ? 1 : null, v: r.latest || null, d: date(r.latestReleaseDate), n: notes(r) || null };
      return Object.fromEntries(Object.entries(o).filter(([, x]) => x !== null));
    }),
  };
}
