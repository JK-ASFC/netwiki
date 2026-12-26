---
title: JumpServer — aide-mémoire
description: Commandes jmsctl.sh de JumpServer — installation, démarrage, état, journaux, configuration, sauvegarde, restauration et mise à jour.
tags: [aide-mémoire, jumpserver, bastion, pam]
icon: terminal
---

Explications : [[01-jumpserver|JumpServer]].

À lancer depuis `/opt/jumpserver-installer-<version>`. Configuration : `/opt/jumpserver/config/config.txt`.

```bash
sudo ./jmsctl.sh install
sudo ./jmsctl.sh start
sudo ./jmsctl.sh status
sudo ./jmsctl.sh tail
sudo ./jmsctl.sh restart
sudo ./jmsctl.sh config ssl
sudo ./jmsctl.sh backup
sudo ./jmsctl.sh restore_db /chemin/vers/la-sauvegarde
sudo ./jmsctl.sh check_update
sudo ./jmsctl.sh upgrade
```
