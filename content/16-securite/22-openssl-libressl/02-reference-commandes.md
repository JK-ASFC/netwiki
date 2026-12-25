---
title: Référence complète des commandes
description: Référence d'OpenSSL 3.0 — toutes les options utiles de req, x509, verify, s_client, s_server, pkcs12, genpkey, pkey, pkcs8, pkeyutl, dgst, enc, cms, ca, crl, ocsp, ts, puis rand, passwd, kdf, mac, storeutl, asn1parse, ciphers, speed, list, rehash, avec les sources de phrase secrète, les options de validation communes et des exemples testés.
tags: [openssl, certificat, csr, tls, pkcs12, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: OpenSSL 3.0.13
source: https://docs.openssl.org/3.0/man1/
---

Référence relevée avec l'aide de chaque sous-commande (`openssl <commande> -help`) ; les exemples ont été exécutés. Usages expliqués : [[01-presentation-utilisation|présentation et utilisation]].

LibreSSL partage la plupart de ces commandes, mais pas toutes : `kdf`, `mac`, `info`, `list` et `storeutl` sont propres à OpenSSL 3. Vérifier avec `openssl version`.

## Options communes

| Option | Rôle |
| --- | --- |
| `-in` · `-out` | Fichier lu · écrit (sinon entrée et sortie standard) |
| `-inform` · `-outform` `PEM\|DER` | Format d'entrée · de sortie |
| `-noout` | Ne pas recopier l'objet, afficher seulement ce qui est demandé |
| `-text` | Contenu lisible |
| `-passin` · `-passout` | Source de la phrase secrète en lecture · en écriture |
| `-noenc` | Clé privée non chiffrée (`-nodes` est l'ancien nom, déprécié) |
| `-nameopt` | Affichage des noms (`utf8`, `multiline`, `RFC2253`) |
| `-provider` · `-provider-path` · `-propquery` | Charger un *provider* (`legacy`, `fips`) · son dossier · filtre de sélection |
| `-config` | Fichier de configuration (`req`, `ca`, `ts`, `cms`, `genpkey`, `pkeyutl`) |

### Sources de phrase secrète

| Forme | Lecture |
| --- | --- |
| `pass:valeur` | En clair, **visible** dans la liste des processus |
| `env:VARIABLE` | Variable d'environnement |
| `file:/chemin` | Première ligne du fichier ; la deuxième sert à `-passout` si le même fichier est donné aux deux |
| `fd:3` | Descripteur de fichier |
| `stdin` | Entrée standard |

## `req` — demandes de certificat

```bash
openssl req -new -newkey rsa:3072 -noenc -keyout srv.key -out srv.csr \
  -subj "/C=FR/O=Exemple/CN=www.corp.exemple.fr" \
  -addext "subjectAltName=DNS:www.corp.exemple.fr,IP:10.0.20.10"
openssl req -in srv.csr -verify -noout -subject
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -noenc -keyout ca.key -out ca.crt -days 3650 -subj "/CN=AC de test"
```

| Option | Rôle |
| --- | --- |
| `-new` | Nouvelle demande |
| `-newkey <alg>:<bits>` · `-pkeyopt <opt:val>` | Créer la clé en même temps · paramètre de la clé |
| `-key` · `-keyout` | Clé existante · fichier où écrire la nouvelle clé |
| `-subj` · `-utf8` | Sujet sans question · saisie en UTF-8 |
| `-addext <clé=valeur>` | Ajouter une extension (répétable) |
| `-reqexts` · `-extensions` · `-section` | Section d'extensions de la demande · du certificat · section principale du fichier de configuration |
| `-x509` · `-days` · `-set_serial` | Produire un certificat au lieu d'une demande · durée · numéro de série |
| `-CA` · `-CAkey` | Signer directement avec cette autorité (implique `-x509`) |
| `-copy_extensions` | Avec `-x509`, reprendre les extensions de la demande |
| `-verify` · `-subject` · `-pubkey` · `-modulus` · `-reqopt` | Vérifier la signature · afficher sujet, clé publique, module, détails |
| `-sha256`, `-sha384` | Empreinte de signature |
| `-sigopt` · `-vfyopt` | Paramètre de signature · de vérification |
| `-batch` · `-verbose` | Aucune question · détails |
| `-newhdr` · `-precert` | En-tête « NEW » · extension *poison* (Certificate Transparency) |

## `x509` — lire et signer des certificats

```bash
openssl x509 -in srv.crt -noout -subject -issuer -serial -enddate -dateopt iso_8601
openssl x509 -in srv.crt -noout -ext subjectAltName,basicConstraints
openssl x509 -in srv.crt -noout -checkend 2592000        # code 1 si le certificat expire dans les 30 jours
openssl x509 -req -in srv.csr -CA ca.crt -CAkey ca.key -CAcreateserial -copy_extensions copy -days 90 -out srv.crt
```

> [!WARNING]
> Avec `-req`, les extensions de la demande, dont `subjectAltName`, ne sont **pas** reprises par défaut : ajouter `-copy_extensions copy` ou fournir `-extfile`. Relire la demande avant de copier ses extensions.

| Affichage | Contenu |
| --- | --- |
| `-subject` · `-issuer` · `-serial` · `-email` · `-alias` | Sujet · émetteur · numéro · adresses · alias |
| `-startdate` · `-enddate` · `-dates` · `-dateopt rfc_822\|iso_8601` | Dates et leur format |
| `-fingerprint` (avec `-sha256`) | Empreinte |
| `-ext <liste>` · `-purpose` · `-certopt` | Extensions choisies · usages permis · détails de `-text` |
| `-pubkey` · `-modulus` | Clé publique en PEM · module RSA |
| `-ocsp_uri` · `-ocspid` | Adresse du répondeur OCSP · condensats OCSP |
| `-hash` = `-subject_hash` · `-issuer_hash` · `-subject_hash_old` · `-issuer_hash_old` | Condensats de nom, pour les dossiers `CApath` |

| Contrôle | Rôle |
| --- | --- |
| `-checkend <secondes>` | Expire dans ce délai ? Code 1 si oui |
| `-checkhost` · `-checkip` · `-checkemail` | Le certificat correspond-il à ce nom ? Lire le **message**, pas le code de retour |

| Production | Rôle |
| --- | --- |
| `-req` · `-new` · `-x509toreq` | L'entrée est une demande · certificat de zéro · certificat vers demande |
| `-CA` · `-CAkey` · `-CAserial` · `-CAcreateserial` | Autorité signataire, sa clé, son fichier de numéros, le créer s'il manque |
| `-key` (ou `-signkey`) | Autosigner avec cette clé |
| `-days` (30 par défaut) · `-preserve_dates` · `-set_serial` · `-next_serial` | Validité et numéro |
| `-subj` · `-force_pubkey` | Changer le sujet · imposer une clé publique |
| `-extfile` · `-extensions` · `-clrext` · `-copy_extensions` | Fichier d'extensions, section, tout retirer, tout copier |
| `-nocert` | Ne pas écrire le certificat |
| `-trustout` · `-addtrust` · `-addreject` · `-clrtrust` · `-clrreject` · `-setalias` | Certificat « de confiance » au format OpenSSL |

## `verify` — vérifier une chaîne

```bash
openssl verify -CAfile ca.crt -untrusted intermediaire.crt -purpose sslserver \
  -verify_hostname www.corp.exemple.fr -show_chain srv.crt
openssl verify -CAfile ca.crt -CRLfile l.crl -crl_check srv.crt
```

| Option | Rôle |
| --- | --- |
| `-CAfile` · `-CApath` · `-CAstore` · `-trusted` | Racines : fichier · dossier préparé par `rehash` · URI · fichier exclusif |
| `-no-CAfile` · `-no-CApath` · `-no-CAstore` | Ignorer les racines du système |
| `-untrusted` | Certificats intermédiaires |
| `-CRLfile` · `-crl_download` | Listes de révocation : fichier · téléchargement |
| `-show_chain` · `-verbose` | Afficher la chaîne construite · détails |

### Options de validation communes

Acceptées aussi par `s_client`, `s_server`, `cms`, `ocsp` et `ts`.

| Option | Rôle |
| --- | --- |
| `-purpose` | Usage exigé : `sslserver`, `sslclient`, `smimesign`, `smimeencrypt`, `crlsign`, `ocsphelper`, `timestampsign`, `any` |
| `-verify_hostname` · `-verify_ip` · `-verify_email` | Identité attendue |
| `-verify_depth` · `-auth_level` | Longueur maximale de la chaîne · niveau de sécurité |
| `-crl_check` · `-crl_check_all` · `-extended_crl` · `-use_deltas` | Révocation : certificat final · toute la chaîne · CRL étendues · CRL delta |
| `-attime <epoch>` · `-no_check_time` | Vérifier à une date donnée · ignorer les dates |
| `-partial_chain` | Accepter une chaîne qui s'arrête à un intermédiaire de confiance |
| `-x509_strict` · `-check_ss_sig` | Contrôles stricts · vérifier la signature de la racine |
| `-policy` · `-policy_check` · `-explicit_policy` · `-inhibit_any` · `-inhibit_map` · `-policy_print` | Politiques de certification |
| `-ignore_critical` · `-allow_proxy_certs` | Tolérer une extension critique inconnue · les certificats mandataires |
| `-suiteB_128` · `-suiteB_128_only` · `-suiteB_192` | Profils Suite B |
| `-verify_name` | Profil : `default`, `ssl_client`, `ssl_server`, `smime_sign`, `pkcs7` |

## `s_client` — tester un serveur TLS

```bash
openssl s_client -connect www.corp.exemple.fr:443 -servername www.corp.exemple.fr \
  -verify_hostname www.corp.exemple.fr -verify_return_error -brief </dev/null
openssl s_client -connect mail.corp.exemple.fr:587 -starttls smtp -showcerts </dev/null
```

> [!NOTE]
> Sans `-verify_return_error`, la connexion continue malgré un certificat invalide. L'ajouter dans les scripts : la commande renvoie alors un code d'erreur.

| Domaine | Options |
| --- | --- |
| Connexion | `-connect hôte:port`, `-bind`, `-4`, `-6`, `-unix`, `-proxy`, `-proxy_user`, `-proxy_pass` |
| Nom et protocole applicatif | `-servername`, `-noservername`, `-alpn h2,http/1.1`, `-starttls <protocole>`, `-name` (nom annoncé en SMTP, LMTP, XMPP). Protocoles : `smtp`, `lmtp`, `imap`, `pop3`, `sieve`, `ftp`, `ldap`, `mysql`, `postgres`, `xmpp`, `xmpp-server`, `irc`, `nntp`, `telnet` |
| Version | `-tls1_2`, `-tls1_3`, `-no_tls1_2`, `-no_tls1_3`, `-min_protocol`, `-max_protocol`, `-dtls`, `-dtls1_2` |
| Algorithmes | `-cipher` (TLS 1.2 et avant), `-ciphersuites` (TLS 1.3), `-groups`, `-sigalgs`, `-client_sigalgs` |
| Confiance | `-CAfile`, `-CApath`, `-CAstore`, `-verify <profondeur>`, `-verify_return_error`, `-verify_quiet`, `-CRL`, `-crl_download` |
| Certificat client | `-cert`, `-key`, `-pass`, `-cert_chain`, `-build_chain`, `-enable_pha` |
| Agrafage et transparence | `-status` (OCSP), `-ct`, `-ctlogfile` |
| DANE | `-dane_tlsa_domain`, `-dane_tlsa_rrdata`, `-dane_ee_no_namechecks` |
| Session | `-reconnect`, `-sess_out`, `-sess_in`, `-early_data`, `-no_ticket` |
| Clé partagée | `-psk`, `-psk_identity`, `-psk_session` |
| Affichage | `-brief`, `-quiet`, `-showcerts`, `-prexit`, `-state`, `-msg`, `-trace`, `-tlsextdebug`, `-debug` |
| Saisie | `-crlf`, `-ign_eof`, `-nocommands` (désactiver les lettres de commande) |
| Analyse réseau | `-keylogfile` (secrets de session pour Wireshark) |
| Vieux serveurs | `-legacy_server_connect`, `-legacy_renegotiation` (dangereux) |

## `s_server` — serveur TLS d'essai

```bash
openssl s_server -accept 4433 -cert srv.crt -key srv.key -www
```

| Option | Rôle |
| --- | --- |
| `-accept [hôte:]port` · `-port` · `-unix` · `-naccept` | Écoute (4433 par défaut) · socket · nombre de connexions avant l'arrêt |
| `-cert` · `-key` · `-pass` · `-cert_chain` · `-build_chain` | Certificat, clé, chaîne |
| `-servername` · `-cert2` · `-key2` · `-servername_fatal` | Second certificat choisi par le nom demandé (SNI) |
| `-verify <n>` · `-Verify <n>` | Demander · **exiger** un certificat client |
| `-www` · `-WWW` · `-HTTP` | Page d'état · servir les fichiers du dossier courant · idem, en-têtes compris |
| `-rev` | Renvoyer le texte reçu à l'envers |
| `-status` · `-status_file` · `-status_url` | Agrafage OCSP |
| `-early_data` · `-num_tickets` · `-stateless` | TLS 1.3 : données anticipées · tickets · cookies |

Les options de version, d'algorithmes et de débogage sont celles de `s_client`.

## `pkcs12` — fichiers `.p12` et `.pfx`

```bash
openssl pkcs12 -export -inkey srv.key -in srv.crt -certfile ca.crt -name web -passout env:PFX_PASS -out srv.p12
openssl pkcs12 -in srv.p12 -passin env:PFX_PASS -info -noout
openssl pkcs12 -in srv.p12 -passin env:PFX_PASS -nokeys -clcerts -out srv.pem
```

| Lecture | Rôle |
| --- | --- |
| `-info` · `-noout` | Structure et algorithmes · vérifier sans rien écrire |
| `-nokeys` · `-nocerts` · `-clcerts` · `-cacerts` | Sans clés · sans certificats · seulement le certificat final · seulement les autorités |
| `-noenc` | Sortir la clé en clair |
| `-nomacver` · `-twopass` | Ne pas vérifier l'intégrité · deux mots de passe distincts |

| Création (`-export`) | Rôle |
| --- | --- |
| `-inkey` · `-certfile` · `-chain` · `-untrusted` | Clé · certificats en plus · construire la chaîne · intermédiaires |
| `-name` · `-caname` · `-CSP` · `-LMK` | Nom convivial · nom des autorités · fournisseur Microsoft · magasin de la machine |
| `-keypbe` · `-certpbe` · `-macalg` · `-iter` | Chiffrement de la clé · des certificats · condensat du MAC · itérations |
| `-keyex` · `-keysig` | Usage de la clé côté Microsoft |
| `-legacy` | Anciens algorithmes (3DES, RC2), pour lire ou produire un fichier destiné à un vieux système |

## Clés

```bash
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -aes-256-cbc -out rsa.key
openssl genpkey -algorithm ED25519 -out ed.key
openssl pkey -in ed.key -pubout -out ed.pub
openssl pkcs8 -topk8 -in srv.key -v2 aes-256-cbc -passout env:CLE_PASS -out srv-chiffree.key
# La clé et le certificat vont-ils ensemble ? Les deux condensats doivent être identiques
openssl pkey -in srv.key -pubout -outform DER | sha256sum
openssl x509 -in srv.crt -noout -pubkey | openssl pkey -pubin -outform DER | sha256sum
```

| Commande | Options |
| --- | --- |
| `genpkey` | `-algorithm`, `-pkeyopt`, `-paramfile`, `-genparam`, `-pass`, `-<chiffrement>`, `-text`, `-quiet` |
| `pkey` | `-pubin`, `-pubout`, `-text`, `-text_pub`, `-check`, `-pubcheck`, `-traditional`, `-<chiffrement>`, `-ec_conv_form`, `-ec_param_enc` |
| `pkcs8` | `-topk8`, `-nocrypt`, `-v2 <chiffrement>`, `-v2prf`, `-v1`, `-iter`, `-scrypt` (`-scrypt_N`, `-scrypt_r`, `-scrypt_p`), `-traditional` |
| `ecparam` | `-list_curves`, `-name`, `-genkey`, `-check`, `-check_named`, `-param_enc`, `-conv_form` |

## Signer, condenser, chiffrer

```bash
openssl dgst -sha256 -sign srv.key -out fichier.sig fichier
openssl dgst -sha256 -verify srv.pub -signature fichier.sig fichier
openssl pkeyutl -sign -rawin -in fichier -inkey ed.key -out fichier.sig             # Ed25519
openssl pkeyutl -verify -rawin -in fichier -pubin -inkey ed.pub -sigfile fichier.sig
openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -in fichier -out fichier.enc -pass env:CLE
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in fichier.enc -out fichier -pass env:CLE
```

> [!IMPORTANT]
> `enc` n'authentifie pas les données : une modification du fichier chiffré peut passer inaperçue, et la commande refuse les modes qui l'éviteraient (GCM, Poly1305). Pour des fichiers, préférer [[23-gnupg-age/01-gnupg|GnuPG ou age]]. Toujours ajouter `-pbkdf2` : sans lui, la clé est dérivée par une méthode ancienne et faible.

| Commande | Options |
| --- | --- |
| `dgst` | `-list`, `-<condensat>`, `-r` (format coreutils), `-c`, `-hex`, `-binary`, `-xoflen`, `-sign`, `-verify`, `-prverify`, `-signature`, `-sigopt`, `-hmac`, `-mac`, `-macopt` |
| `pkeyutl` | `-sign`, `-verify`, `-verifyrecover`, `-encrypt`, `-decrypt`, `-derive` (avec `-peerkey`), `-inkey`, `-pubin`, `-certin`, `-rawin`, `-digest`, `-sigfile`, `-pkeyopt`, `-kdf`, `-kdflen`, `-hexdump` |
| `enc` | `-e`, `-d`, `-<chiffrement>`, `-ciphers`, `-pass`, `-kfile`, `-pbkdf2`, `-iter`, `-md`, `-K`, `-iv`, `-S`, `-salt`, `-nosalt`, `-nopad`, `-a` (base64), `-A` (sur une ligne), `-p`, `-P` |

### `cms` — messages signés ou chiffrés

```bash
openssl cms -encrypt -aes-256-gcm -binary -outform DER -in fichier -out fichier.p7m srv.crt
openssl cms -decrypt -inform DER -in fichier.p7m -inkey srv.key -out fichier
```

| Domaine | Options |
| --- | --- |
| Opérations | `-sign`, `-verify`, `-resign`, `-encrypt`, `-decrypt`, `-digest_create`, `-digest_verify`, `-compress`, `-uncompress`, `-EncryptedData_encrypt`, `-EncryptedData_decrypt`, `-sign_receipt`, `-data_create`, `-data_out`, `-cmsout` |
| Signature | `-signer`, `-inkey`, `-certfile`, `-md`, `-nodetach` (contenu inclus), `-cades`, `-nocerts`, `-noattr`, `-keyid` |
| Vérification | `-content` (signature détachée), `-CAfile`, `-certsout`, `-noverify`, `-nosigs`, `-nointern` |
| Chiffrement | `-recip`, `-<chiffrement>`, `-keyopt`, `-wrap`, `-secretkey`, `-secretkeyid`, `-pwri_password` |
| Format | `-inform` et `-outform` `SMIME\|PEM\|DER`, `-binary`, `-stream`, `-text`, `-crlfeol`, `-to`, `-from`, `-subject`, `-print` |

`-noverify` ne vérifie plus le signataire : ne l'employer que pour un diagnostic.

## Autorité et révocation

```bash
openssl ca -config ca.cnf -batch -notext -in srv.csr -out srv.crt
openssl ca -config ca.cnf -revoke srv.crt -crl_reason keyCompromise
openssl ca -config ca.cnf -gencrl -out l.crl
openssl ca -config ca.cnf -status 01
openssl crl -in l.crl -noout -nextupdate -crlnumber
openssl ocsp -issuer ca.crt -cert srv.crt -url http://ocsp.corp.exemple.fr -CAfile ca.crt
```

| Commande | Options |
| --- | --- |
| `ca`, signature | `-config`, `-name`, `-in`, `-infiles` (en dernier), `-out`, `-outdir`, `-cert`, `-keyfile`, `-selfsign`, `-ss_cert`, `-days`, `-startdate`, `-enddate`, `-md`, `-subj`, `-extfile`, `-extensions`, `-create_serial`, `-preserveDN`, `-noemailDN`, `-notext`, `-batch` |
| `ca`, révocation | `-revoke`, `-crl_reason`, `-crl_hold`, `-crl_compromise`, `-crl_CA_compromise`, `-gencrl`, `-crldays`, `-crlhours`, `-crlsec`, `-crl_lastupdate`, `-crl_nextupdate`, `-crlexts`, `-status`, `-updatedb`, `-valid` |
| `crl` | `-text`, `-issuer`, `-lastupdate`, `-nextupdate`, `-crlnumber`, `-fingerprint`, `-hash`, `-verify`, `-CAfile`, `-gendelta` |
| `ocsp`, client | `-issuer`, `-cert`, `-serial`, `-url`, `-host`, `-path`, `-header`, `-proxy`, `-timeout`, `-nonce`, `-no_nonce`, `-VAfile`, `-CAfile`, `-text`, `-reqout`, `-respout`, `-respin`, `-validity_period`, `-status_age` |
| `ocsp`, répondeur d'essai | `-index`, `-port`, `-CA`, `-rsigner`, `-rkey`, `-rmd`, `-ndays`, `-nmin`, `-nrequest`, `-multi`, `-resp_no_certs` |
| `ts` (horodatage) | `-query` (`-data`, `-digest`, `-cert`, `-no_nonce`, `-tspolicy`), `-reply` (`-queryfile`, `-signer`, `-inkey`, `-chain`), `-verify` (`-in`, `-CAfile`, `-untrusted`), `-token_in`, `-token_out`, `-text` |

Après une révocation, publier une **nouvelle CRL** : tant qu'elle n'est pas distribuée, les clients acceptent encore le certificat.

## Aléa, dérivation, outils

```bash
openssl rand -hex 32
openssl passwd -6 -stdin < motdepasse.txt
openssl mac -digest SHA256 -macopt key:secret -in fichier HMAC
openssl kdf -keylen 32 -kdfopt digest:SHA2-256 -kdfopt pass:secret -kdfopt salt:sel -kdfopt iter:600000 PBKDF2
openssl storeutl -noout -certs /etc/ssl/certs/ca-certificates.crt        # compter les racines installées
openssl crl2pkcs7 -nocrl -certfile chaine.pem -out chaine.p7b
openssl pkcs7 -in chaine.p7b -print_certs -noout
```

| Commande | Options |
| --- | --- |
| `rand <octets>` | `-hex`, `-base64`, `-out` |
| `passwd` | `-6` (SHA-512), `-5` (SHA-256), `-apr1` (Apache), `-1` (MD5), `-aixmd5`, `-salt`, `-stdin`, `-in`, `-noverify`, `-quiet`, `-table`, `-reverse` |
| `kdf` · `mac` | `-kdfopt`, `-keylen` · `-macopt`, `-in` ; communs : `-digest`, `-cipher`, `-binary`, `-out` |
| `storeutl <uri>` | `-certs`, `-keys`, `-crls`, `-subject`, `-issuer`, `-serial`, `-fingerprint`, `-alias`, `-r`, `-text`, `-noout` |
| `asn1parse` | `-i` (indenter), `-dump`, `-dlimit`, `-offset`, `-length`, `-strparse`, `-genstr`, `-genconf`, `-oid`, `-item`, `-strictpem` |
| `ciphers [filtre]` | `-v`, `-V`, `-s` (seulement utilisables), `-tls1_2`, `-tls1_3`, `-stdname`, `-convert`, `-ciphersuites`, `-psk` |
| `speed [algorithme]` | `-evp`, `-hmac`, `-cmac`, `-aead`, `-decrypt`, `-seconds`, `-bytes`, `-multi`, `-elapsed`, `-mr`, `-primes` |
| `rehash <dossier>` | `-v`, `-n` (garder les liens), `-old`, `-compat` |
| `version` | `-a` (tout), `-v`, `-d` (dossier de configuration), `-m` (modules), `-e`, `-b`, `-p`, `-f`, `-r`, `-c` |
| `info` | `-configdir`, `-modulesdir`, `-enginesdir`, `-seeds`, `-cpusettings` |

### `list` — ce que cette version sait faire

`-commands`, `-options <commande>`, `-providers`, `-disabled`, `-objects`, `-digest-algorithms`, `-cipher-algorithms`, `-mac-algorithms`, `-kdf-algorithms`, `-public-key-algorithms`, `-key-managers`, `-key-exchange-algorithms`, `-kem-algorithms`, `-signature-algorithms`, `-asymcipher-algorithms`, `-encoders`, `-decoders`, `-store-loaders`, `-random-generators`. Affichage : `-1`, `-verbose`, `-select <nom>`.

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
