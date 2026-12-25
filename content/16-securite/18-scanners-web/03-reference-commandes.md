---
title: Référence complète des commandes
description: Référence exhaustive de Nuclei 3 (cibles, modèles, filtres, sorties, débit, DAST, navigateur), de Nikto 2.6 (réglages, évasion, formats), de Wapiti 3.3 (modules, portée, authentification, sessions) et de sqlmap 1.10 (requête, injection, détection, énumération) — toutes les options et exemples.
tags: [nuclei, nikto, wapiti, sqlmap, scanner web, vulnérabilités, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: Nuclei 3.11.1, Nikto 2.6.1, Wapiti 3.3.8, sqlmap 1.10.12
source: https://docs.projectdiscovery.io/opensource/nuclei/running
---

Référence relevée avec l'aide intégrée de chaque outil. Explications : [[01-nuclei|Nuclei]] · [[02-nikto-wapiti-sqlmap|Nikto, Wapiti et sqlmap]].

> [!WARNING]
> Ces outils envoient de vraies attaques. Ne les lancer que sur des systèmes dont vous êtes responsable ou avec une autorisation écrite, de préférence hors production.

## Nuclei

```bash
nuclei -u https://app.corp.exemple.fr -s critical,high -rl 20 -o resultats.txt
nuclei -l cibles.txt -tags cve,misconfig -etags intrusive -je resultats.json
nuclei -validate -t mes-modeles/
```

### Cibles

| Option | Rôle |
| --- | --- |
| `-u, -target` · `-l, -list <f>` | Une cible · un fichier, une par ligne |
| `-eh, -exclude-hosts` | Exclure des adresses, réseaux ou noms |
| `-im, -input-mode` | Format du fichier : `list`, `burp`, `jsonl`, `yaml`, `openapi`, `swagger` |
| `-ro, -required-only` · `-sfv, -skip-format-validation` | Champs obligatoires seulement · ignorer les variables manquantes |
| `-sa, -scan-all-ips` · `-iv, -ip-version 4,6` | Toutes les adresses du nom · version d'IP |
| `-resume <f>` | Reprendre une analyse interrompue |
| `-uc` · `-uq <requête>` · `-ue <moteur>` · `-uf` · `-ul` · `-ur` | Cibles trouvées par un moteur de recherche (Shodan, Censys, etc.) |

### Modèles

| Option | Rôle |
| --- | --- |
| `-t, -templates` · `-turl` · `-w, -workflows` · `-wurl` | Modèles locaux · par URL · enchaînements · par URL |
| `-nt, -new-templates` · `-ntv <version>` | Nouveautés de la dernière version · d'une version |
| `-as, -automatic-scan` | Choisir les modèles d'après les technologies détectées |
| `-tp, -profile <f>` · `-tpl, -profile-list` | Profil prêt à l'emploi · liste des profils |
| `-tl` · `-tgl` · `-td, -template-display` | Lister les modèles filtrés · les étiquettes · afficher le contenu |
| `-validate` · `-nss, -no-strict-syntax` | Vérifier la syntaxe · de façon moins stricte |
| `-sign` · `-dut, -disable-unsigned-templates` | Signer un modèle · refuser les modèles non signés |
| `-code` · `-file` · `-esc` · `-egm` · `-headless` | Autoriser les modèles de code · de fichiers · autonomes · globaux · avec navigateur |
| `-ai, -prompt <texte>` | Produire un modèle par IA (service en ligne) |

### Filtres

| Option | Rôle |
| --- | --- |
| `-s, -severity` · `-es, -exclude-severity` | `info`, `low`, `medium`, `high`, `critical`, `unknown` |
| `-tags` · `-etags` · `-itags` | Étiquettes : garder · exclure · réintégrer |
| `-id` · `-eid` | Identifiants : garder · exclure |
| `-a, -author` · `-pt, -type` · `-ept, -exclude-type` | Auteur · protocole : garder · exclure |
| `-it, -include-templates` · `-et, -exclude-templates` · `-em, -exclude-matchers` | Fichiers réintégrés · exclus · détecteurs exclus |
| `-tc, -template-condition` | Expression, par exemple `contains(id,'xss')` |

### Résultats

| Option | Rôle |
| --- | --- |
| `-o, -output` · `-j, -jsonl` | Fichier · une ligne JSON par résultat |
| `-je` · `-jle` · `-me` · `-se` · `-pe` | Exporter en JSON · JSONL · Markdown (dossier) · SARIF · PDF |
| `-silent` · `-nc, -no-color` · `-nm, -no-meta` · `-ts, -timestamp` | Résultats seuls · sans couleur · sans métadonnées · avec l'heure |
| `-ms, -matcher-status` | Afficher aussi les échecs |
| `-or, -omit-raw` · `-ot, -omit-template` · `-rd, -redact <clés>` | Sans requêtes ni réponses · sans le modèle · masquer des valeurs |
| `-sresp` · `-srd <dossier>` | Conserver tous les échanges |
| `-rdb, -report-db` · `-rc, -report-config <f>` | Base de résultats · envoi vers un outil de tickets |
| `-pd, -dashboard` · `-pdu <f>` · `-auth` · `-tid` · `-sid` · `-sname` | Publier chez ProjectDiscovery Cloud : **les résultats quittent votre réseau** |

### Requêtes

| Option | Rôle |
| --- | --- |
| `-H, -header` · `-V, -var` · `-ev, -env-vars` | En-tête · variable · variables d'environnement |
| `-sf, -secret-file` · `-ps, -prefetch-secrets` | Authentification décrite dans un fichier |
| `-cc` · `-ck` · `-ca` · `-sni` | Certificat client · clé · autorité · nom SNI |
| `-fr` · `-fhr` · `-mr <n>` · `-dr` | Redirections : suivre · même hôte · nombre (10) · jamais |
| `-p, -proxy` · `-pi, -proxy-internal` · `-i, -interface` · `-sip, -source-ip` | Proxy · requêtes internes aussi · interface · adresse source |
| `-r, -resolvers` · `-sr, -system-resolvers` | Résolveurs DNS |
| `-lfa` · `-lna` | Autoriser la lecture de tout fichier local · bloquer le réseau privé |
| `-ni, -no-interactsh` · `-iserver` · `-itoken` | Sans serveur externe de rappel · le sien · son jeton |
| `-passive` · `-dc` · `-fh2` · `-tlsi` · `-at` | Réponses enregistrées · sans regroupement · HTTP/2 · empreinte TLS variée · combinaison de charges |

### Débit et robustesse

| Option | Rôle (défaut) |
| --- | --- |
| `-rl, -rate-limit` · `-rld` · `-per-host-rate-limit` | Requêtes par période (150) · période (1 s) · limite par hôte |
| `-c, -concurrency` · `-bs, -bulk-size` | Modèles (25) · hôtes par modèle (25) en parallèle |
| `-pc` · `-prc` · `-jsc` · `-tlc` · `-hbs` · `-headc` | Charges (25) · sondes (50) · JavaScript (120) · chargement (50) · navigateur (10 et 10) |
| `-timeout` · `-retries` · `-mhe, -max-host-error` · `-nmhe` | Secondes (10) · essais (1) · erreurs avant abandon d'un hôte (30) · jamais |
| `-mt, -max-time` | Durée totale, par exemple `1h` |
| `-ss, -scan-strategy` · `-spm` · `-stream` · `-nh` · `-project` | `auto`, `host-spray`, `template-spray` · premier résultat · flux · sans sonde httpx · éviter les doublons |
| `-hpd` · `-hpt <n>` · `-shp` | Pots de miel : détecter · seuil (15) · masquer |

### DAST, navigateur, diagnostic et mises à jour

| Option | Rôle |
| --- | --- |
| `-dast` · `-fa low\|medium\|high` · `-ft` · `-fm` · `-cs` · `-cos` | Modèles de fuzzing · intensité · type · mode · portée incluse · exclue |
| `-dts, -dast-server` · `-dtsa` · `-dtst` · `-dtr` | Serveur DAST : activer · adresse · jeton · rapport |
| `-sc, -system-chrome` · `-sb` · `-ho` · `-page-timeout` · `-cdpe` · `-lha` | Chrome du système · visible · options · délai · navigateur distant · actions |
| `-debug` · `-dreq` · `-dresp` · `-v` · `-vv` · `-svd` | Échanges complets · requêtes · réponses · détail · modèles chargés · variables |
| `-tlog` · `-elog` · `-stats` · `-sj` · `-si` · `-mp` | Journaux · statistiques · en JSON · intervalle · port des métriques |
| `-version` · `-tv` · `-hc` · `-ldf` | Version · version des modèles · autodiagnostic · fonctions DSL |
| `-up, -update` · `-ut, -update-templates` · `-ud <dossier>` · `-duc` | Mettre à jour le moteur · les modèles · leur dossier · sans vérification |
| `-config <f>` · `-reset` | Fichier de configuration · **supprime** configuration et modèles |

## Nikto

```bash
nikto -h https://app.corp.exemple.fr -o rapport.htm
nikto -h 10.0.20.15 -p 80,443,8080 -Tuning x6 -maxtime 30m
nikto -h https://app.corp.exemple.fr -useproxy http://127.0.0.1:8080
```

### Cible et connexion

| Option | Rôle |
| --- | --- |
| `-host`, `-url` · `-port` · `-root` · `-vhost` | Cible · ports (80) · préfixe des chemins · en-tête Host |
| `-ssl` · `-nossl` · `-nosslkeepalive` | Imposer TLS · l'interdire · sans réutiliser la connexion |
| `-id <u:p[:domaine]>` · `-RSAcert` · `-key` | Authentification HTTP · certificat client · clé |
| `-Add-header` · `-useragent` · `-nocookies` | En-tête supplémentaire · agent · ignorer les cookies |
| `-useproxy [url]` | Proxy donné, ou celui de `nikto.conf` |
| `-ipv4` · `-ipv6` · `-check6` · `-nolookup` | Version d'IP · tester l'IPv6 · sans DNS |
| `-timeout` · `-Pause` · `-maxtime` | Secondes par requête (10) · pause · durée par hôte |
| `-followredirects` · `-noslash` | Suivre les redirections · retirer la barre finale |

### Tests

| Option | Rôle |
| --- | --- |
| `-Tuning <codes>` | Familles de tests, tableau ci-dessous |
| `-Plugins` · `-list-plugins` · `-Userdbs all\|tests` | Greffons à lancer · liste · bases personnelles seulement |
| `-Cgidirs none\|all\|<chemins>` · `-Platform nix\|win\|all` | Dossiers CGI · système visé |
| `-404code` · `-404string` · `-no404` | Codes · texte à traiter comme absent · sans détection des pages 404 |
| `-evasion <codes>` · `-mutate <codes>` · `-mutate-options` | Encodages d'évasion · deviner des noms de fichiers |

| Code `-Tuning` | Famille | Code | Famille |
| --- | --- | --- | --- |
| `1` | Fichiers intéressants | `8` | Exécution de commandes |
| `2` | Mauvaise configuration | `9` | Injection SQL |
| `3` | Divulgation d'information | `0` | Envoi de fichiers |
| `4` | Injection XSS, HTML | `a` · `b` | Contournement d'authentification · identification |
| `5` | Lecture de fichiers sous la racine | `c` · `d` | Inclusion distante · services web |
| `6` | Déni de service | `e` | Consoles d'administration |
| `7` | Lecture de fichiers du serveur | `x` | Tout **sauf** les codes suivants |

### Sorties et divers

| Option | Rôle |
| --- | --- |
| `-output <f>` · `-Format csv\|json\|htm\|sql\|sqld\|txt\|xml` | Rapport (`.` : nom automatique) · format, déduit de l'extension |
| `-Save <dossier>` | Conserver les réponses positives |
| `-Display <codes>` | `1` redirections, `2` cookies, `3` réponses 200, `4` authentification, `D` débogage, `E` erreurs, `P` progression, `S` masquer les adresses, `V` détail |
| `-ask yes\|no\|auto` · `-nointeractive` · `-nocheck` | Envoi de nouveautés au projet · sans touches interactives · sans vérifier les mises à jour |
| `-config <f>` · `-Option <nom=valeur>` | Autre configuration · remplacer un réglage |
| `-dbcheck` · `-Version` · `-Help` | Contrôler les bases · versions · aide |

Le paquet d'Ubuntu 24.04 est resté en 2.1.5, sans `-url`, `-Add-header`, `-Platform` ni format JSON.

## Wapiti

```bash
wapiti -u https://app.corp.exemple.fr/ --scope folder -m "common" -f html -o rapport/
wapiti -u https://app.corp.exemple.fr/ --max-scan-time 1800 --flush-session -f json -o resultat.json
wapiti -u https://app.corp.exemple.fr/ --form-user test --form-password "MotDePasse" --form-url https://app.corp.exemple.fr/login
```

### Exploration

| Option | Rôle |
| --- | --- |
| `-u, --url` · `--swagger <uri>` · `--data <données>` | URL de base · description d'API · corps POST |
| `--scope url\|page\|folder\|subdomain\|domain\|punk` | Portée (`folder` par défaut ; `punk` sort du site, à éviter) |
| `-s, --start` · `-x, --exclude` | URL de départ en plus · URL exclue |
| `-r, --remove` · `--skip` · `--max-parameters` | Retirer un paramètre · ne pas l'attaquer · limite par formulaire |
| `-d, --depth` · `--max-links-per-page` · `--max-files-per-dir` | Profondeur · liens par page · pages par dossier |
| `-S, --scan-force` | `paranoid`, `sneaky`, `polite`, `normal`, `aggressive`, `insane` |
| `--max-scan-time <s>` · `--max-attack-time <s>` · `--tasks <n>` | Durée d'exploration · par module · tâches simultanées |
| `--headless no\|hidden\|visible\|both` · `--wait <s>` | Exploration avec Firefox · attente |
| `--mitm-port <port>` | Proxy d'interception au lieu de l'exploration |

### Attaques

| Option | Rôle |
| --- | --- |
| `-m, --module <liste>` · `--list-modules` | Modules à lancer · liste |
| `-l, --level` | Niveau d'attaque |
| `--endpoint` · `--external-endpoint` · `--internal-endpoint` · `--dns-endpoint` | Serveurs de rappel (SSRF, XXE, Log4Shell) |
| `--cms <liste>` | `drupal`, `joomla`, `magento`, `prestashop`, `spip`, `typo3`, `wp` |
| `--update` · `--wapp-url` · `--wapp-dir` | Mettre à jour les modules · source de Wappalyzer |

Modules lancés par défaut : `cookieflags`, `csp`, `exec`, `file`, `http_headers`, `https_redirect`, `inconsistent_redirection`, `information_disclosure`, `permanentxss`, `redirect`, `sql`, `ssl`, `ssrf`, `stacktrace_disclosure`, `unsecure_password`, `upload`, `xss`. À demander : `backup`, `brute_login_form`, `buster`, `cms`, `crlf`, `csrf`, `htaccess`, `htp`, `ldap`, `log4shell`, `methods`, `network_device`, `nikto`, `printer`, `shellshock`, `spring4shell`, `takeover`, `timesql`, `wapp`, `xxe`.

### Connexion et session

| Option | Rôle |
| --- | --- |
| `--auth-user` · `--auth-password` · `--auth-method basic\|digest\|ntlm` | Authentification HTTP |
| `--form-user` · `--form-password` · `--form-url` · `--form-data` · `--form-enctype` · `--form-script` | Formulaire de connexion |
| `-sf, --side-file` · `--browser-login [url]` | Scénario Selenium IDE · connexion à la main dans un navigateur |
| `-c, --cookie <f>` · `-C, --cookie-value` · `--jwt` · `--drop-set-cookie` | Cookies : fichier · valeur · jeton · ignorer ceux reçus |
| `-H, --header` · `-A, --user-agent` · `-t, --timeout` | En-tête · agent · délai |
| `-p, --proxy` · `--tor` · `--verify-ssl 0\|1` | Proxy · Tor · contrôle du certificat (désactivé) |
| `--skip-crawl` · `--resume-crawl` · `--flush-attacks` · `--flush-session` | Attaquer l'existant · reprendre · oublier les attaques · tout oublier |
| `--store-session` · `--store-config` | Dossiers de session · de configuration |
| `-f, --format csv\|html\|json\|md\|txt\|xml` · `-o, --output` · `-dr 1\|2` | Format · destination · joindre requêtes (et réponses) |
| `-v 0\|1\|2` · `--color` · `--log <f>` · `--no-bugreport` | Détail · couleurs · journal · sans rapport de panne automatique |

`wapiti-getcookie -u <url> -c cookies.json` enregistre une session à réutiliser avec `-c`.

## sqlmap

```bash
sqlmap -u "https://app.corp.exemple.fr/fiche?id=1" --batch --banner
sqlmap -r requete.txt -p id --level 3 --risk 1 --batch
sqlmap -u "https://app.corp.exemple.fr/fiche?id=1" --batch -D boutique --tables
```

`sqlmap -h` donne l'aide courte, `-hh` l'aide complète ci-dessous.

### Cible

| Option | Rôle |
| --- | --- |
| `-u, --url` · `-r <f>` · `-l <f>` · `-m <f>` | URL · requête enregistrée · journal Burp ou HAR · liste |
| `-d <connexion>` · `-g <recherche>` · `-c <ini>` | Connexion directe à la base · moteur de recherche · configuration |
| `--openapi` · `--openapi-base` · `--openapi-tags` | Description d'API · URL de base · étiquettes |

### Requête

| Option | Rôle |
| --- | --- |
| `-X, --method` · `--data` · `-H, --header` · `--headers` | Méthode · corps · en-têtes |
| `--cookie` · `--load-cookies <f>` · `--live-cookies <f>` · `--drop-set-cookie` | Cookies |
| `-A, --user-agent` · `--random-agent` · `--mobile` · `--host` · `--referer` | Identité du client |
| `--auth-type` · `--auth-cred` · `--auth-file` · `--auth-refresh` | Authentification HTTP |
| `--proxy` · `--proxy-cred` · `--proxy-file` · `--proxy-freq` · `--ignore-proxy` | Proxy |
| `--tor` · `--tor-port` · `--tor-type` · `--check-tor` | Tor |
| `--delay` · `--timeout` · `--retries` · `--retry-on` | Rythme et reprises |
| `--csrf-token` · `--csrf-url` · `--csrf-method` · `--csrf-data` · `--csrf-retries` | Jeton anti-CSRF |
| `--safe-url` · `--safe-post` · `--safe-req` · `--safe-freq` | Page visitée pour garder la session |
| `--force-ssl` · `--http1.0` · `--http2` · `--chunked` · `--hpp` | Transport |
| `--ignore-code` · `--abort-code` · `--ignore-redirects` · `--ignore-timeouts` | Réponses à tolérer ou bloquantes |
| `--param-del` · `--cookie-del` · `--skip-urlencode` · `--skip-xmlencode` · `--randomize` · `--eval` | Mise en forme des paramètres |

### Injection, détection et techniques

| Option | Rôle |
| --- | --- |
| `-p` · `--skip` · `--skip-static` · `--param-filter` · `--param-exclude` | Paramètres à tester ou non |
| `--dbms` · `--dbms-cred` · `--os` · `--esperanto` | Base supposée · identifiants · système · moteur générique |
| `--level 1-5` · `--risk 1-3` | Étendue des tests · danger des charges (1 et 1) |
| `--string` · `--not-string` · `--regexp` · `--code` | Reconnaître une réponse vraie ou fausse |
| `--smart` · `--text-only` · `--titles` · `--lengths` | Tests rapides · comparaison des pages |
| `--technique BEUSTQ` | Booléen, erreur, union, empilée, temps, en ligne |
| `--time-sec` · `--timeless` · `--disable-stats` · `--multi-bit` | Injection temporelle |
| `--union-cols` · `--union-char` · `--union-from` · `--union-values` | Injection UNION |
| `--second-url` · `--second-req` · `--dns-domain` | Second ordre · exfiltration DNS |
| `--tamper` · `--list-tampers` · `--prefix` · `--suffix` · `--no-cast` · `--no-escape` | Transformer les charges |
| `--invalid-bignum` · `--invalid-logical` · `--invalid-string` · `--proof` | Invalidation des valeurs · preuve d'exploitation |

> [!WARNING]
> `--risk 3` ajoute des tests en `OR`, qui peuvent modifier toute une table si la requête vulnérable est un `UPDATE`. Rester à 1 sur une base réelle.

### Énumération

| Option | Rôle |
| --- | --- |
| `-b, --banner` · `-f, --fingerprint` · `--hostname` · `--audit` | Version · empreinte · nom du serveur · contrôle de sécurité |
| `--current-user` · `--current-db` · `--is-dba` | Contexte courant |
| `--users` · `--passwords` · `--privileges` · `--roles` | Comptes |
| `--dbs` · `--tables` · `--columns` · `--schema` · `--count` | Structure |
| `-D` · `-T` · `-C` · `-U` · `--exclude` · `--exclude-sysdbs` | Base, table, colonne, compte · exclusions |
| `--dump` · `--dump-all` · `-a, --all` · `--where` · `--start` · `--stop` | Extraire des données · les limiter |
| `--search` · `--comments` · `--statements` · `--procs` · `--links` | Recherche · commentaires · requêtes en cours · procédures · liens |
| `--sql-query` · `--sql-shell` · `--sql-file` | Requêtes libres |
| `--common-tables` · `--common-columns` · `--common-files` | Noms courants à deviner |

Les options d'accès au système (`--file-read`, `--file-write`, `--os-cmd`, `--os-shell`, `--os-pwn`, `--reg-read`, `--udf-inject`) prouvent l'impact d'une faille ; elles demandent un accord explicite dans le périmètre du test, puis `--cleanup`.

### Session, sorties et divers

| Option | Rôle |
| --- | --- |
| `--batch` · `--answers` · `--wizard` | Sans question · réponses prévues · assistant |
| `-s <f>` · `--flush-session` · `--fresh-queries` · `--offline` | Session : fichier · oublier · refaire les requêtes · sans réseau |
| `--output-dir` · `--dump-format` · `--dump-file` · `--csv-del` · `--report-json` · `--results-file` | Dossier · format des données · fichiers de résultat |
| `-t <f>` · `--har <f>` · `-v 0-6` · `--eta` · `--parse-errors` | Trafic enregistré · détail · progression · erreurs SQL |
| `--crawl <n>` · `--crawl-exclude` · `--forms` · `--mine-params` · `--scope` | Explorer le site · formulaires · paramètres cachés · filtre |
| `-o` · `--threads <n>` · `--null-connection` · `--no-keep-alive` · `--time-limit` | Performance et durée |
| `--test-filter` · `--test-skip` · `--skip-waf` · `--skip-heuristics` | Choisir les tests |
| `--preprocess` · `--postprocess` · `--base64` · `--encoding` · `--hex` · `--binary-fields` | Traitement des données |
| `--graphql` · `--ldap` · `--nosql` · `--xpath` · `--ssti` · `--xslt` · `--xxe` · `--hql` · `--sparql` · `--odata` · `--jwt` | Injections autres que SQL |
| `--save <ini>` · `--update` · `--purge` · `--dependencies` · `--shell` · `--tui` · `--gui` | Enregistrer les options · mettre à jour · effacer les données · dépendances · interfaces |

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
