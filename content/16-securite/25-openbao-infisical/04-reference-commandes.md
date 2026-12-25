---
title: Référence complète des commandes
description: Référence exhaustive de bao (OpenBao 2.7) — status, operator, raft, secrets, kv, auth, policy, token, lease, audit, namespace, pki, transit, ssh, plugin, agent, debug — et de la CLI Infisical (login, secrets, run, export, scan, dynamic-secrets, ssh, gateway, agent) avec options et exemples.
tags: [openbao, bao, vault, infisical, secrets, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: OpenBao 2.7.4, Infisical CLI 0.46.4
source: https://openbao.org/docs/commands/
---

Référence relevée avec l'aide intégrée de chaque outil. Explications : [[01-openbao|OpenBao]] · [[02-infisical|Infisical]].

## `bao` — options communes

| Option | Variable | Rôle |
| --- | --- | --- |
| `-address` · `-agent-address` | `BAO_ADDR` · `BAO_AGENT_ADDR` | Serveur (`https://127.0.0.1:8200`) · agent |
| — | `BAO_TOKEN` | Jeton utilisé |
| `-ca-cert` · `-ca-path` · `-client-cert` · `-client-key` · `-tls-server-name` · `-tls-skip-verify` | `BAO_CACERT`, etc. | TLS |
| `-namespace` · `-header` · `-mfa` · `-wrap-ttl` | `BAO_NAMESPACE`, etc. | Espace · en-tête · MFA · réponse emballée à usage unique |
| `-format table\|json\|yaml` · `-field <nom>` | `BAO_FORMAT` | Format · une seule valeur, sans décor |
| `-output-curl-string` · `-output-policy` | — | Afficher la requête `curl` · la politique nécessaire, **sans exécuter** |
| `-non-interactive` · `-policy-override` | — | Sans question · passer outre une politique souple |

Les options se placent avant les arguments. `bao path-help <chemin>` décrit les chemins d'un moteur activé.

```bash
bao kv get -output-policy secret/app/db        # quelle politique faut-il ?
JETON=$(bao token create -wrap-ttl=60s -ttl=1h -policy=lecture -field=wrapping_token) ; bao unwrap "$JETON"
```

## Serveur et exploitation

| Commande | Rôle |
| --- | --- |
| `bao server -config=<f\|dossier>` | Démarrer ; `-log-level`, `-log-format`, `-log-file`, `-log-rotate-bytes`, `-log-rotate-max-files`, `-recovery` |
| `bao server -dev` | Serveur d'essai en mémoire : `-dev-root-token-id`, `-dev-listen-address`, `-dev-tls` |
| `bao status` | Scellé ? haute disponibilité ? code `0` ouvert, `2` scellé, `1` erreur |
| `bao operator validate-config -config=<f>` · `bao operator diagnose -config=<f>` | Contrôler la configuration · diagnostiquer un démarrage impossible |
| `bao operator init` | Initialiser : `-key-shares`, `-key-threshold`, `-pgp-keys`, `-root-token-pgp-key`, `-recovery-shares`, `-recovery-threshold` |
| `bao operator unseal` · `seal` | Desceller (`-reset`, `-migrate`) · sceller |
| `bao operator rotate` · `key-status` | Faire tourner la clé de chiffrement · son âge |
| `bao operator rotate-keys` · `rekey` | Nouvelles parts de clé : `-init`, `-key-shares`, `-key-threshold`, `-nonce`, `-verify`, `-cancel` |
| `bao operator generate-root` | Nouveau jeton racine : `-init`, `-otp`, `-generate-otp`, `-decode`, `-cancel` |
| `bao operator members` · `step-down` · `migrate -config=<f>` | Nœuds · céder le rôle actif · changer de stockage |
| `bao monitor -log-level=debug` · `bao debug -duration=2m` | Journaux en direct · archive de diagnostic (`-interval`, `-output`, `-target`) |
| `bao version-history` · `bao print token` | Versions installées successivement · jeton en cours |

### Raft

| Commande | Rôle |
| --- | --- |
| `bao operator raft list-peers` · `join <url>` · `remove-peer <id>` | Membres · rejoindre (`-leader-ca-cert`, `-non-voter`, `-retry`) · retirer |
| `bao operator raft promote` · `demote` | Rendre votant · non votant |
| `bao operator raft snapshot save <f>` · `restore <f>` | Sauvegarder · restaurer (`-force` si les clés diffèrent) |
| `bao operator raft autopilot state` · `get-config` · `set-config` | Santé · réglages automatiques |

## Secrets

| Commande | Rôle |
| --- | --- |
| `bao secrets enable [-path] <type>` | Activer un moteur : `-default-lease-ttl`, `-max-lease-ttl`, `-description`, `-version`, `-local`, `-options` |
| `bao secrets list` · `tune` · `move <de> <vers>` · `disable` | Lister · régler · déplacer · désactiver (**efface les données**) |
| `bao read` · `write` · `patch` · `delete` · `list` · `scan` | Accès direct à un chemin ; `write -f` sans donnée ; `scan` liste en profondeur |

### `bao kv`

| Commande | Rôle |
| --- | --- |
| `kv put <chemin> clé=valeur` | Écrire tout le secret ; `clé=@fichier`, `-` pour l'entrée standard, `-cas=<version>` |
| `kv patch` | Modifier quelques clés (`-method`, `-remove-data`) |
| `kv get` · `kv list` · `kv scan` | Lire (`-version`, `-field`) · lister · en profondeur |
| `kv delete` · `kv undelete` · `kv destroy` | Suppression réversible · annuler · définitive ; `-versions=2,3` |
| `kv rollback -version=<n>` | Recopier une ancienne version |
| `kv metadata get\|put\|patch\|delete` | `-max-versions`, `-delete-version-after`, `-cas-required`, `-custom-metadata` ; `delete` supprime **toutes** les versions |
| `kv enable-versioning <chemin>` | Passer un moteur v1 en v2 |

```bash
bao kv put -mount=secret app/db utilisateur=app motdepasse=@mdp.txt
bao kv get -mount=secret -field=motdepasse app/db
bao kv metadata put -mount=secret -max-versions=10 -custom-metadata=equipe=infra app/db
```

## Accès

| Commande | Rôle |
| --- | --- |
| `bao login [-method=<type>]` | `token`, `userpass`, `ldap`, `oidc`, `cert`, etc. ; `-path`, `-no-store`, `-token-only` |
| `bao auth enable <type>` · `list` · `tune` · `move` · `disable` · `help` | Méthodes ; `tune` règle aussi le verrouillage (`-user-lockout-threshold`, `-user-lockout-duration`) |
| `bao policy write <nom> <f>` · `read` · `list` · `delete` · `fmt` | Politiques |
| `bao token create` | `-policy`, `-ttl`, `-period`, `-explicit-max-ttl`, `-use-limit`, `-orphan`, `-role`, `-type=service\|batch`, `-display-name`, `-no-default-policy` |
| `bao token lookup` · `renew` · `revoke` · `capabilities <jeton> <chemin>` | Lire · prolonger · révoquer (`-self`, `-accessor`, `-mode=orphan\|path`) · droits sur un chemin |
| `bao lease lookup` · `renew` · `revoke -prefix <chemin>` | Baux des secrets dynamiques (`-force`, `-sync`) |
| `bao audit list` · `enable` · `disable` | Journaux d'audit ; à déclarer plutôt dans la configuration, `enable` étant refusé par défaut |

## Espaces, PKI, SSH, greffons

| Commande | Rôle |
| --- | --- |
| `bao namespace create\|list\|scan\|lookup\|patch\|delete\|lock\|unlock` | Espaces de noms |
| `bao namespace seal\|unseal\|seal-status\|delete-sealed` | Espaces scellables séparément |
| `bao pki health-check <moteur>` | Contrôle des bonnes pratiques ; code `2` information, `3` avertissement, `4` critique |
| `bao pki issue` · `reissue` · `verify-sign` · `list-intermediates` | AC intermédiaires |
| `bao transit import` · `import-version` | Importer une clé dans Transit |
| `bao ssh -mode=ca\|otp -role=<r> utilisateur@hôte` | Connexion SSH : `-mount-point`, `-public-key-path`, `-private-key-path`, `-valid-principals` |
| `bao plugin list\|info\|register\|deregister\|reload\|init\|prune` | Greffons, dont ceux distribués en images OCI |
| `bao agent -config=<f>` · `agent generate-config` · `bao proxy -config=<f>` | Agent (modèles, renouvellement) · mandataire ; `-exit-after-auth` |

## `infisical`

Options communes : `--domain <url>` (ou `INFISICAL_DOMAIN`, obligatoire pour une instance hébergée chez soi), `--org`, `--profile`, `--log-level`, `--log-format`, `--silent`, `--telemetry=false`.

| Commande | Rôle |
| --- | --- |
| `infisical login` · `login status` · `logout` | Se connecter · état · se déconnecter |
| `infisical init` · `profile` · `org` · `user` | Lier le dossier à un projet · profils · organisation · compte |
| `infisical run -- <commande>` · `export` | Lancer avec les secrets · les écrire |
| `infisical secrets get\|set\|delete\|folders\|generate-example-env` | Secrets et dossiers |
| `infisical dynamic-secrets lease create\|list\|renew\|delete` | Secrets dynamiques |
| `infisical scan` · `scan git-changes` · `scan install --pre-commit-hook` | Chercher des secrets dans un dépôt · avant un commit · installer le contrôle |
| `infisical ssh connect\|issue-credentials\|sign-key\|add-host` · `pam access\|accounts` | Accès SSH · sessions à privilèges |
| `infisical cert-manager certificates\|applications\|agent` | Certificats |
| `infisical agent` · `gateway` · `relay` · `proxy` · `kmip` | Services à faire tourner (`start`, `systemd`) |
| `infisical bootstrap` | Premier démarrage d'une instance : `--email`, `--password`, `--organization`, `--ignore-if-bootstrapped` |
| `infisical service-token` · `token renew` · `vault set file\|auto` · `reset` | Jetons · emplacement du jeton local · tout effacer du poste |

Depuis la réorganisation de la CLI, ces commandes existent aussi sous `infisical secrets-manager`, forme utilisée dans l'aide.

### Connexion

| Option de `login` | Rôle |
| --- | --- |
| `--method` | `user`, `universal-auth`, `kubernetes`, `azure`, `gcp-id-token`, `gcp-iam`, `aws-iam`, `oidc-auth` |
| `--client-id` · `--client-secret` | Identité de machine (`universal-auth`) |
| `--machine-identity-id` · `--jwt` · `--service-account-token-path` | Identité pour Kubernetes, cloud ou OIDC |
| `--plain` · `--save-as <profil>` · `-i, --interactive` | N'afficher que le jeton · enregistrer un profil · dans le terminal |

### Secrets

| Option | Commandes | Rôle |
| --- | --- | --- |
| `-e, --env` · `--path` · `--projectId` · `--token` | toutes | Environnement (`dev`) · dossier (`/`) · projet · jeton |
| `--recursive` · `--include-imports` · `--expand` · `--secret-overriding` · `-t, --tags` | `run`, `secrets` | Sous-dossiers · liens · variables développées · valeurs personnelles · étiquettes |
| `-c, --command` · `--watch` · `--watch-interval` · `--prefer-local-env` | `run` | Plusieurs commandes · relancer si un secret change · garder les variables locales |
| `-f, --format` · `-o, --output-file` · `--template` | `export` | `dotenv`, `dotenv-export`, `json`, `csv`, `yaml` · fichier · modèle |
| `--plain` · `-o, --output` | `secrets get` | Valeur seule · `yaml`, `json`, `dotenv` |
| `--type shared\|personal` · `--file` · `--tag` | `secrets set`, `delete` | `delete` vise `personal` par défaut : préciser `--type shared` |

```bash
export INFISICAL_TOKEN=$(infisical login --method=universal-auth --client-id "$ID" --client-secret "$SECRET" --plain --silent)
infisical run --env=prod --path=/backend --projectId "$PROJET" -- ./demarrer.sh
infisical secrets set API_CLE=@cle.txt --env=recette --path=/backend
```

### Recherche de fuites

| Option de `scan` | Rôle |
| --- | --- |
| `-s, --source` · `--no-git` · `--log-opts` · `--pipe` | Dossier · sans l'historique · filtre `git log` · entrée standard |
| `-r, --report-path` · `-f, --report-format json\|csv\|sarif` · `--redact` | Rapport · masquer les secrets trouvés |
| `-b, --baseline-path` · `-c, --config` · `--confidence low\|medium\|high` | Résultats déjà acceptés · règles · confiance minimale |
| `--exit-code <n>` · `--max-target-megabytes` · `--follow-symlinks` | Code si fuite (1) · taille maximale · liens |
| `--staged` | Avec `git-changes` : ce qui est prêt à être validé |

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
