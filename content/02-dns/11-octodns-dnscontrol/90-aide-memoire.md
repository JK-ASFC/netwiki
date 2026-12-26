---
title: octoDNS et DNSControl — aide-mémoire
description: Commandes octoDNS et DNSControl — contrôle, simulation, application et import d'une zone DNS décrite dans des fichiers.
tags: [aide-mémoire, octodns, dnscontrol, dns, infrastructure as code]
icon: terminal
---

Explications : [[01-octodns|octoDNS]] et [[02-dnscontrol|DNSControl]].

## octoDNS

```bash
source ~/octodns/bin/activate
octodns-validate --config-file=production.yaml
octodns-sync --config-file=production.yaml
octodns-sync --config-file=production.yaml --doit
octodns-dump --config-file=production.yaml --output-dir import --lenient corp.exemple.fr. bind
```

## DNSControl

```bash
dnscontrol init
dnscontrol check
dnscontrol fmt
dnscontrol preview
dnscontrol push
dnscontrol preview --domains corp.exemple.fr
dnscontrol preview --expect-no-changes
dnscontrol get-zones --format=djs --out=brouillon.js bind corp.exemple.fr
dnscontrol check-creds ovh OVH
```
