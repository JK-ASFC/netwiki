// Choix des catégories gardées sur l'appareil (version web et mobile).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { $, $$, esc, modal, toast } from '../ui.js';
import { actions, api, state } from '../state.js';

const poids = (o) => (o >= 1e6 ? `${(o / 1e6).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(o / 1000))} Ko`);
const somme = (l) => l.reduce((n, c) => n + c.taille, 0);

export function resumeCategories(liste) {
  const gardees = liste.filter((c) => c.gardee);
  return gardees.length === liste.length
    ? `Toutes les catégories (${poids(somme(liste))} avec les images).`
    : `${gardees.length} catégories sur ${liste.length} (${poids(somme(gardees))} sur ${poids(somme(liste))}).`;
}

/** Ouvre le choix ; vrai si les catégories ont changé. */
export async function choisirCategories() {
  const liste = await api.categories.liste();
  // Dans l'application installée, les articles font partie du programme : les retirer n'en réduit pas la taille.
  const aide = state.info.hostedWeb
    ? 'Les catégories décochées sont retirées de ce navigateur et ne sont plus téléchargées. Les cocher de nouveau demande une connexion.'
    : 'Les catégories décochées ne sont plus affichées ni chargées en mémoire. Elles restent dans l’application installée, dont la taille ne change pas.';
  const lire = (b) => liste.map((c, i) => ({ ...c, gardee: $$('#cat-liste input', b)[i].checked }));
  const change = await modal({
    title: 'Catégories sur cet appareil',
    width: 520,
    body: `<p class="hint" style="margin-top:0">${aide} Vos propres articles restent toujours visibles.</p>
      <div class="row cat-tete"><b class="grow" id="cat-total"></b><button type="button" class="btn sm ghost" data-tout="1">Tout</button><button type="button" class="btn sm ghost" data-tout="">Rien</button></div>
      <div id="cat-liste">${liste
        .map((c) => `<label class="cat-ligne"><input type="checkbox" ${c.gardee ? 'checked' : ''}><span class="grow">${esc(c.titre)}</span><small>${c.articles} art. · ${poids(c.taille)}</small></label>`)
        .join('')}</div>`,
    actions: [
      { label: 'Annuler', kind: 'ghost', value: null },
      {
        label: 'Appliquer',
        kind: 'primary',
        value: async (b) => {
          const choix = lire(b);
          if (!choix.some((c) => c.gardee)) {
            toast('Gardez au moins une catégorie', 'error');
            return false;
          }
          const bouton = $('.btn.primary', b.parentElement);
          bouton.disabled = true;
          bouton.textContent = 'En cours…';
          try {
            return (await api.categories.choisir(choix.filter((c) => !c.gardee).map((c) => c.id))) || null;
          } catch (err) {
            const horsLigne = navigator.onLine === false || err instanceof TypeError;
            toast(horsLigne ? 'Connexion nécessaire pour télécharger une catégorie' : err.message, 'error', 5000);
            bouton.disabled = false;
            bouton.textContent = 'Appliquer';
            return false;
          }
        },
      },
    ],
    onMount: (b) => {
      const total = () => ($('#cat-total', b).textContent = resumeCategories(lire(b)));
      total();
      $('#cat-liste', b).onchange = total;
      $$('[data-tout]', b).forEach((x) => (x.onclick = () => {
        $$('#cat-liste input', b).forEach((c) => (c.checked = !!x.dataset.tout));
        total();
      }));
    },
  });
  if (!change) return false;
  await actions.reload(state.view.type !== 'edit');
  toast('Catégories mises à jour');
  return true;
}
