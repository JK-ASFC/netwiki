---
title: Scrutiny — aide-mémoire des commandes
description: Commandes Scrutiny : relevé immédiat, options du collecteur, test des notifications, journaux de débogage et contrôles smartctl.
tags: [aide-mémoire, scrutiny, smartctl, smart, disque]
icon: terminal
verifie: 2026-12-25
version_testee: Scrutiny 0.11.0
source: https://github.com/AnalogJ/scrutiny
---

Explications : [[01-presentation-installation|présentation et installation]].

```bash
# Relevé immédiat
docker exec scrutiny /opt/scrutiny/bin/scrutiny-collector-metrics run
scrutiny-collector-metrics run --api-endpoint "http://10.0.10.15:8080" --host-id srv-fichiers
scrutiny-collector-metrics run --config /opt/scrutiny/config/collector.yaml
scrutiny-collector-metrics run --debug --log-file /tmp/collecteur.log

# Interface sans Docker
/opt/scrutiny/bin/scrutiny-web-linux-amd64 start --config /opt/scrutiny/config/scrutiny.yaml

# Notification d'essai
curl -X POST http://localhost:8080/api/health/notify

# Ce que voit smartctl
sudo smartctl --scan
sudo smartctl --xall --json /dev/sda
docker logs scrutiny
```
