---
title: Référence complète des commandes
description: Référence exhaustive de SOPS 3.13 — edit, encrypt, decrypt, set, unset, rotate, updatekeys, groups, exec-env, exec-file, publish, keyservice, filestatus — avec toutes les options, les variables d'environnement, les types de clés et la configuration .sops.yaml.
tags: [sops, secrets, age, kms, gitops, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: SOPS 3.13.3
source: https://getsops.io/docs/
---

Référence relevée avec l'aide de chaque sous-commande. Explications : [[01-presentation-utilisation|présentation et utilisation]].

Les options se placent **avant** le nom du fichier, sinon elles sont ignorées.

| Commande | Rôle |
| --- | --- |
| `sops edit <f>` | Modifier dans l'éditeur ; `sops <f>` fait de même |
| `sops encrypt [f]` · `sops decrypt [f]` | Chiffrer · déchiffrer vers la sortie standard |
| `sops set <f> <chemin> <valeur JSON>` · `sops unset <f> <chemin>` | Changer · retirer une seule valeur |
| `sops rotate <f>` | Nouvelle clé de données, tout rechiffrer |
| `sops updatekeys <f>` | Appliquer les destinataires de `.sops.yaml` |
| `sops groups add` · `sops groups delete <n>` | Groupes de clés (partage de Shamir) |
| `sops exec-env <f> <commande>` · `sops exec-file <f> <commande>` | Lancer avec les secrets en variables · dans un fichier temporaire (`{}`) |
| `sops filestatus <f>` | Chiffré ou non, en JSON |
| `sops publish <f>` | Envoyer vers S3, GCS ou Vault selon `destination_rules` |
| `sops keyservice` | Service de clés distant |
| `sops completion bash\|zsh` · `sops --version --check-for-updates` | Complétion · version |

```bash
sops encrypt -i secrets.yaml
sops decrypt --extract '["base"]["mot_de_passe"]' secrets.yaml
sops set secrets.yaml '["api"]["token"]' '"nouvelle-valeur"'
sops exec-file --no-fifo cle.json 'kubectl create secret generic cle --from-file={}'
```

## Destinataires

| Option | Variable | Clé |
| --- | --- | --- |
| `-a, --age` | `SOPS_AGE_RECIPIENTS` | age ou SSH |
| `-p, --pgp` | `SOPS_PGP_FP` | Empreinte GnuPG |
| `-k, --kms` · `--aws-profile` · `--encryption-context` | `SOPS_KMS_ARN` | AWS KMS |
| `--gcp-kms` | `SOPS_GCP_KMS_IDS` | Google Cloud KMS |
| `--azure-kv` | `SOPS_AZURE_KEYVAULT_URLS` | Azure Key Vault |
| `--hckms` | `SOPS_HUAWEICLOUD_KMS_IDS` | Huawei Cloud KMS |
| `--hc-vault-transit` | `SOPS_VAULT_URIS` | Vault ou OpenBao Transit |

Plusieurs clés se séparent par des virgules. Ces options servent à `encrypt` et `edit` pour un fichier **neuf** ; pour un fichier existant, `rotate` accepte `--add-age`, `--rm-age` et leurs équivalents pour chaque type.

```bash
sops rotate -i --add-age "$CLE_ARRIVANT" --rm-age "$CLE_PARTANT" secrets.yaml      # clés publiques age
```

> [!WARNING]
> Retirer un destinataire ne lui reprend pas ce qu'il a déjà lu, et l'historique Git garde l'ancienne version. Changer aussi les secrets eux-mêmes.

## Entrée, sortie et formats

| Option | Commandes | Rôle |
| --- | --- | --- |
| `-i, --in-place` · `--output <f>` | `encrypt`, `decrypt`, `rotate` | Remplacer le fichier · écrire ailleurs |
| `--input-type` · `--output-type` | toutes celles qui lisent un fichier | `yaml`, `json`, `dotenv`, `ini`, `binary` ; déduit de l'extension |
| `--filename-override <nom>` | `encrypt`, `decrypt`, `rotate` | Nom à utiliser pour choisir la règle et le type, utile avec l'entrée standard |
| `--extract <chemin>` | `decrypt` | Une seule valeur ou branche |
| `--ignore-mac` | `decrypt`, `edit`, `set`, `unset` | Ne pas contrôler l'intégrité : dépannage seulement |
| `--idempotent` · `--value-file` · `--value-stdin` | `set` (`--idempotent` aussi pour `unset`) | Rien si inchangé · valeur lue dans un fichier · sur l'entrée standard |
| `-s, --show-master-keys` | `edit` | Voir les clés dans l'éditeur |
| `-y, --yes` | `updatekeys`, `publish` | Sans confirmation |

```bash
cat .env | sops encrypt --filename-override .env --input-type dotenv --output-type dotenv > .env.enc
printf '%s' "$JETON_JSON" | sops set --value-stdin secrets.yaml '["api"]["token"]'
```

## Ce qui est chiffré

| Option de `encrypt` | Clé dans `.sops.yaml` | Rôle |
| --- | --- | --- |
| `--encrypted-regex` | `encrypted_regex` | Ne chiffrer que ces clés |
| `--unencrypted-regex` | `unencrypted_regex` | Tout chiffrer sauf ces clés |
| `--encrypted-suffix` · `--unencrypted-suffix` | `encrypted_suffix` · `unencrypted_suffix` | Même principe, par suffixe |
| `--shamir-secret-sharing-threshold <n>` | `shamir_threshold` | Nombre de groupes nécessaires |

L'ancienne forme `sops -e` accepte aussi `--mac-only-encrypted`, `--encrypted-comment-regex`, `--unencrypted-comment-regex`, `--indent` et `--config`.

## Exécution avec secrets

| Option | Rôle |
| --- | --- |
| `--user <nom>` | Lancer sous ce compte |
| `--pristine` · `--same-process` | `exec-env` : seulement les secrets · remplacer le processus `sops` |
| `--no-fifo` · `--filename <nom>` | `exec-file` : vrai fichier au lieu d'un tube · nom du fichier |

`exec-env` attend un fichier à plat (`dotenv`, ou YAML et JSON sans niveaux imbriqués).

## Service de clés et variables

| Option ou variable | Rôle |
| --- | --- |
| `sops keyservice --network tcp\|unix --address <a> --prompt` | Démarrer ; `--prompt` confirme chaque demande |
| `--keyservice <uri>` · `--enable-local-keyservice` | Utiliser un service distant · garder le service local |
| `--decryption-order` · `SOPS_DECRYPTION_ORDER` | Ordre d'essai des types de clés |
| `SOPS_AGE_KEY` · `SOPS_AGE_KEY_FILE` · `SOPS_AGE_KEY_CMD` | Clé privée age : valeur · fichier · commande |
| `SOPS_AGE_SSH_PRIVATE_KEY_FILE` · `SOPS_AGE_SSH_PRIVATE_KEY_CMD` | Clé privée SSH utilisée avec age : fichier · commande |
| `SOPS_EDITOR` · `EDITOR` | Éditeur |
| `SOPS_GPG_EXEC` · `SOPS_CONFIG` | Autre binaire GnuPG · autre fichier de configuration |

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
