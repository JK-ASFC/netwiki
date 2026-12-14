---
title: "ancient_browser"
description: "Directive nginx ancient_browser (ngx_http_browser_module) — Si l'une des sous-chaînes indiquées figure dans le champ d'en-tête de requête User-Agent, le navigateur est considéré comme ancien. La chaîne spéciale « netscape4 » correspond à l'expression…"
tags: [nginx, directive, ngx_http_browser_module]
icon: settings-2
---

| Propriété | Valeur |
| --- | --- |
| **Syntaxe** | `ancient_browser string ...;` |
| **Valeur par défaut** | — |
| **Contexte** | `http`, `server`, `location` |
| **Module** | [[11-modules/02-http/ngx_http_browser_module\|ngx_http_browser_module]] |

## Utilisation

Si l'une des sous-chaînes indiquées figure dans le champ d'en-tête de requête `User-Agent`, le navigateur est considéré comme ancien. La chaîne spéciale « `netscape4` » correspond à l'expression régulière « `^Mozilla/[1-4]` ».

La directive ne fait qu'**identifier** le navigateur : pour agir, il faut exploiter la variable `$ancient_browser` dans une [[12-directives/if|directive `if`]] ou une expression régulière.

## Exemple complet : bloc server

Redirection des navigateurs obsolètes (Internet Explorer < 11, anciens Android, Netscape 4) vers une page d'avertissement :

```nginx
server {
    listen 443 ssl;
    server_name www.exemple.fr;

    ancient_browser "MSIE [1-9]" "MSIE 10" "Android 2" "Android 4.[1-3]" "netscape4";
    ancient_browser_value 1;

    # Page servie aux navigateurs considérés comme anciens
    location = /navegador-obsolete.html {
        root /var/www/avertissement;
    }

    location / {
        if ($ancient_browser) {
            rewrite ^ /navegador-obsolete.html last;
        }
        proxy_pass http://backend;
    }
}
```

Points clés :

- chaque argument d'`ancient_browser` est une sous-chaîne du `User-Agent`, **ou** une expression régulière complète (comme `netscape4` → `^Mozilla/[1-4]`) ;
- la variable `$ancient_browser` vaut la valeur définie par [[12-directives/ancient-browser-value|ancient_browser_value]] (défaut « `1` ») si le navigateur est ancien, et reste vide sinon ;
- pour un affichage dégradé plutôt qu'un blocage, on utilise aussi la directive associée `modern_browser` avec `index index.${modern_browser}html` (voir [[11-modules/02-http/ngx_http_browser_module|ngx_http_browser_module]]).

## Détection d'Internet Explorer

Le `User-Agent` d'Internet Explorer se termine par `MSIE <version>` (jusqu'à la version 10) ou `Trident/` (Internet Explorer 11, qui a cessé d'annoncer « MSIE »). Exemple de regex combinée, par exemple dans un bloc `map` ou une directive `if` :

```nginx
# Détection via une expression régulière (directive if / map)
if ($http_user_agent ~* "(MSIE\s+[1-9]|MSIE\s+10|Trident/)") {
    return 410;   # ou redirection vers la page d'avertissement
}
```

| Navigateur obsolète | Sous-chaîne / regex typique dans le User-Agent |
| --- | --- |
| Internet Explorer 6 à 10 | `MSIE 6`, `MSIE 7` … `MSIE 10`, regex `MSIE\s+[1-9]` |
| Internet Explorer 11 | `Trident/7.0` (ou `rv:11.0`) |
| Android 2.x / anciens Android | `Android 2`, regex `Android 2\.` |
| Netscape 4.x | `netscape4` (raccourci special, ≡ `^Mozilla/[1-4]`) |

> [!WARNING]
> `ancient_browser` recherche des sous-chaînes littérales : `MSIE 1` correspondrait aussi à `MSIE 10` ou `MSIE 11`. Pour distinguer précisément les versions, combinez l'expression régulière complète dans une directive [[12-directives/if|`if`]] testant `$http_user_agent`.

## Bonnes pratiques

Ne pas confondre `ancient_browser` avec les modules de compression :

| Aspect | `ancient_browser` | `gzip` / `brotli` |
| --- | --- | --- |
| Rôle | **Identifier** un ancien navigateur via le `User-Agent` et agir (redirection, blocage, page dédiée) | **Compresser** les réponses pour réduire la bande passante |
| Décision | Par le client (navigateur) | Par la négociation de contenu (`Accept-Encoding`) |
| Usage typique | Refuser ou alerter les navigateurs sans support (IE < 11, Android 2.x…) | Améliorer les performances pour tous les clients |

- Les deux approches sont **complémentaires** : la compression (`gzip`, et le module tiers `ngx_http_brotli_module` pour les clients récents) reste utile pour les navigateurs anciens qui supportent gzip, mais pas brotli ni les fonctionnalités modernes (TLS 1.3, ES6…) — c'est précisément ce que `ancient_browser` permet de filtrer.
- Une redirection vers une page d'avertissement vaut mieux qu'un code `410` pour l'expérience utilisateur : le visiteur comprend le problème et peut mettre à jour son navigateur.
- Testez la regex sur un échantillon de `User-Agent` réels (logs) avant de passer en production ; un faux positif bloque un navigateur légitime.
- La directive est **coûteuse** si appliquée à chaque requête sur de gros volumes : préférez un `location` dédié ou une variable mise en cache par nginx.

## Page d'avertissement minimal

Exemple de `navegador-obsolete.html` servi aux navigateurs bloqués :

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Navigateur non pris en charge</title>
  <style>
    body { font-family: sans-serif; max-width: 40em; margin: 4em auto; padding: 0 1em; }
  </style>
</head>
<body>
  <h1>Navigateur non pris en charge</h1>
  <p>Votre navigateur est trop ancien pour afficher correctement ce site.</p>
  <p>Mettez à jour votre navigateur, ou utilisez un navigateur moderne :</p>
  <ul>
    <li><a href="https://www.mozilla.org/firefox/">Firefox</a></li>
    <li><a href="https://www.google.com/chrome/">Chrome</a></li>
    <li><a href="https://www.microsoft.com/edge">Edge</a></li>
  </ul>
</body>
</html>
```

## Voir aussi

- [[11-modules/02-http/ngx_http_browser_module|ngx_http_browser_module]] — variables `$modern_browser`, `$ancient_browser`, `$msie`
- [[12-directives/ancient-browser-value|ancient_browser_value]] — valeur de la variable `$ancient_browser`
- [[12-directives/modern-browser|modern_browser]] et [[12-directives/modern-browser-value|modern_browser_value]]
- Documentation officielle nginx, directive *ancient_browser* : <https://nginx.org/en/docs/http/ngx_http_browser_module.html>

---

*Source : documentation officielle de nginx (nginx.org), © Igor Sysoev, © Nginx, Inc., licence BSD à 2 clauses ; traduction française NetWiki.*
