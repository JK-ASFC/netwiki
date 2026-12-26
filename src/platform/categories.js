// Catégories du wiki présentes sur l'appareil (version web et mobile) : règles sans accès au réseau ni au stockage.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

/** Catégorie d'un chemin du wiki : son premier dossier, ou '' pour les pages d'accueil. */
export const categorieDe = (chemin) => (chemin.includes('/') ? chemin.slice(0, chemin.indexOf('/')) : '');

/** Garde seulement des identifiants connus, et jamais toutes les catégories à la fois. */
export function lireExclues(valeur, connues) {
  const ids = new Set(connues);
  const exclues = [...new Set(Array.isArray(valeur) ? valeur : [])].filter((c) => ids.has(c));
  return exclues.length < ids.size ? exclues : [];
}

/**
 * Filtre des chemins à afficher. Un article écrit ou modifié par l'utilisateur reste toujours visible, avec le titre
 * de ses dossiers, même dans une catégorie retirée.
 */
export function filtreVisible(exclues, chemins) {
  const retirees = new Set(exclues);
  if (!retirees.size) return () => true;
  const gardes = new Set();
  const miens = new Set(chemins);
  for (const p of miens) {
    if (!retirees.has(categorieDe(p))) continue;
    for (let d = p; d.includes('/'); ) {
      d = d.slice(0, d.lastIndexOf('/'));
      gardes.add(d);
    }
  }
  return (p) => !retirees.has(categorieDe(p)) || miens.has(p) || (p.endsWith('/_folder.json') && gardes.has(p.slice(0, p.lastIndexOf('/'))));
}

/** Changements entre deux choix : catégories à télécharger et à retirer. */
export function differences(avant, apres) {
  return { ajoutees: avant.filter((c) => !apres.includes(c)), retirees: apres.filter((c) => !avant.includes(c)) };
}
