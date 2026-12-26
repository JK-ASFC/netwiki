---
title: octoDNS
description: Gérer ses zones DNS dans des fichiers YAML — installation dans un environnement Python, BIND avec clé TSIG ou fournisseur OVH, simulation, application, import d'une zone, garde-fous, sauvegarde et dépannage.
tags: [octodns, dns, infrastructure as code, git, bind, ovh, yaml]
icon: git-branch
verifie: 2026-12-26
version_testee: octoDNS 1.22.0, octodns-bind 1.1.0
source: https://octodns.readthedocs.io/
---

**octoDNS** décrit les zones DNS dans des fichiers YAML. Il compare ces fichiers à ce qui existe chez le fournisseur, montre les différences, puis les applique. Les fichiers se rangent dans Git : chaque changement est relu et daté.

> [!WARNING]
> octoDNS **supprime** du fournisseur tout enregistrement absent des fichiers. Importer la zone existante avant la première application, et toujours lire la simulation.

[[02-dnscontrol|DNSControl]] fait le même travail avec un fichier JavaScript et un seul programme.

## Installer

```bash
python3 -m venv ~/octodns
source ~/octodns/bin/activate
pip install octodns octodns-bind      # ou octodns-ovh, octodns-cloudflare…
pip freeze > requirements.txt         # fixer les versions
```

## Préparer un serveur BIND

Créer une clé, puis l'autoriser à lire et à modifier la zone :

```bash
tsig-keygen octodns.
```

```text
zone "corp.exemple.fr" {
    type primary;
    file "/var/lib/bind/db.corp.exemple.fr";
    allow-transfer { key "octodns."; };
    allow-update { key "octodns."; };
};
```

## Configurer

```yaml
# production.yaml
manager:
  validators:
    enabled:
      - strict
      - best-practice

providers:
  config:
    class: octodns.provider.yaml.YamlProvider
    directory: ./config
    default_ttl: 3600
    enforce_order: true
  bind:
    class: octodns_bind.BindProvider
    host: 192.168.1.53
    key_name: env/DNS_KEY_NAME
    key_secret: env/DNS_KEY_SECRET
    key_algorithm: hmac-sha256

zones:
  corp.exemple.fr.:
    sources:
      - config
    targets:
      - bind
```

`env/NOM` lit une variable d'environnement : aucun secret dans Git. Le nom de la zone finit par un point.

```yaml
# config/corp.exemple.fr.yaml
'':
  - type: MX
    values:
      - exchange: mail.corp.exemple.fr.
        preference: 10
      - exchange: mail2.corp.exemple.fr.
        preference: 20
  - type: NS
    values:
      - ns1.corp.exemple.fr.
      - ns2.corp.exemple.fr.
  - type: TXT
    value: v=spf1 mx -all
_dmarc:
  type: TXT
  value: v=DMARC1\; p=quarantine
mail:
  type: A
  value: 192.0.2.25
mail2:
  type: A
  value: 192.0.2.26
ns1:
  type: A
  value: 192.0.2.53
ns2:
  type: A
  value: 192.0.2.54
www:
  type: CNAME
  value: mail.corp.exemple.fr.
```

Avec `enforce_order`, les noms suivent l'ordre alphabétique. Le point-virgule d'un TXT s'écrit `\;`. Les contrôles `strict` et `best-practice` réclament au moins deux NS, deux MX, un SPF et un DMARC : les retirer si la zone ne s'y prête pas.

### Fournisseur OVH

```yaml
providers:
  ovh:
    class: octodns_ovh.OvhProvider
    endpoint: ovh-eu
    application_key: env/OVH_APPLICATION_KEY
    application_secret: env/OVH_APPLICATION_SECRET
    consumer_key: env/OVH_CONSUMER_KEY
```

## Importer la zone existante

```bash
octodns-dump --config-file=production.yaml --output-dir import --lenient corp.exemple.fr. bind
```

Relire `import/corp.exemple.fr.yaml`, puis le déplacer dans `config/`. `--lenient` accepte une zone qui ne respecte pas tous les contrôles. La zone doit être nommée dans la configuration : `'*'` ne suffit pas pour cette commande.

## Simuler puis appliquer

```bash
octodns-validate --config-file=production.yaml
octodns-sync --config-file=production.yaml            # montre le plan, ne change rien
octodns-sync --config-file=production.yaml --doit     # applique
```

Relancer la simulation après l'application : elle doit répondre `No changes were planned`.

| Garde-fou | Effet |
| --- | --- |
| Pas de `--doit` | Rien n'est modifié |
| Plus de 30 % de modifications ou de suppressions, dès 10 enregistrements | Refus |
| Changement des NS à la racine | Refus |

`--force` passe outre ces refus : ne l'utiliser qu'après lecture du plan.

## Sauvegarde et mise à jour

- **À sauvegarder** : le dépôt Git, avec un export régulier par `octodns-dump`. Garder les secrets dans un coffre.
- **Mise à jour** : changer les versions dans `requirements.txt`, puis lancer une simulation. Elle ne doit proposer aucun changement.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Suppressions inattendues dans le plan | Enregistrements non importés | Refaire `octodns-dump` et compléter les fichiers |
| Refus de transfert ou de mise à jour | Clé TSIG ou droits de la zone | Vérifier `allow-transfer` et `allow-update` |
| Erreur d'ordre des noms | `enforce_order` actif | Trier les noms ou retirer l'option |
| Erreur sur NS, MX, SPF ou DMARC | Contrôles `strict` et `best-practice` | Corriger la zone ou retirer le contrôle |
| `--force` demandé | NS racine modifiés ou trop de changements | Relire le plan ligne par ligne |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire octoDNS et DNSControl]]
- [[02-dns/01-bind9/01-presentation|BIND9]]
