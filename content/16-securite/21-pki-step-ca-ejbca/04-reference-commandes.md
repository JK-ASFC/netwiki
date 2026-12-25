---
title: Référence complète des commandes
description: Référence exhaustive de step (ca, certificate, ssh, crypto, context, crl, oauth), du serveur step-ca et de l'outil ejbca.sh (ca, ra, cryptotoken, keybind, roles, ocsp, service, config) — options, types de provisioner, codes de retour et exemples.
tags: [step-ca, step cli, ejbca, pki, certificats, ssh, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: step 0.31.1, step-ca 0.31.0, EJBCA CE 9.6.3
source: https://smallstep.com/docs/step-cli/reference/
---

Référence relevée avec l'aide intégrée de chaque outil. Explications : [[01-step-ca|step-ca et step]] · [[02-ejbca|EJBCA]].

## `step` — familles

| Famille | Rôle |
| --- | --- |
| `step ca` | Dialoguer avec l'AC : certificats, jetons, provisioners, administration |
| `step certificate` | Créer, lire, vérifier des certificats sans AC |
| `step ssh` | Certificats SSH |
| `step crypto` | Clés, empreintes, JWT, JWE, mots de passe à usage unique |
| `step context` · `step crl` · `step oauth` · `step beta` | Plusieurs AC · listes de révocation · jeton OIDC · commandes en essai |
| `step path` · `step base64` · `step completion` · `step version` | Utilitaires |

Options communes aux commandes `ca` et `ssh` : `--ca-url`, `--root`, `--context`, `--offline`, `--ca-config`. `step <commande> --help` donne l'aide complète avec exemples.

## `step ca` — serveur et poste

| Commande | Rôle |
| --- | --- |
| `step ca init` | Créer l'AC (options ci-dessous) |
| `step ca bootstrap --ca-url <url> --fingerprint <e> [--install]` | Faire connaître l'AC au poste ; `--install` ajoute la racine au système |
| `step ca health` · `step ca root [f]` · `step ca roots [f]` · `step ca federation [f]` | État · racine · toutes les racines · racines fédérées |

| Option de `step ca init` | Rôle |
| --- | --- |
| `--name` · `--dns` · `--address` · `--provisioner` | Nom de la PKI · noms du serveur · écoute · premier provisioner |
| `--deployment-type standalone\|linked\|hosted` | Type de déploiement |
| `--password-file` · `--provisioner-password-file` · `--key-password-file` | Mots de passe, sans question |
| `--root` · `--key` | Reprendre une racine existante |
| `--acme` · `--ssh` · `--remote-management` | Provisioner ACME · AC SSH · administration à distance |
| `--admin-subject` | Premier administrateur |
| `--pki` · `--helm` · `--no-db` | PKI seule · valeurs Helm · sans base |
| `--kty` · `--curve` · `--kms` · `--kms-root` · `--kms-intermediate` | Type de clé · HSM ou KMS |
| `--ra` · `--issuer` · `--issuer-fingerprint` · `--issuer-provisioner` · `--credentials-file` | Autorité d'enregistrement devant une autre AC |
| `--context` · `--profile` · `--authority` · `--with-ca-url` | Contexte et URL par défaut |

## `step ca` — certificats

| Commande | Rôle |
| --- | --- |
| `step ca certificate <nom> <crt> <clé>` | Clé et certificat |
| `step ca sign <csr> <crt>` | Signer une CSR |
| `step ca token <nom>` | Jeton à usage unique, à remettre à une machine |
| `step ca renew <crt> <clé>` · `step ca rekey <crt> <clé>` | Renouveler · avec une nouvelle clé |
| `step ca revoke <série>` | Révoquer |

| Option | Commandes | Rôle |
| --- | --- | --- |
| `--san` · `--not-before` · `--not-after` | `certificate`, `sign`, `token` | Autres noms · dates ou durées (`24h`) |
| `--provisioner` · `--provisioner-password-file` · `--token` | idem | Qui autorise la demande |
| `--kty EC\|OKP\|RSA` · `--curve` · `--size` | `certificate`, `rekey` | Clé |
| `--set clé=valeur` · `--set-file` | idem | Données du modèle de certificat |
| `--acme <url>` · `--standalone` · `--webroot` · `--contact` · `--http-listen` | `certificate`, `sign` | Obtenir par ACME |
| `--x5c-cert` · `--x5c-key` · `--nebula-cert` · `--k8ssa-token-path` · `--attestation-uri` | idem | Autres preuves d'identité |
| `--revoke` · `--renew` · `--rekey` · `--ssh` · `--host` · `--principal` · `--cnf` | `token` | Usage du jeton, empreinte de CSR imposée |
| `--expires-in` · `--daemon` · `--renew-period` · `--exec` | `renew`, `rekey` (`--rekey-period`) | Seuil · service permanent · période · commande après |
| `--pid` · `--pid-file` · `--signal` · `--out` · `--mtls` | `renew` | Prévenir un processus · autre fichier · mTLS ou jeton |
| `--cert` · `--key` · `--reason` · `--reasonCode` | `revoke` | Révoquer avec son propre certificat · motif |

```bash
step ca certificate srv.corp.exemple.fr srv.crt srv.key --san 10.0.20.15 --not-after 720h
JETON=$(step ca token srv.corp.exemple.fr) ; step ca sign --token "$JETON" srv.csr srv.crt
step ca renew --daemon --exec "systemctl reload nginx" srv.crt srv.key
step ca revoke --cert srv.crt --key srv.key
```

## `step ca` — provisioners et administration

| Commande | Rôle |
| --- | --- |
| `step ca provisioner list` | Provisioners actifs |
| `step ca provisioner add <nom> --type <type>` | Ajouter |
| `step ca provisioner update <nom>` · `remove <nom>` | Modifier (mêmes options, plus des options `--remove-` pour retirer une valeur) · retirer |
| `step ca provisioner jwe-key <kid>` · `webhook add\|update\|remove` | Clé chiffrée · appels externes |
| `step ca acme eab add\|list\|remove <provisioner>` | Clés EAB |
| `step ca admin add\|list\|update\|remove` | Administrateurs, `--super` pour tous les droits |
| `step ca policy authority\|provisioner\|acme` | Noms autorisés : `view`, `remove`, `x509\|ssh allow\|deny` |

| Type | Options propres |
| --- | --- |
| `JWK` | `--create`, `--public-key`, `--private-key` |
| `ACME` | `--require-eab`, `--force-cn`, `--challenge`, `--attestation-format`, `--attestation-roots` |
| `OIDC` | `--client-id`, `--client-secret`, `--configuration-endpoint`, `--domain`, `--group`, `--admin`, `--listen-address`, `--tenant-id` |
| `X5C` · `SSHPOP` · `Nebula` · `K8SSA` | `--x5c-roots` · aucune · `--nebula-root` · `--public-key` |
| `AWS`, `Azure`, `GCP` | `--aws-account` · `--azure-tenant`, `--azure-resource-group` · `--gcp-project`, `--gcp-service-account` ; `--instance-age`, `--disable-custom-sans` |
| `SCEP` | `--challenge`, `--capabilities`, `--include-root`, `--min-public-key-length`, `--scep-decrypter-key-file` |

Communes : `--x509-min-dur`, `--x509-max-dur`, `--x509-default-dur`, leurs équivalents en `--ssh-user-` et `--ssh-host-`, `--x509-template`, `--ssh-template`, et pour `update` `--disable-renewal` et `--allow-renewal-after-expiry`.

```bash
step ca provisioner update acme --x509-default-dur 72h --x509-max-dur 720h
sudo systemctl reload step-ca
```

Sans administration à distance, ces commandes écrivent `ca.json` : recharger ensuite le service (signal HUP).

## `step certificate`

| Commande | Rôle |
| --- | --- |
| `create <sujet> <crt> <clé>` | Créer un certificat ou une CSR (`--csr`) |
| `sign <csr> <crt-ac> <clé-ac>` | Signer : `--profile`, `--not-after`, `--path-len`, `--bundle`, `--omit-cn-san` |
| `inspect <f\|url>` | Afficher : `--short`, `--format text\|json\|pem`, `--bundle`, `--roots`, `--insecure` |
| `verify <f\|url>` | Vérifier : `--roots`, `--host`, `--verify-ocsp`, `--verify-crl`, `--issuing-ca`, `--verbose` |
| `needs-renewal <f\|url>` | À renouveler ? `--expires-in <durée\|%>` ; code `0` : oui, `1` : pas encore |
| `fingerprint` · `lint` · `key` | Empreinte SHA-256 (`--sha1`) · conformité · clé publique |
| `bundle <crt> <ac> <sortie>` · `format` · `p12 <p12> <crt> <clé>` | Chaîne · PEM ou DER · PKCS#12 (`--ca`, `--legacy`) |
| `install` · `uninstall` | Magasin de confiance : `--all`, `--java`, `--firefox`, `--no-system`, `--prefix` |

`create` accepte `--profile leaf\|intermediate-ca\|root-ca\|self-signed`, `--template`, `--san`, `--ca`, `--ca-key`, `--key` (clé existante), `--kty`, `--curve`, `--size`, `--not-after`, `--password-file`. Une clé sans mot de passe demande `--no-password --insecure`.

```bash
step certificate create --profile root-ca "Racine test" racine.crt racine.key
step certificate create --profile leaf --ca racine.crt --ca-key racine.key web web.crt web.key --san web.corp.exemple.fr --not-after 720h
step certificate inspect --short https://intranet.corp.exemple.fr
```

## `step ssh`

| Commande | Rôle |
| --- | --- |
| `step ssh certificate <id> <clé>` | Clé et certificat ; `--host` pour un serveur, `--sign` pour une clé publique existante, `--principal`, `--not-after`, `--no-agent` |
| `step ssh login [id]` · `logout` · `list` | Certificat court dans l'agent SSH · l'en retirer · lister |
| `step ssh config [--host] [--roots]` | Configurer le client ou le serveur ; avec `--roots`, afficher les clés d'AC |
| `step ssh inspect` · `fingerprint` · `needs-renewal` | Lire un certificat · empreinte · échéance |
| `step ssh renew` · `rekey` · `revoke` | Avec un provisioner SSHPOP |
| `step ssh hosts` · `check-host` · `proxycommand` | Serveurs connus de l'AC |

```bash
step ssh certificate alice@corp.exemple.fr id_ecdsa --principal alice --not-after 8h
step ssh config --roots | sudo tee /etc/ssh/ac_utilisateurs.pub      # à citer dans TrustedUserCAKeys
```

## `step crypto`

| Commande | Rôle |
| --- | --- |
| `keypair <pub> <priv>` · `change-pass <clé>` | Paire de clés · changer ou retirer (`--no-password --insecure`) le mot de passe |
| `key inspect\|public\|format\|fingerprint\|sign\|verify` | Manipuler une clé |
| `jwk create\|keyset\|public\|thumbprint` · `jwt sign\|verify\|inspect` · `jws` · `jwe encrypt\|decrypt` | Formats JOSE |
| `hash digest\|compare` · `kdf hash\|compare` | Empreinte de fichier · hachage de mot de passe |
| `otp generate\|verify` · `rand [longueur]` · `nacl` · `winpe` | TOTP · valeur aléatoire · NaCl · signature d'un exécutable Windows |

`step context list\|current\|select\|remove` choisit l'AC par défaut ; `step crl inspect <f\|url>` lit une CRL.

## `step-ca` — serveur

| Option | Rôle |
| --- | --- |
| `step-ca [ca.json]` | Démarrer ; sans fichier, le contexte courant |
| `--password-file` · `--issuer-password-file` · `--ssh-host-password-file` · `--ssh-user-password-file` | Mots de passe des clés |
| `--context` · `--resolver <ip:port>` · `--pidfile` · `--quiet` · `--token` | Contexte · DNS des défis ACME · PID · discret · AC liée |
| `--acme-strict-fqdn` | Résolution DNS stricte |
| `--insecure` avec `--acme-http-port` · `--acme-tls-port` | Autres ports de défi, pour les essais |

`step-ca export` exporte la configuration, `step-ca onboard` suit l'assistant en ligne.

## `ejbca.sh` (EJBCA)

```bash
docker exec -it ejbca /opt/keyfactor/bin/ejbca.sh ca listcas
docker exec -it ejbca /opt/keyfactor/bin/ejbca.sh ra addendentity --help
```

Chaque commande accepte `--help`, `--verbose`, `-u <utilisateur>` et `-p` (demander le mot de passe) ou `--clipassword`.

| Commande directe | Rôle |
| --- | --- |
| `batch [utilisateur]` | Produire clés et certificats des entités en attente : `-dir`, `--keyalg`, `--keyspec` |
| `createcert <utilisateur> <mdp> <csr> <sortie>` · `gencsr` | Certificat depuis une CSR · créer une CSR (`--subjectdn`, `--subjectaltname`, `--keyalg`, `--keyspec`, `--destination`) |
| `asn1dump` · `encryptpwd` · `clearcache` · `recover` · `upgrade` | Décomposer · chiffrer un mot de passe de configuration · caches · récupération · après mise à jour |

### `ca`

| Commandes | Rôle |
| --- | --- |
| `listcas` · `info` · `listcafields` · `getcafield` · `editca` | Consulter et modifier une AC |
| `init` · `renewca` · `activateca` · `deactivateca` | Créer · renouveler · activer · désactiver |
| `getcacert <AC> <f>` (`--include-full-chain`, `-der`) · `getcrl` · `getcrlinfo` · `createcrl [AC]` (`-delta`) | Certificat et CRL |
| `exportca` · `importca` · `importcacert` · `importcert` · `importcertdir` · `importcertsms` · `importcrl` | Échanges, dont la reprise d'une AC Microsoft |
| `exportprofiles` · `importprofiles` · `editcertificateprofile` · `changecertprofile` | Profils |
| `listpublishers` · `editpublisher` · `removepublisher` · `republish` | Publication |
| `listexpired <jours>` · `createtruststore` · `updatepublickeyblocklist` | Échéances · magasin de confiance · clés interdites |
| `changecatoken` · `changecatokensignalg` · `mergecatokens` · `removekeystore` · `restorekeystore` | Clés de l'AC |

### `ra`

| Commandes | Rôle |
| --- | --- |
| `addendentity --username --dn --caname --type --token` | Créer une entité ; `--password`, `--altname`, `--email`, `--certprofile`, `--eeprofile` |
| `findendentity` · `listendentities` · `listnewendentities` · `getendentitycert` · `getcertificatecount` | Consulter |
| `setpwd` · `setclearpwd` · `setendentitystatus` · `setsubjectdn` · `renameendentity` · `delendentity` | Modifier, supprimer |
| `revokecert --dn -s <série> -r <motif>` · `revokeendentity --username -r` · `unrevokeendentity` | Révoquer · lever une suspension |
| `keyrecover` · `keyrecovernewest` · `keyrecoveryimport` | Récupération de clés |

`--type 1` désigne un utilisateur final ; `--token` vaut `USERGENERATED`, `P12`, `JKS`, `PEM` ou `BCFKS`. Motifs : `0` non précisé, `1` clé compromise, `2` AC compromise, `3` changement d'affiliation, `4` remplacé, `5` fin d'activité.

### Autres familles

| Famille | Commandes |
| --- | --- |
| `cryptotoken` | `list`, `create`, `activate`, `deactivate`, `delete`, `listkeys`, `generatekey`, `importkeypair`, `removekey`, `testkey`, `setpin` |
| `keybind` | `list`, `create`, `modify`, `setstatus`, `gencsr`, `import`, `update`, `exportcert`, `delete` |
| `roles` | `listroles`, `addrole`, `removerole`, `addrolemember`, `listadmins`, `removeadmin`, `listrules`, `changerule` |
| `ocsp` | `request`, `setdefaultresponder`, `auditlogging`, `transactionlogging` |
| `service` | `list`, `listfields`, `listproperties`, `info`, `create`, `edit`, `delete` |
| `config` | `dump`, `protocols status\|enable\|disable` |

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
