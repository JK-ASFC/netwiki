# NetWiki — consignes pour les agents IA

Wiki technique français (articles Markdown dans `content/`) et son application (Electron, mobile, web). Ces règles valent pour tout agent : autopilote local, workflow « Agent IA », sessions Claude Code. Méthode complète de rédaction : `docs/catalogue/METHODE.md`.

## Avant d'écrire

1. **Le service existe-t-il déjà ?** `node scripts/doublons.mjs --cherche "nom du service"`. S'il existe, enrichir sa fiche ; ne jamais créer une deuxième fiche ailleurs.
2. **Ne rien écrire de mémoire.** Chaque commande, option, module ou chemin vient de l'aide de l'outil, de sa page de manuel ou de sa documentation officielle. Une information non vérifiable n'est pas écrite.

## Périmètre

- Une tâche de rédaction ne modifie que `content/` et `docs/catalogue/`. Le code (`src/`, `scripts/`, `main*`), le `README.md` et les workflows ne changent que si JK-ASFC le demande explicitement.
- Une proposition = un sujet. Relire le fichier entier avant de le modifier : ne pas ajouter une section qui existe déjà.
- Ne pas mettre de titre `# …` dans le corps d'un article : le titre vient de l'en-tête (`title`).
- Fichiers générés, à ne pas modifier à la main : `docs/catalogue/SUIVI.md`, `CAPTURES.md`, `commandes-options.json`, `content/27-commandes/`, `content/05-web/02-apache/10-…13-`, `content/05-web/03-nginx/10-…13-`.

## Fiabilité affichée

Après une vraie vérification seulement, renseigner dans l'en-tête de l'article :

```yaml
verifie: 2026-12-22          # date du contrôle
version_testee: CrowdSec 1.8.3
source: https://docs.exemple.org/reference
```

Ne pas mettre `verifie` parce que le texte « semble juste ».

## Avant de proposer

```bash
node scripts/commandes.mjs <articles modifiés>   # options inconnues = à corriger ou à justifier
node scripts/doublons.mjs --depuis origin/main
npm test
npm run validate                                 # « Aucun problème détecté. »
```

Une option juste mais absente de la référence se justifie dans `docs/catalogue/commandes-exceptions.json`, avec sa source.

## Commits et demandes de fusion

- Titre : une phrase française qui décrit le changement (« Contenu : enrichir la fiche Kea »). Texte brut : pas de ```` ``` ````, pas de guillemets autour, pas de phrase d'assistant.
- Ne jamais fusionner, approuver ou forcer un push. JK-ASFC relit et décide.
