// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { chercher } from './regex.js';

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ lignes: chercher(data.regex, data.options, data.texte) });
  } catch (err) {
    self.postMessage({ erreur: err.message });
  }
};
self.postMessage({ pret: true });
