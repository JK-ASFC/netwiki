// Exemples personnalisés : remplace le domaine et le réseau d'exemple du wiki par ceux de l'utilisateur, à l'affichage
// (et donc à la copie). Les fichiers des articles ne sont jamais modifiés.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const DOMAINE = /^(?=.{1,190}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;

/** Domaine saisi → domaine normalisé, '' si vide, null si invalide. */
export function lireDomaine(v) {
  const s = String(v || '').trim().toLowerCase().replace(/^\.|\.$/g, '');
  return s === '' ? '' : DOMAINE.test(s) ? s : null;
}

/** Réseau saisi (« 172.20 », « 172.20.0.0/16 », « 192.168.x.x ») → deux premiers octets, '' si vide, null si invalide. */
export function lireReseau(v) {
  const s = String(v || '').trim();
  if (s === '') return '';
  const m = /^(\d{1,3})\.(\d{1,3})(?:\.(?:\d{1,3}|x)){0,2}\.?(?:\/\d{1,2})?$/i.exec(s);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 223 || Number(m[2]) > 255) return null;
  return `${Number(m[1])}.${Number(m[2])}`;
}

const dc = (d) => d.split('.').map((x) => `dc=${x}`).join(',');

/** Fonction de remplacement pour ces réglages, ou null si rien n'est personnalisé. `r` : { interne, public, reseau }. */
export function creerAdaptation(r) {
  const interne = lireDomaine(r?.interne) || '';
  const pub = lireDomaine(r?.public) || '';
  const reseau = lireReseau(r?.reseau) || '';
  if (!interne && !pub && !reseau) return null;
  const etapes = [];
  if (interne || pub) {
    // Une seule passe : « corp.exemple.fr » d'abord, pour ne pas remplacer deux fois.
    etapes.push((t) => t.replace(/\b(corp\.)?exemple\.fr(?![\w-]|\.\w)/gi, (m, c) => {
      const d = c ? interne : pub;
      return !d ? m : m === m.toUpperCase() ? d.toUpperCase() : d;
    }));
    etapes.push((t) => t.replace(/\b(dc=corp,\s*)?dc=exemple,\s*dc=fr\b/gi, (m, c) => {
      const d = c ? interne : pub;
      return !d ? m : /^DC=/.test(m) ? dc(d).replace(/dc=/g, 'DC=') : dc(d);
    }));
  }
  if (reseau) {
    const [a, b] = reseau.split('.');
    const octet = (x) => Number(x) <= 255;
    etapes.push((t) => t
      .replace(/(?<![\d.])10\.0\.(\d{1,3})\.(\d{1,3})(?!\.?\d)(\/\d+)?/g, (m, x, y, masque) => {
        // 10.0.0.0/8 désigne tout l'espace privé, pas le réseau d'exemple.
        if (!octet(x) || !octet(y) || (masque && Number(masque.slice(1)) < 16)) return m;
        return `${a}.${b}.${x}.${y}${masque || ''}`;
      })
      .replace(/\b((?:\d{1,3}\.)?)0\.10\.in-addr\.arpa\b/gi, (m, x) => `${x}${b}.${a}.in-addr.arpa`));
  }
  return (texte) => etapes.reduce((t, f) => f(t), String(texte));
}

let cle = null;
let courante = null;
/** Adaptation correspondant aux réglages actuels (recalculée seulement s'ils changent). */
export function adaptation(reglages) {
  const k = JSON.stringify(reglages || null);
  if (k !== cle) {
    cle = k;
    courante = creerAdaptation(reglages);
  }
  return courante;
}
