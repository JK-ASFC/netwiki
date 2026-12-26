// Outils d'un article : valeurs à remplir une fois, script de toutes les commandes, étapes à cocher.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { icon } from '../icons.js';
import { $, $$, esc, modal, toast } from '../ui.js';
import { crumbText, store } from '../store.js';
import { actions, state } from '../state.js';
import { assemblerScript, blocsCommandes, estPowerShell, risques } from '../commandes.js';
import { detecterValeurs, remplacerValeurs } from '../valeurs.js';
import { adaptation } from '../exemples.js';
import { blocCode, wireContent } from '../markdown.js';

const adapterGeneral = (t) => {
  const f = adaptation(state.settings.exemples);
  return f ? f(t) : t;
};
const valeurs = (page) => detecterValeurs(adapterGeneral(page.body));

export function outilsArticleHtml(page) {
  const nv = valeurs(page).length;
  const blocs = blocsCommandes(page.body).length;
  const remplies = Object.keys(state.settings.valeurs?.[page.path] || {}).length;
  return `<div class="art-outils">
    ${nv ? `<button class="btn sm ${remplies ? 'actif' : ''}" data-act="valeurs">${icon('replace', 15)}Mes valeurs${remplies ? ` (${remplies})` : ''}</button>` : ''}
    ${blocs ? `<button class="btn sm" data-act="intervention">${icon('maximize', 15)}Mode intervention</button>` : ''}
    ${blocs > 1 ? `<button class="btn sm" data-act="script">${icon('scroll-text', 15)}Tout en un script</button>` : ''}</div>`;
}

/** Garde une entrée par article dans les réglages, en retirant les plus anciennes au-delà de 200. */
function garder(cle, path, valeur) {
  const tout = { ...state.settings[cle] };
  delete tout[path];
  if (valeur && Object.keys(valeur).length) tout[path] = valeur;
  actions.saveSettings({ [cle]: Object.fromEntries(Object.entries(tout).slice(-200)) });
}

actions.valeursPage = async (page) => {
  const liste = valeurs(page);
  const deja = state.settings.valeurs?.[page.path] || {};
  const r = await modal({
    title: 'Mes valeurs pour cet article',
    width: 560,
    body: `<p class="hint">Remplissez une fois : toutes les commandes de la page changent. L’article n’est pas modifié et rien n’est envoyé.</p>
      ${liste.map((v, i) => `<div class="field"><label for="va-${i}">${esc(v.genre)} : <code>${esc(v.valeur)}</code> <span class="hint">${v.nombre} fois</span></label>
        <input class="input" id="va-${i}" data-i="${i}" value="${esc(deja[v.valeur] || '')}" placeholder="${esc(v.valeur)}" spellcheck="false" autocapitalize="off" autocomplete="off"></div>`).join('')}`,
    actions: [
      { label: 'Remettre les exemples', kind: 'ghost', value: () => ({}) },
      { label: 'Appliquer', kind: 'primary', value: (b) => Object.fromEntries($$('input[data-i]', b).map((x) => [liste[x.dataset.i].valeur, x.value.trim()]).filter(([k, v]) => v && v !== k)) },
    ],
  });
  if (!r) return;
  garder('valeurs', page.path, r);
  actions.rerender();
  const n = Object.keys(r).length;
  toast(n ? `${n} valeur(s) appliquée(s) à la page` : 'Exemples d’origine remis', 'info');
};

actions.scriptPage = async (page) => {
  const perso = remplacerValeurs(state.settings.valeurs?.[page.path]);
  const blocs = blocsCommandes(page.body).map((b) => ({ ...b, code: (perso || ((t) => t))(adapterGeneral(b.code)) }));
  const familles = [['Linux, macOS', blocs.filter((b) => !estPowerShell(b.lang))], ['PowerShell', blocs.filter((b) => estPowerShell(b.lang))]].filter(([, l]) => l.length);
  let famille = 0;
  await modal({
    title: 'Toutes les commandes en un script',
    width: 820,
    body: `<p class="hint">Un article propose souvent plusieurs façons d’installer. Ne gardez que les parties qui vous concernent, puis relisez le script.</p>
      ${familles.length > 1 ? `<div class="segmented sc-familles">${familles.map(([n], i) => `<button type="button" data-f="${i}">${esc(n)}</button>`).join('')}</div>` : ''}
      <div class="sc-choix"></div><div class="sc-apercu"></div>`,
    onMount: (b) => {
      const apercu = () => {
        const garde = new Set($$('.sc-choix input:checked', b).map((x) => +x.value));
        const liste = familles[famille][1].filter((_, i) => garde.has(i));
        const ps = famille === 1 || estPowerShell(familles[famille][1][0].lang);
        const zone = $('.sc-apercu', b);
        zone.innerHTML = liste.length ? blocCode(assemblerScript(page.title, liste, ps, crumbText(page)), ps ? 'powershell' : 'bash') : '<p class="hint">Cochez au moins une partie.</p>';
        wireContent(zone);
      };
      const choisir = (f) => {
        famille = f;
        $$('.sc-familles button', b).forEach((x, i) => x.classList.toggle('on', i === f));
        $('.sc-choix', b).innerHTML = familles[f][1].map((x, i) => {
          const danger = risques(x.code, x.lang).length > 0;
          return `<label class="ot-case"><input type="checkbox" value="${i}" ${danger ? '' : 'checked'}><span>${esc([x.section, x.titre].filter(Boolean).join(' : ') || `Partie ${i + 1}`)}${danger ? ' <b class="sc-danger">à risque</b>' : ''}</span></label>`;
        }).join('');
        apercu();
      };
      $('.sc-choix', b).addEventListener('change', apercu);
      $$('.sc-familles button', b).forEach((x) => (x.onclick = () => choisir(+x.dataset.f)));
      choisir(0);
    },
  });
};

// ---------------------------------------------------------------- étapes à cocher

const cleEtape = (li) => {
  let h = 5381;
  for (const c of li.textContent.replace(/\s+/g, ' ').trim()) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
};

/**
 * Cases à cocher des listes « - [ ] » et des procédures numérotées (à partir de trois étapes).
 * État gardé par article : { suivi: [numéros des listes suivies], faites: { clé: 1 }, total }.
 */
export function brancherEtapes(body, page) {
  const lire = () => state.settings.etapes?.[page.path] || { suivi: [], faites: {}, total: 0 };
  const taches = [...body.querySelectorAll('li > input[type=checkbox], li > p > input[type=checkbox]')];
  const listes = [...body.querySelectorAll('.md > ol')].filter((ol) => ol.children.length >= 3 && !ol.querySelector('input[type=checkbox]'));
  if (!taches.length && !listes.length) return;
  const cases = [];
  // Deux étapes au texte identique restent distinctes.
  const vues = new Map();
  const cle = (li) => {
    const k = cleEtape(li);
    const n = vues.get(k) || 0;
    vues.set(k, n + 1);
    return n ? `${k}-${n}` : k;
  };
  const enregistrer = (suivi) => {
    const faites = Object.fromEntries(cases.filter((c) => c.el.checked).map((c) => [c.cle, 1]));
    garder('etapes', page.path, Object.keys(faites).length || suivi.length ? { suivi, faites, total: cases.length } : null);
  };
  const bilan = (liste) => {
    const siennes = cases.filter((c) => c.liste === liste);
    const n = siennes.filter((c) => c.el.checked).length;
    const suivante = siennes.find((c) => !c.el.checked);
    siennes.forEach((c) => c.li.classList.toggle('etape-courante', c === suivante));
    const barre = liste.previousElementSibling;
    if (barre?.classList.contains('etapes')) $('span', barre).textContent = n === siennes.length ? 'Terminé' : `Étape ${siennes.indexOf(suivante) + 1} sur ${siennes.length}`;
  };
  const ajouter = (el, li, liste) => {
    const c = { el, li, liste, cle: cle(li) };
    el.disabled = false;
    el.checked = !!lire().faites[c.cle] || el.hasAttribute('checked');
    el.setAttribute('aria-label', li.textContent.trim().slice(0, 80));
    li.classList.toggle('etape-faite', el.checked);
    el.onchange = () => {
      li.classList.toggle('etape-faite', el.checked);
      bilan(liste);
      enregistrer(lire().suivi);
    };
    cases.push(c);
  };
  taches.forEach((t) => ajouter(t, t.closest('li'), t.closest('ul, ol')));
  new Set(taches.map((t) => t.closest('ul, ol'))).forEach(bilan);
  const suivre = (ol) => {
    ol.classList.add('suivie');
    [...ol.children].forEach((li) => {
      const el = Object.assign(document.createElement('input'), { type: 'checkbox', className: 'etape-case' });
      ajouter(el, li, ol);
      li.prepend(el);
    });
    bilan(ol);
  };
  listes.forEach((ol, i) => {
    const barre = document.createElement('div');
    barre.className = 'etapes';
    const suivie = lire().suivi.includes(i);
    barre.innerHTML = suivie
      ? `<span></span><button type="button" class="btn sm ghost">${icon('rotate-ccw', 14)}Arrêter le suivi</button>`
      : `<button type="button" class="btn sm ghost">${icon('list-checks', 14)}Cocher les étapes</button>`;
    ol.before(barre);
    if (suivie) suivre(ol);
    $('button', barre).onclick = () => {
      const e = lire();
      if (suivie) cases.filter((c) => c.liste === ol).forEach((c) => (c.el.checked = false));
      const suivi = suivie ? e.suivi.filter((x) => x !== i) : [...e.suivi, i];
      enregistrer(suivi);
      actions.rerender();
    };
  });
}

/** Articles dont une procédure est commencée et pas finie, les derniers d'abord. */
export function proceduresEnCours() {
  return Object.entries(state.settings.etapes || {})
    .map(([p, e]) => ({ page: store.pages.get(p), faites: Object.keys(e.faites || {}).length, total: e.total }))
    .filter((x) => x.page && x.total && x.faites < x.total)
    .reverse()
    .slice(0, 5);
}
