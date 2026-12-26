// Carte des liens entre services : ce dont il dépend, ce qui dépend de lui, ce qui lui est lié.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { icon } from '../icons.js';
import { $, $$, esc } from '../ui.js';
import { iconOf, store, tintOf } from '../store.js';
import { actions, state } from '../state.js';
import { graphe, voisins } from '../savoir/liens.js';

let g = null;
export const invaliderLiens = () => (g = null);

const services = () => [...store.folders.values()].filter((f) => f.path.split('/').length === 2 && !f.path.startsWith('27-')).sort((a, b) => a.title.localeCompare(b.title, 'fr'));

export function rendreLiens(zone) {
  g ||= graphe([...store.pages.values()]);
  const liste = services();
  const parTitre = new Map(liste.map((f) => [f.title.toLowerCase(), f.path]));
  zone.innerHTML = `<datalist id="ln-liste">${liste.map((f) => `<option value="${esc(f.title)}"></option>`).join('')}</datalist>
    <div class="ot-champs"><div class="field large"><label for="ln-q">Service au centre</label><input class="input" id="ln-q" list="ln-liste" autocomplete="off" spellcheck="false" placeholder="Commencez à taper un nom"></div></div><div class="ot-resultat"></div>`;
  const champ = $('#ln-q', zone);
  const sortie = $('.ot-resultat', zone);
  const noeud = ({ id, raison }, extra = '') => {
    const f = store.folders.get(id);
    return f ? `<li><button type="button" data-centre="${esc(id)}" style="${tintOf(f) ? `--tint:${tintOf(f)}` : ''}">${icon(iconOf(f), 17)}<span><b>${esc(f.title)}</b>${raison ? `<small>${esc(raison)}</small>` : ''}</span>${extra}</button></li>` : '';
  };
  const tracer = () => {
    const carte = $('.ln-carte', sortie);
    const svg = carte && $('svg.ln-traits', carte);
    if (!svg) return;
    const c = carte.getBoundingClientRect();
    const m = $('.ln-centre', carte).getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${c.width} ${c.height}`);
    const trait = (el, gauche) => {
      const r = el.getBoundingClientRect();
      const [x1, x2] = gauche ? [r.right, m.left] : [m.right, r.left];
      const y1 = (gauche ? r.top + r.height / 2 : m.top + m.height / 2) - c.top;
      const y2 = (gauche ? m.top + m.height / 2 : r.top + r.height / 2) - c.top;
      const a = x1 - c.left;
      const b = x2 - c.left;
      return `<path d="M${a} ${y1}C${(a + b) / 2} ${y1} ${(a + b) / 2} ${y2} ${b} ${y2}"/>`;
    };
    svg.innerHTML = $$('.ln-gauche button', carte).map((e) => trait(e, true)).join('') + $$('.ln-droite button', carte).map((e) => trait(e, false)).join('');
  };
  const afficher = (id) => {
    const f = store.folders.get(id);
    if (!f) return;
    actions.saveSettings({ carte: id });
    champ.value = f.title;
    const v = voisins(g, id);
    const vide = (t) => `<li class="ln-vide">${t}</li>`;
    sortie.innerHTML = `<div class="ln-carte"><svg class="ln-traits" aria-hidden="true"></svg>
        <div class="ln-gauche"><h3>S’appuie sur</h3><ul>${v.dependDe.map((x) => noeud(x)).join('') || vide('Aucune dépendance écrite dans ses articles.')}</ul></div>
        <div class="ln-centre" style="${tintOf(f) ? `--tint:${tintOf(f)}` : ''}">${icon(iconOf(f), 30)}<b>${esc(f.title)}</b><p>${esc(f.description)}</p><a class="btn sm" data-folder="${esc(id)}">${icon('book-open', 14)}Ouvrir</a></div>
        <div class="ln-droite"><h3>Utilisé par</h3><ul>${v.utilisePar.map((x) => noeud(x)).join('') || vide('Aucun article ne dit en avoir besoin.')}</ul></div></div>
      ${v.lies.length ? `<h3>Cités ensemble</h3><ul class="ln-lies">${v.lies.slice(0, 24).map((x) => noeud(x, `<em>${x.n} lien${x.n > 1 ? 's' : ''}</em>`)).join('')}</ul>` : ''}
      <p class="ot-note">Dépendances relevées dans les phrases des articles (« nécessite », « prérequis »…) et dans les fichiers Docker Compose. La phrase citée est celle de l’article du service qui en a besoin.</p>`;
    tracer();
  };
  zone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-centre]');
    if (!b) return;
    afficher(b.dataset.centre);
    zone.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  champ.addEventListener('input', () => {
    const id = parTitre.get(champ.value.trim().toLowerCase());
    if (id) afficher(id);
  });
  champ.addEventListener('focus', () => champ.select());
  new ResizeObserver(tracer).observe(sortie);
  const depart = store.folders.has(state.settings.carte) ? state.settings.carte : '11-bases-de-donnees/02-postgresql';
  afficher(store.folders.has(depart) ? depart : liste[0]?.path);
}
