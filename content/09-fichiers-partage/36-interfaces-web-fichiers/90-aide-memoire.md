---
title: File Browser, Filestash, SFTPGo et Copyparty — aide-mémoire des commandes
description: Commandes File Browser (config init/set/cat, users add/update/ls/rm, rules, cmds), Filestash (docker compose, journaux), SFTPGo (sftpgo serve, initprovider, resetprovider, gen completion ; API REST /api/v2 : token, users, connections, dumpdata, loaddata ; journaux) test de connexion SFTP/FTPS et Copyparty (démarrage, hachage, envoi avec curl et u2c.py) avec exemples.
tags: [aide-mémoire, file browser, filestash, sftpgo, copyparty]
icon: terminal
---

Explications : [[01-file-browser-filestash|File Browser et Filestash]] · [[02-sftpgo|SFTPGo]] · [[04-copyparty|Copyparty]].

```bash
filebrowser config cat -d fb.db ; filebrowser users ls -d fb.db ; filebrowser users update jk --scope /srv/partage/jk -d fb.db ; filebrowser users rm ancien -d fb.db
docker compose -f filestash.yml logs -f
sudo systemctl status sftpgo ; sudo journalctl -u sftpgo -f ; sftpgo initprovider -c /etc/sftpgo ; sftpgo --version
T=$(curl -s -u admin:"$MDP" http://localhost:8080/api/v2/token | jq -r .access_token)
curl -s -H "Authorization: Bearer $T" http://localhost:8080/api/v2/users | jq '.[].username'
curl -s -H "Authorization: Bearer $T" http://localhost:8080/api/v2/connections | jq .
curl -s -H "Authorization: Bearer $T" "http://localhost:8080/api/v2/dumpdata?output-data=1" > sftpgo-config.json
sftp -P 2022 partenaire@sftp.corp.exemple.fr ; lftp -u partenaire -e 'set ftp:ssl-force true; ls; bye' sftp.corp.exemple.fr:2121
```

## Copyparty

```bash
python3 copyparty-sfx.py -c /etc/copyparty.conf                       # démarrer
python3 copyparty-sfx.py --help ; python3 copyparty-sfx.py --help-accounts ; python3 copyparty-sfx.py --help-flags
python3 copyparty-sfx.py --ah-alg argon2 --usernames --ah-cli         # hacher un mot de passe
sudo systemctl reload copyparty ; sudo journalctl -u copyparty -f
curl -H 'PW: jean:MOTDEPASSE' -T rapport.pdf https://fichiers.corp.exemple.fr/prive/
curl -H 'PW: jean:MOTDEPASSE' 'https://fichiers.corp.exemple.fr/prive/?ls=t'
python3 u2c.py -a jean:MOTDEPASSE https://fichiers.corp.exemple.fr/prive/ ./dossier
```
