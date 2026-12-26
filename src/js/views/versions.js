// Versions : alerte de fin de support, changements entre deux versions, comparaison d'un article avec son passé.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import catalogue from 'netwiki:catalogue';
import fins from 'netwiki:fins-de-vie';
import { icon } from '../icons.js';
import { $, esc, modal } from '../ui.js';
import { parseFrontmatter } from '../frontmatter.js';
import { renderMarkdown, wireContent } from '../markdown.js';
import { store } from '../store.js';
import { actions, api, state } from '../state.js';
import { pagesDe } from '../savoir/services.js';
import { cyclesEntre, differences, etatCycle, resserrer, sectionsVersions, sourceDe, versionsCitees } from '../savoir/versions.js';

const aujourdhui = () => new Date().toISOString().slice(0, 10);
const jour = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const quand = (f) => (typeof f === 'string' ? ` depuis le ${jour(f)}` : '');

/** Produits suivis par endoflife.date pour le service d'un article. */
const idsDe = (page) => [...new Set(catalogue.filter((s) => s.eol && fins.produits[s.eol] && page.path.startsWith(s.wiki + '/')).map((s) => s.eol))];

/** Alerte en tête d'article : versions citées qui ne sont plus maintenues, ou qui ne le seront bientôt plus. */
export function alerteVersions(page) {
  if (page.path.startsWith('27-')) return '';
  const j = aujourdhui();
  return versionsCitees(page, fins.produits, idsDe(page)).map(({ id, version, cycle }) => {
    const etat = etatCycle(cycle, j);
    if (etat !== 'finie' && etat !== 'bientot') return '';
    const p = fins.produits[id];
    const suivantes = p.cycles.filter((c) => etatCycle(c, j) === 'maintenue').slice(0, 3).map((c) => c.c).join(', ');
    return `<div class="alerte-version ${etat}" role="note">${icon('triangle-alert', 17)}<p><b>${esc(p.titre)} ${esc(version)}, cité ici, ${etat === 'finie' ? `n’est plus maintenu${quand(cycle.f)}` : `ne sera plus maintenu après le ${jour(cycle.f)}`}.</b>${suivantes ? ` Versions maintenues : ${esc(suivantes)}.` : ''}
      <a data-href="${esc(sourceDe(id))}">Source : endoflife.date</a>, relevé du ${esc(jour(fins.genere))}. <a data-version="${esc(id)}">Voir les changements</a></p></div>`;
  }).join('');
}

/** Pastille « Versions maintenues » de l'en-tête d'un article. */
export function pastilleVersions(page) {
  const ids = idsDe(page);
  if (ids.length !== 1) return '';
  const j = aujourdhui();
  const l = fins.produits[ids[0]].cycles.filter((c) => !/finie|inconnue/.test(etatCycle(c, j)));
  if (!l.length) return '';
  return `<a class="fiab" data-version="${esc(ids[0])}" data-tip="Versions encore maintenues, d’après endoflife.date (${esc(jour(fins.genere))})">${icon('calendar-clock', 14)}Maintenues : ${esc(l.slice(0, 4).map((c) => c.c).join(', '))}${l.length > 4 ? '…' : ''}</a>`;
}

let sections = null;
export const invaliderVersions = () => (sections = null);

export function rendreVersions(zone) {
  const j = aujourdhui();
  const liste = Object.entries(fins.produits).map(([id, p]) => ({ id, ...p })).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
  const reglage = state.settings.versions || {};
  const depart = fins.produits[reglage.id] ? reglage.id : 'postgresql';
  zone.innerHTML = `<div class="ot-champs">
      <div class="field"><label for="vs-id">Logiciel</label><select class="input" id="vs-id">${liste.map((p) => `<option value="${esc(p.id)}" ${p.id === depart ? 'selected' : ''}>${esc(p.titre)}</option>`).join('')}</select></div>
      <div class="field"><label for="vs-de">Version actuelle</label><select class="input" id="vs-de"></select></div>
      <div class="field"><label for="vs-a">Version visée</label><select class="input" id="vs-a"></select></div></div><div class="ot-resultat" aria-live="polite"></div>`;
  const [id, de, a] = ['#vs-id', '#vs-de', '#vs-a'].map((s) => $(s, zone));
  const sortie = $('.ot-resultat', zone);
  const remplir = (r = {}) => {
    const cycles = fins.produits[id.value].cycles.filter((c) => c.s);
    const opt = (v) => cycles.map((c) => `<option value="${esc(c.c)}" ${c.c === v ? 'selected' : ''}>${esc(c.c)}${etatCycle(c, j) === 'finie' ? ' (plus maintenue)' : c.l ? ' (LTS)' : ''}</option>`).join('');
    a.innerHTML = opt(cycles.some((c) => c.c === r.a) ? r.a : cycles[0]?.c);
    de.innerHTML = opt(cycles.some((c) => c.c === r.de) ? r.de : (cycles[Math.min(2, cycles.length - 1)] || {}).c);
  };
  const afficher = () => {
    actions.saveSettings({ versions: { id: id.value, de: de.value, a: a.value } });
    const p = fins.produits[id.value];
    const etapes = cyclesEntre(p, de.value, a.value);
    const noms = { finie: 'Plus maintenue', bientot: 'Fin proche', maintenue: 'Maintenue', inconnue: 'Fin non publiée' };
    const actuelle = p.cycles.find((c) => c.c === de.value);
    const e = etatCycle(actuelle, j);
    // Articles du service : leurs sections sur les montées de version.
    sections ||= sectionsVersions([...store.pages.values()].filter((x) => !/^27-|^05-web\/(02-apache|03-nginx)\/1\d-/.test(x.path)));
    const services = catalogue.filter((s) => s.eol === id.value);
    const chemins = new Set(services.flatMap((s) => pagesDe(s, [...store.pages.values()])).map((x) => x.path));
    const siennes = sections.filter((s) => chemins.has(s.path));
    sortie.innerHTML = `<p class="ot-phrase">${esc(p.titre)} ${esc(de.value)} ${e === 'finie' ? `n’est plus maintenue${quand(actuelle.f)}.` : typeof actuelle?.f === 'string' ? `est maintenue jusqu’au ${jour(actuelle.f)}.` : 'est maintenue.'}</p>
      ${etapes.length ? `<h3>De ${esc(de.value)} à ${esc(a.value)} : ${etapes.length} version${etapes.length > 1 ? 's' : ''} à lire</h3>
      <ol class="vs-etapes">${etapes.map((c) => `<li class="${etatCycle(c, j)}"><b>${esc(c.c)}</b><span>${c.s && typeof c.s === 'string' ? `Sortie le ${jour(c.s)}. ` : ''}${noms[etatCycle(c, j)]}${typeof c.f === 'string' ? ` : fin le ${jour(c.f)}` : ''}${c.v && c.v !== c.c ? `. Dernière : ${esc(c.v)}` : ''}</span>${c.n ? `<a class="btn sm" data-href="${esc(c.n)}">${icon('external-link', 14)}Notes officielles</a>` : ''}</li>`).join('')}</ol>` : '<p class="empty-hint">Choisissez deux versions différentes.</p>'}
      <h3>Ce qu’en disent les articles</h3>
      ${siennes.length ? siennes.map((s, i) => `<details class="vs-section" ${i === 0 ? 'open' : ''}><summary>${esc(s.titre)} <small>${esc(store.pages.get(s.path).title)}</small></summary><div data-md="${i}"></div><a class="btn sm" data-page="${esc(s.path)}">${icon('book-open', 14)}Ouvrir l’article</a></details>`).join('') : '<p class="empty-hint">Aucun article ne décrit de montée de version pour ce logiciel. Les notes officielles ci-dessus font foi.</p>'}
      <p class="ot-note">Dates et adresses des notes : <a data-href="${esc(sourceDe(id.value))}">endoflife.date</a>, relevé du ${esc(jour(fins.genere))}.${p.politique ? ` <a data-href="${esc(p.politique)}">Politique de support de l’éditeur</a>.` : ''} Les notes officielles s’ouvrent sur Internet.</p>`;
    siennes.forEach((s, i) => {
      const { el } = renderMarkdown(s.md, store.pages.get(s.path));
      $(`[data-md="${i}"]`, sortie).append(el);
    });
    wireContent(sortie);
  };
  id.onchange = () => {
    remplir();
    afficher();
  };
  de.onchange = a.onchange = afficher;
  remplir(reglage.id === id.value ? reglage : {});
  afficher();
}

// ---------------------------------------------------------------- versions précédentes d'un article

const corps = (raw) => {
  const { data, body } = parseFrontmatter(raw.replace(/\r\n/g, '\n'));
  return `${data.title ? `Titre : ${data.title}\n` : ''}${data.description ? `Description : ${data.description}\n` : ''}\n${body.trim()}\n`;
};

const ligneHtml = (x) => (x.saut ? `<div class="df-saut">${x.saut} ligne${x.saut > 1 ? 's' : ''} sans changement</div>` : `<div class="df-l ${x.t === '+' ? 'plus' : x.t === '-' ? 'moins' : ''}"><span aria-hidden="true">${x.t}</span>${x.t === ' ' ? '' : `<span class="sr">${x.t === '+' ? 'Ajouté : ' : 'Retiré : '}</span>`}${esc(x.l) || ' '}</div>`);

actions.comparerVersions = (page) =>
  modal({
    title: 'Comparer avec une version précédente',
    width: 900,
    body: `<p class="hint">Historique publié de « ${esc(page.title)} », lu sur GitHub. Seul le chemin de l’article est transmis.</p><div class="df-zone"><p>Chargement de l’historique…</p></div>`,
    onMount: async (b) => {
      const zone = $('.df-zone', b);
      const echec = (err) => (zone.innerHTML = `<p class="ot-alerte">${icon('triangle-alert', 16)}<span>Historique indisponible : ${esc(String(err?.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))} Il faut une connexion Internet.</span></p>`);
      try {
        const l = await api.versionsArticle(page.path);
        if (!l.length) return void (zone.innerHTML = '<p>Cet article n’a pas d’historique publié : il a été créé sur cet appareil ou vient d’être ajouté.</p>');
        const actuel = corps(`---\ntitle: ${JSON.stringify(page.title)}\ndescription: ${JSON.stringify(page.description)}\n---\n${page.body}`);
        zone.innerHTML = `<div class="field"><label for="df-v">Version à comparer avec l’article affiché</label><select class="input" id="df-v">${l.map((v, i) => `<option value="${i}">${esc(new Date(v.date).toLocaleDateString('fr-FR', { dateStyle: 'long' }))} : ${esc(v.titre)}</option>`).join('')}</select></div><div class="df" tabindex="0" aria-live="polite"></div>`;
        const df = $('.df', zone);
        let tour = 0;
        const voir = async (i) => {
          const n = ++tour;
          df.innerHTML = '<p>Chargement…</p>';
          try {
            const avant = corps(await api.articleA(page.path, l[i].sha));
            if (n !== tour) return;
            const d = differences(avant, actuel);
            const plus = d.filter((x) => x.t === '+').length;
            const moins = d.filter((x) => x.t === '-').length;
            df.innerHTML = plus + moins ? `<p><b>${plus}</b> ligne${plus > 1 ? 's' : ''} ajoutée${plus > 1 ? 's' : ''}, <b>${moins}</b> retirée${moins > 1 ? 's' : ''} depuis.</p>${resserrer(d).map(ligneHtml).join('')}` : '<p>Aucune différence avec l’article affiché.</p>';
            return plus + moins;
          } catch (err) {
            echec(err);
          }
        };
        const choix = $('#df-v', zone);
        choix.onchange = () => voir(+choix.value);
        // La version la plus récente est en général celle affichée : on montre alors la précédente.
        if ((await voir(0)) === 0 && l.length > 1) {
          choix.value = '1';
          await voir(1);
        }
      } catch (err) {
        echec(err);
      }
    },
  });

