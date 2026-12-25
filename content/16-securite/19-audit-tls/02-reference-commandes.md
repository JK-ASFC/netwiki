---
title: Référence complète des commandes
description: Référence exhaustive de testssl.sh 3.2 (protocoles, suites, certificat, vulnérabilités, STARTTLS, tests en masse, sorties JSON, CSV et HTML) et de SSLyze 7 (commandes de test, profils TLS, certificats clients, sortie JSON) — toutes les options et exemples.
tags: [testssl.sh, sslyze, tls, ssl, audit, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: testssl.sh 3.2.5, SSLyze 7.0.1
source: https://testssl.sh/doc/testssl.1.html
---

Référence relevée avec l'aide intégrée de chaque outil. Explications : [[01-presentation-utilisation|présentation et utilisation]].

## `testssl.sh`

```bash
./testssl.sh [options] <hôte | hôte:port | URL>          # la cible est toujours le dernier argument
./testssl.sh www.corp.exemple.fr
./testssl.sh --severity HIGH --jsonfile-pretty resultat.json www.corp.exemple.fr
./testssl.sh -t smtp mail.corp.exemple.fr:587
```

Sans option de test, tout est contrôlé sauf `-E` et `-g`. Une option à valeur s'écrit aussi avec `=` : `-t=smtp`.

### Commandes sans cible

| Option | Rôle |
| --- | --- |
| `--help` · `-b, --banner` · `-v, --version` | Aide · bannière et version |
| `-V, --local [motif]` | Suites connues d'OpenSSL sur ce poste |

### Protocoles, suites et certificat

| Option | Test |
| --- | --- |
| `-p, --protocols` | Versions SSL/TLS, ALPN/HTTP2 |
| `-s, --std, --categories` | Familles de suites, par robustesse |
| `-f, --fs, --forward-secrecy` | Confidentialité persistante |
| `-P, --server-preference` | Protocole et suite préférés du serveur |
| `-S, --server-defaults` | Certificat et réglages par défaut |
| `-e, --each-cipher` · `-E, --cipher-per-proto` | Chaque suite · chaque suite par protocole |
| `-x, --single-cipher <motif>` | Suites correspondant au motif |
| `-c, --client-simulation` | Ce que négocieraient les clients courants |
| `-h, --headers` | HSTS, en-têtes de sécurité, cookies, bannières |
| `-g, --grease` | Tolérance aux implémentations (GREASE, tailles) |
| `-9, --full` | Avec les défauts d'implémentation et les suites par protocole |

### Vulnérabilités

| Option | Test |
| --- | --- |
| `-U, --vulnerable` | Toutes les suivantes |
| `-H, --heartbleed` · `-I, --ccs-injection` · `-T, --ticketbleed` | Heartbleed · injection CCS · Ticketbleed (F5) |
| `--BB, --robot` · `--SI, --starttls-injection` | ROBOT · injection STARTTLS |
| `-R, --renegotiation` · `-C, --crime` · `-B, --breach` | Renégociation · compression TLS · compression HTTP |
| `-O, --poodle` · `-Z, --tls-fallback` | POODLE · protection TLS_FALLBACK_SCSV |
| `-W, --sweet32` · `-A, --beast` · `-L, --lucky13` | Chiffrements 64 bits · BEAST · LUCKY13 |
| `-F, --freak` · `-J, --logjam` · `-D, --drown` | FREAK · LOGJAM · DROWN |
| `-WS, --winshock` · `-4, --rc4` | Winshock · suites RC4 |

### Cible et connexion

| Option | Rôle |
| --- | --- |
| `-t, --starttls <protocole>` | `ftp`, `smtp`, `lmtp`, `pop3`, `imap`, `xmpp`, `xmpp-server`, `telnet`, `ldap`, `nntp`, `sieve`, `postgres`, `mysql` |
| `--xmpphost <domaine>` | Domaine annoncé en XMPP |
| `--mx <domaine>` | Tous les serveurs MX, port 25 |
| `--ip <adresse\|one\|proxy>` | Adresse imposée · première seulement · résolution par le proxy |
| `-6` | Tester aussi en IPv6 |
| `-n, --nodns <min\|none>` | Requêtes DNS réduites · aucune |
| `--proxy <hôte:port\|auto>` | Passer par un proxy (expérimental) |
| `--basicauth <u:p>` · `--reqheader <en-tête>` · `--user-agent <ua>` | Authentification · en-tête · agent |
| `--mtls <pem>` | Certificat client et clé non chiffrée (bêta) |
| `--add-ca <fichiers\|dossier>` | Autorités internes à accepter |
| `--phone-out` | Autoriser les requêtes CRL et OCSP vers l'extérieur |
| `--openssl <chemin>` · `--ssl-native` · `--bugs` | Autre binaire · OpenSSL au lieu des sockets (moins précis) · contournements |
| `--connect-timeout <s>` · `--openssl-timeout <s>` | Délais maximaux |
| `--assume-http` · `--sneaky` · `--ids-friendly` | Forcer les tests HTTP · moins de traces · sauter les tests qui déclenchent un IDS |

### Tests en masse

| Option | Rôle |
| --- | --- |
| `--file, -iL <f>` | Une ligne de commande par ligne, ou sortie `nmap -oG` |
| `--mode serial\|parallel` | L'un après l'autre (défaut) ou en parallèle (`--parallel`) |
| `--warnings batch\|off` | Abandonner la cible en erreur · continuer sans avertir |

```bash
./testssl.sh --file cibles.txt --parallel --csvfile rapports/
```

### Affichage et fichiers

| Option | Rôle |
| --- | --- |
| `--quiet` · `--wide` · `--show-each` | Sans bannière · tableau large · avec les suites refusées |
| `--mapping openssl\|iana\|rfc\|no-openssl\|no-iana\|no-rfc` | Nom des suites affiché |
| `--color 0\|1\|2\|3` · `--colorblind` | Couleurs · vert et bleu échangés |
| `--hints` · `--disable-rating` · `--debug <0-6>` | Conseils · sans note globale · débogage |
| `--severity LOW\|MEDIUM\|HIGH\|CRITICAL` | Gravité minimale écrite en JSON et CSV |
| `--log` · `--json` · `--json-pretty` · `--csv` · `--html` | Fichier au nom automatique, dossier courant |
| `--logfile`, `-oL` · `--jsonfile`, `-oj` · `--jsonfile-pretty`, `-oJ` · `--csvfile`, `-oC` · `--htmlfile`, `-oH` | Même chose, vers un fichier ou un dossier choisi |
| `-oA <nom>` · `-oa <nom>` | Tous les formats, JSON structuré · JSON à plat ; `auto` choisit le nom |
| `--append` · `--overwrite` · `--outprefix <préfixe>` | Compléter · écraser · préfixer |

## `sslyze`

```bash
sslyze www.corp.exemple.fr
sslyze --tls_config modern www.corp.exemple.fr:443
sslyze --certinfo --certinfo_ca_file ac-corp.pem intranet.corp.exemple.fr
sslyze --starttls smtp mail.corp.exemple.fr:587
sslyze --quiet --targets_in cibles.txt --json_out resultat.json
```

### Conformité à un profil

| Option | Rôle |
| --- | --- |
| `--tls_config modern\|intermediate\|disable` | Comparer aux recommandations TLSRef ; `intermediate` par défaut |
| `--custom_tls_config <json>` | Comparer à son propre profil (exclusif du précédent) |

### Tests

| Option | Test |
| --- | --- |
| `--sslv2` · `--sslv3` · `--tlsv1` · `--tlsv1_1` · `--tlsv1_2` · `--tlsv1_3` | Suites acceptées pour ce protocole |
| `--certinfo` · `--certinfo_ca_file <pem>` | Certificat et chaîne · avec ses propres racines |
| `--supported_groups` · `--ems` · `--ech` · `--early_data` | Groupes d'échange, dont post-quantiques · Extended Master Secret · ECH · données 0-RTT |
| `--resum` · `--resum_attempts <n>` | Reprise de session TLS 1.2 · nombre d'essais (5) |
| `--heartbleed` · `--openssl_ccs` · `--robot` | Heartbleed · injection CCS · ROBOT |
| `--compression` · `--reneg` · `--fallback` | CRIME · renégociation · TLS_FALLBACK_SCSV |
| `--http_headers` | En-têtes de sécurité |

### Connexion, entrées et sorties

| Option | Rôle |
| --- | --- |
| `--targets_in <f>` | Une cible `hôte:port` par ligne |
| `--json_out <f>` | Résultat JSON ; `-` pour la sortie standard |
| `--quiet` | Rien à l'écran |
| `--starttls <protocole>` | `auto`, `smtp`, `xmpp`, `xmpp_server`, `pop3`, `imap`, `ftp`, `ldap`, `rdp`, `postgres` |
| `--xmpp_to <nom>` · `--sni <nom>` | Domaine XMPP · nom SNI présenté |
| `--https_tunnel <url>` | Proxy HTTP CONNECT |
| `--slow_connection` | Moins de connexions simultanées |
| `--cert` · `--key` · `--keyform DER\|PEM` · `--pass` | Certificat client |
| `--update_trust_stores` | Mettre à jour les magasins de racines (à lancer seul) |

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
