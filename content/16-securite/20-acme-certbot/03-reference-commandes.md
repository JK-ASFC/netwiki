---
title: Référence complète des commandes
description: Référence exhaustive de Certbot 5 (certonly, renew, certificates, revoke, delete, reconfigure, enhance, comptes, greffons, hooks) et d'acme.sh 3.1 (--issue, --renew, --install-cert, --deploy, dns-persist, notifications) — toutes les options, valeurs par défaut et exemples.
tags: [certbot, acme.sh, acme, letsencrypt, certificats, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: Certbot 5.12.1, acme.sh 3.1.8
source: https://eff-certbot.readthedocs.io/en/stable/using.html
---

Référence relevée avec `certbot --help all` et `acme.sh --help`. Explications : [[01-certbot|Certbot]] · [[02-acme-sh|acme.sh]].

## `certbot` — sous-commandes

| Sous-commande | Rôle |
| --- | --- |
| `run` (défaut) | Obtenir et installer dans le serveur web |
| `certonly` | Obtenir seulement |
| `renew` | Renouveler ce qui arrive à échéance |
| `install` · `enhance` · `rollback` | Installer un certificat existant · ajouter HSTS, redirection · annuler une modification du serveur web |
| `certificates` | Lister les certificats et leur échéance |
| `reconfigure` | Changer les réglages de renouvellement d'un certificat |
| `revoke` · `delete` | Révoquer · supprimer les fichiers |
| `register` · `update_account` · `show_account` · `unregister` | Compte ACME |
| `plugins` | Greffons installés |

```bash
sudo certbot certonly --webroot -w /var/www/html -d www.corp.exemple.fr --deploy-hook "systemctl reload nginx"
sudo certbot certonly --standalone -d a.corp.exemple.fr -d b.corp.exemple.fr --cert-name corp
sudo certbot renew --dry-run
sudo certbot revoke --cert-name ancien.corp.exemple.fr --reason superseded
```

### Certificat demandé

| Option | Rôle (défaut) |
| --- | --- |
| `-d, --domains <noms>` · `--ip-address <ip>` | Noms · adresses IP |
| `--cert-name <nom>` | Nom du certificat dans `/etc/letsencrypt` |
| `--csr <f>` | Utiliser une demande existante (`certonly` seulement) |
| `--key-type rsa\|ecdsa` · `--rsa-key-size` · `--elliptic-curve` | Type (`ecdsa`) · taille (2048) · courbe (`secp384r1`) |
| `--reuse-key` · `--no-reuse-key` · `--new-key` | Garder la clé · ne plus la garder · en créer une |
| `--expand` · `--renew-with-new-domains` · `--duplicate` | Ajouter des noms · remplacer si les noms changent · deuxième certificat identique |
| `--keep-until-expiring` · `--force-renewal` | Garder si encore valable · renouveler tout de suite |
| `--allow-subset-of-names` | Accepter que certains noms échouent |
| `--preferred-chain` · `--preferred-profile` · `--required-profile` | Chaîne · profil souhaité · profil obligatoire |
| `--must-staple` | Extension OCSP Must-Staple |

### Validation et greffons

| Option | Rôle |
| --- | --- |
| `--nginx` · `--apache` | Valider et installer avec le serveur web |
| `--standalone` · `--http-01-port` · `--http-01-address` | Petit serveur intégré · port d'écoute · adresse |
| `--webroot` · `-w, --webroot-path` · `--webroot-map <json>` | Déposer dans la racine du site · chemin · correspondance noms et chemins |
| `--manual` · `--manual-auth-hook` · `--manual-cleanup-hook` | À la main ou par scripts |
| `--dns-cloudflare`, `--dns-ovh`, `--dns-rfc2136`, `--dns-route53`, `--dns-google`, etc. | Défi DNS par l'API du fournisseur ; paquet à installer |
| `--preferred-challenges <liste>` | `http`, `dns` |
| `-a, --authenticator` · `-i, --installer` · `--configurator` | Greffon de validation · d'installation · les deux |
| `--debug-challenges` · `--issuance-timeout <s>` | Pause avant la validation · attente de l'émission (90) |

Scripts manuels : `CERTBOT_IDENTIFIER`, `CERTBOT_VALIDATION`, `CERTBOT_TOKEN`, `CERTBOT_REMAINING_CHALLENGES`, `CERTBOT_ALL_IDENTIFIERS` et, au nettoyage, `CERTBOT_AUTH_OUTPUT`.

### Renouvellement et hooks

| Option | Rôle |
| --- | --- |
| `--pre-hook` · `--post-hook` | Avant · après toute tentative |
| `--deploy-hook` | Après chaque certificat obtenu ; reçoit `RENEWED_LINEAGE` et `RENEWED_DOMAINS` |
| `--run-deploy-hooks` | Lancer aussi les hooks de déploiement avec `--dry-run` ou `reconfigure` |
| `--no-directory-hooks` · `--disable-hook-validation` | Ignorer `renewal-hooks/` · ne pas vérifier la commande |
| `--no-autorenew` · `--disable-renew-updates` | Sans renouvellement automatique · sans mise à jour du serveur web |

### Serveur ACME et compte

| Option | Rôle |
| --- | --- |
| `--server <url>` | Autre AC (interne, ZeroSSL) |
| `--test-cert, --staging` · `--dry-run` · `--break-my-certs` | Serveur de test · essai sans enregistrer · remplacer un vrai certificat par un certificat de test |
| `-m, --email` · `--agree-tos` · `--eff-email`, `--no-eff-email` · `--account <id>` | Compte |
| `--eab-kid` · `--eab-hmac-key` · `--eab-hmac-alg` | Liaison de compte externe |
| `--no-verify-ssl` | Sans contrôle du serveur ACME ; préférer `REQUESTS_CA_BUNDLE` |

### Serveur web, révocation, exécution

| Option | Rôle |
| --- | --- |
| `--redirect`, `--no-redirect` · `--hsts` · `--auto-hsts` · `--uir` · `--staple-ocsp` · `--https-port` | Durcissement appliqué au serveur web |
| `--cert-path` · `--key-path` · `--chain-path` · `--fullchain-path` | Fichiers à installer, révoquer ou écrire |
| `--reason` | `unspecified`, `keycompromise`, `affiliationchanged`, `superseded`, `cessationofoperation` |
| `--delete-after-revoke` · `--no-delete-after-revoke` | Supprimer après révocation, ou non |
| `-n, --non-interactive` · `-q, --quiet` · `-v` · `--debug` | Sans question · silencieux · détail · traces |
| `-c, --config` · `--config-dir` · `--work-dir` · `--logs-dir` · `--max-log-backups` | Configuration et dossiers |
| `--checkpoints <n>` | Avec `rollback` : nombre de retours en arrière |

## `acme.sh` — commandes

| Commande | Rôle |
| --- | --- |
| `--issue` · `-r, --renew` · `--renew-all` · `--cron` | Obtenir · renouveler · tous · tâche planifiée |
| `-i, --install-cert` · `--deploy` | Copier vers un service et recharger · déployer avec un hook |
| `--list` · `--info` | Certificats · réglages enregistrés |
| `--revoke` · `--remove` · `--deactivate` | Révoquer · oublier · désactiver une autorisation |
| `--to-pkcs12` · `--to-pkcs8` | Exporter en PFX · en PKCS#8 |
| `--sign-csr` · `--show-csr` · `-ccr, --create-csr` | Travailler à partir d'une CSR |
| `--register-account` · `--update-account` · `--update-account-key` · `--deactivate-account` | Compte ACME |
| `--create-account-key` · `--create-domain-key` | Créer une clé à part |
| `--set-default-ca` · `--set-default-chain` · `--set-notify` | Réglages par défaut |
| `--make-dns-persist-value` | Afficher l'enregistrement TXT de la validation DNS persistante |
| `--install` · `--uninstall` · `--upgrade` · `--install-cronjob` · `--uninstall-cronjob` | Installation et tâche planifiée |

```bash
acme.sh --set-default-ca --server letsencrypt
acme.sh --issue --dns dns_ovh -d corp.exemple.fr -d '*.corp.exemple.fr'
acme.sh --install-cert -d corp.exemple.fr --ecc --key-file /etc/nginx/tls/corp.key --fullchain-file /etc/nginx/tls/corp.pem --reloadcmd "systemctl reload nginx"
acme.sh --to-pkcs12 -d corp.exemple.fr --ecc --password "MotDePasse"
```

### Validation

| Option | Rôle |
| --- | --- |
| `-w, --webroot` · `--standalone` · `--alpn` · `--stateless` · `--apache` | HTTP par dossier · serveur intégré · TLS-ALPN · sans état · Apache |
| `--dns [hook]` · `--dnssleep <s>` | API DNS, manuel sans argument · attente fixe |
| `--dns-persist` | Validation par un enregistrement TXT permanent `_validation-persist` |
| `--dns-persist-wildcard` · `--dns-persist-ca-name` · `--dns-persist-days` | Avec `--make-dns-persist-value` : jokers · AC · expiration |
| `--challenge-alias` · `--domain-alias` | Déléguer le défi à un autre domaine |
| `--httpport` · `--tlsport` · `--local-address` · `--listen-v4` · `--listen-v6` | Écoute du serveur intégré |

### Certificat et AC

| Option | Rôle (défaut) |
| --- | --- |
| `-d, --domain` · `--csr <f>` | Noms · demande existante |
| `-k, --keylength` · `-ak, --accountkeylength` | `2048` à `8192`, `ec-384` (défaut), `ec-521` ; `ec-256` demande `--force` |
| `--server` | `letsencrypt`, `zerossl` ou URL (ZeroSSL) |
| `--preferred-chain` · `--cert-profile` · `--valid-from` · `--valid-to` | Chaîne · profil · dates demandées |
| `--days <n>` | Renouveler après n jours (30) ; négatif : n jours avant l'échéance |
| `--ecc` | Viser le certificat ECC avec les autres commandes |
| `--always-force-new-domain-key` · `--ocsp-must-staple` · `--extended-key-usage` | Nouvelle clé à chaque fois · OCSP · usages |
| `--eab-kid` · `--eab-hmac-key` · `-m, --email` · `--accountkey` | Compte |
| `--staging` · `-f, --force` · `--revoke-reason <0-10>` | Serveur de test · forcer · motif de révocation |

### Installation, hooks, notifications

| Option | Rôle |
| --- | --- |
| `--cert-file` · `--key-file` · `--ca-file` · `--fullchain-file` · `--reloadcmd` | Destinations et commande de rechargement |
| `--pre-hook` · `--post-hook` · `--renew-hook` · `--deploy-hook <nom>` | Avant · après · après renouvellement · module de déploiement |
| `--notify-hook` · `--notify-level 0-3` · `--notify-mode 0\|1` · `--notify-source` | Avertir après la tâche planifiée |
| `--stop-renew-on-error` · `--treat-skip-as-success` | Avec `--renew-all` |

### Divers

| Option | Rôle |
| --- | --- |
| `--home` · `--cert-home` · `--config-home` · `--accountconf` | Dossiers |
| `--debug [0-3]` · `--log [f]` · `--log-level` · `--syslog 0\|3\|6\|7` · `--output-insecure` | Journaux ; `--output-insecure` **affiche les secrets** |
| `--insecure` · `--ca-bundle` · `--ca-path` · `--openssl-bin` · `--use-wget` · `--useragent` | Connexion |
| `--request-v4` · `--request-v6` · `--no-color` · `--force-color` · `--listraw` | IP · couleurs · liste brute |
| `--auto-upgrade [0\|1]` · `-b, --branch` · `--no-cron` · `--no-profile` · `--password` | Mise à jour · branche · installation sans cron ni alias · mot de passe d'export |

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
