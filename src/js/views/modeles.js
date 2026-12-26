// Modèles de documents à imprimer ou à remplir, et recherches restées sans résultat.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { icon } from '../icons.js';
import { $, debounce, esc, formatDate, toast } from '../ui.js';
import { renderMarkdown } from '../markdown.js';
import { actions, state } from '../state.js';
import { ensureIndex, search } from '../search.js';
import { documentModele, modele, MODELES } from '../savoir/modeles.js';
import { ajouterRecherche, parDemande, retirerRecherche } from '../savoir/recherches.js';
import { imprimer, peutImprimer } from './terrain.js';

const jour = (d = new Date()) => d.toLocaleDateString('fr-FR');

export function rendreModeles(zone) {
  const garde = state.settings.modeles || {};
  const v = { id: modele(garde.id).id, organisation: garde.organisation || '', redacteur: garde.redacteur || '', date: jour() };
  zone.innerHTML = `<div class="ot-champs">
      <div class="field"><label for="mo-id">Modèle</label><select class="input" id="mo-id">${MODELES.map((m) => `<option value="${m.id}" ${m.id === v.id ? 'selected' : ''}>${esc(m.titre)}</option>`).join('')}</select></div>
      <div class="field"><label for="mo-organisation">Organisation ou site</label><input class="input" id="mo-organisation" maxlength="80" value="${esc(v.organisation)}" autocomplete="off"></div>
      <div class="field"><label for="mo-redacteur">Rédigé par</label><input class="input" id="mo-redacteur" maxlength="80" value="${esc(v.redacteur)}" autocomplete="off"></div>
      <div class="field"><label for="mo-date">Date</label><input class="input" id="mo-date" maxlength="30" value="${esc(v.date)}" autocomplete="off"></div>
    </div>
    <p class="ot-note" id="mo-desc"></p>
    <div class="mo-actions">${peutImprimer() ? `<button type="button" class="btn primary" data-mo="imprimer">${icon('printer', 16)}Imprimer</button>` : ''}
      <button type="button" class="btn" data-mo="remplir">${icon('file-pen-line', 16)}Remplir dans le wiki</button></div>
    <div class="mo-feuille md-hote"></div>`;
  const contenu = () => documentModele(modele(v.id), v);
  const afficher = () => {
    $('#mo-desc', zone).textContent = modele(v.id).desc;
    const { el } = renderMarkdown(contenu(), { path: 'modele.md' });
    $('.mo-feuille', zone).replaceChildren(Object.assign(document.createElement('h1'), { textContent: modele(v.id).titre }), el);
  };
  const garder = debounce(() => actions.saveSettings({ modeles: { id: v.id, organisation: v.organisation, redacteur: v.redacteur } }), 250);
  zone.addEventListener('input', (e) => {
    v[e.target.id.slice(3)] = e.target.value;
    garder();
    afficher();
  });
  zone.addEventListener('click', (e) => {
    const quoi = e.target.closest('[data-mo]')?.dataset.mo;
    if (quoi === 'imprimer') imprimer($('.mo-feuille', zone).innerHTML, 'imp-modele');
    if (quoi === 'remplir') {
      const m = modele(v.id);
      const titre = v.organisation ? `${m.titre} — ${v.organisation}` : m.titre;
      actions.navigate({ type: 'edit', path: null, draft: { isNew: true, folder: '', title: titre, fm: { title: titre, icon: m.icone }, body: contenu(), tags: [] } });
    }
  });
  afficher();
}

// ---------------------------------------------------------------- recherches sans résultat

const liste = () => state.settings.recherchesVides || [];
export function noterRecherche(q) {
  const l = ajouterRecherche(liste(), q);
  if (l !== liste()) actions.saveSettings({ recherchesVides: l });
}

export async function rendreRecherches(zone) {
  zone.innerHTML = '<p class="ot-note">Vérification…</p>';
  await ensureIndex();
  const afficher = () => {
    if (!zone.isConnected) return;
    const l = parDemande(liste());
    if (!l.length) return void (zone.innerHTML = '<p class="empty-hint">Aucune recherche sans résultat pour le moment. Quand une recherche ne trouve aucun article, elle est gardée ici, sur cet appareil.</p>');
    zone.innerHTML = `<p class="ot-note">Gardées sur cet appareil seulement. Les plus demandées sont en tête : ce sont les articles à écrire en premier.</p>
      <div class="mo-actions"><button type="button" class="btn sm" data-rv="copier">${icon('copy', 15)}Copier la liste</button><button type="button" class="btn sm ghost" data-rv="vider">${icon('trash-2', 15)}Tout effacer</button></div>
      <ul class="rv-liste">${l
        .map((r) => {
          const n = search(r.q, { strict: true, limit: 50 }).length;
          return `<li data-q="${esc(r.q)}"><div><b>${esc(r.q)}</b><small>${r.n > 1 ? `Cherché ${r.n} fois, la dernière le ${esc(formatDate(r.date))}` : `Cherché le ${esc(formatDate(r.date))}`}</small></div>
            ${n ? `<button type="button" class="btn sm" data-rv="ouvrir">${icon('circle-check', 15)}${n === 1 ? 'Un article depuis' : `${n >= 50 ? '50 articles ou plus' : `${n} articles`} depuis`}</button>` : `<button type="button" class="btn sm" data-rv="ecrire">${icon('pencil', 15)}Écrire l’article</button>`}
            <button type="button" class="icon-btn" data-rv="retirer" data-tip="Retirer de la liste" aria-label="Retirer « ${esc(r.q)} » de la liste">${icon('x', 16)}</button></li>`;
        })
        .join('')}</ul>`;
  };
  zone.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rv]');
    if (!b) return;
    const q = b.closest('li')?.dataset.q;
    if (b.dataset.rv === 'ouvrir') return actions.openPalette(q);
    if (b.dataset.rv === 'ecrire') return actions.navigate({ type: 'edit', path: null, draft: { isNew: true, folder: '', title: q, fm: { title: q }, body: '', tags: [] } });
    if (b.dataset.rv === 'copier') return navigator.clipboard.writeText(parDemande(liste()).map((r) => `${r.q}\t${r.n}`).join('\n')).then(() => toast('Liste copiée', 'info', 1500));
    actions.saveSettings({ recherchesVides: b.dataset.rv === 'vider' ? [] : retirerRecherche(liste(), q) });
    afficher();
  });
  afficher();
}
