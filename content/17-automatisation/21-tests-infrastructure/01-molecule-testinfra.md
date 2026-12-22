---
title: Molecule et Testinfra
description: Tester l'automatisation Ansible et l'état des serveurs — Molecule (cadre de test des rôles et collections Ansible : scénarios, pilotes Docker/Podman/Vagrant/délégué, cycle create, converge, idempotence, verify, destroy, vérificateurs Ansible ou Testinfra, intégration CI) et Testinfra (greffon pytest : vérifier paquets, services, ports, fichiers, utilisateurs, commandes sur des hôtes locaux, SSH, Ansible, Docker), installation, exemples et bonnes pratiques.
tags: [molecule, testinfra, ansible, tests, pytest, ci, idempotence]
icon: info
---

Un rôle [[01-ansible/01-presentation-installation|Ansible]] doit être **testé** comme du code : s'applique-t-il sans erreur sur chaque distribution visée, est-il **idempotent** (une deuxième exécution ne change rien), le service attendu fonctionne-t-il vraiment ? **Molecule** orchestre ces tests dans des conteneurs ou des VM jetables ; **Testinfra** vérifie l'état obtenu.

## Installation

```bash
pipx install molecule --include-deps && pipx inject molecule molecule-plugins[docker] pytest-testinfra
```

## Molecule

```bash
cd roles/chrony && molecule init scenario          # dossier molecule/default/
rm molecule/default/create.yml molecule/default/destroy.yml
```

Le squelette créé suppose que vous écrivez vous-même la création des machines. En supprimant `create.yml` et `destroy.yml`, Molecule utilise ceux fournis par le pilote choisi (`docker`, `podman`, `vagrant`…). L'ancienne option `--driver-name` de `init scenario` n'existe plus. Remplacez ensuite `molecule.yml` :

```yaml
# molecule/default/molecule.yml
driver: { name: docker }
platforms:
  - { name: debian12, image: geerlingguy/docker-debian12-ansible, privileged: true, command: /lib/systemd/systemd, volumes: ["/sys/fs/cgroup:/sys/fs/cgroup:rw"], cgroupns_mode: host }
  - { name: rocky9, image: geerlingguy/docker-rockylinux9-ansible, privileged: true, command: /usr/sbin/init, volumes: ["/sys/fs/cgroup:/sys/fs/cgroup:rw"], cgroupns_mode: host }
provisioner: { name: ansible }
verifier: { name: testinfra }
```

```bash
molecule test            # séquence complète, voir le tableau ci-dessous
molecule converge ; molecule login -h rocky9 ; molecule verify ; molecule destroy     # pendant le développement
```

## Testinfra

```python
# molecule/default/tests/test_chrony.py
def test_paquet(host):
    assert host.package("chrony").is_installed

def test_service(host):
    nom = "chronyd" if host.system_info.distribution in ("rocky", "redhat") else "chrony"
    s = host.service(nom)
    assert s.is_running and s.is_enabled

def test_serveur_ntp(host):
    assert "ntp1.corp.exemple.fr" in host.file("/etc/chrony/sources.d/corp.sources").content_string or \
           "ntp1.corp.exemple.fr" in host.file("/etc/chrony.conf").content_string
```

Testinfra s'utilise aussi seul sur des serveurs réels : `pytest --hosts=ssh://admin@srv-web-01 tests/` ou `--hosts=ansible://web --ansible-inventory=inventaire`.

## Séquence de test

| Étape | Rôle |
| --- | --- |
| `dependency` | Installe les rôles et collections de `requirements.yml` |
| `cleanup`, `destroy` | Repart d'un environnement vide |
| `syntax` | Contrôle la syntaxe du playbook |
| `create`, `prepare` | Crée les machines, puis les met dans l'état de départ |
| `converge` | Applique le rôle (`converge.yml`) |
| `idempotence` | Rejoue le rôle : échec si une tâche change encore quelque chose |
| `side_effect` | Provoque un incident (arrêt d'un service, bascule), si le fichier existe |
| `verify` | Lance les contrôles Ansible ou Testinfra |
| `cleanup`, `destroy` | Nettoie |

`molecule matrix test` affiche la séquence réelle du scénario ; `scenario.test_sequence`, dans `molecule.yml`, permet de la réduire.

## Options utiles

```bash
molecule test --all                               # tous les scénarios du rôle
molecule test -s haute-disponibilite              # un seul scénario
molecule test --destroy=never                     # garder les machines pour examiner un échec
molecule converge -- --tags configuration -vv     # après « -- » : options d'ansible-playbook
molecule list --format yaml
molecule reset                                    # vider les dossiers temporaires en cas d'état incohérent
```

Les réglages communs à tous les scénarios se placent dans `.config/molecule/config.yml`, à la racine du dépôt.

## Ce que Testinfra sait vérifier

| Élément | Exemple |
| --- | --- |
| Port à l'écoute | `host.socket("tcp://0.0.0.0:443").is_listening` |
| Droits d'un fichier | `host.file("/etc/shadow").mode == 0o640` |
| Contenu d'un fichier | `host.file("/etc/ssh/sshd_config").contains("^PermitRootLogin no")` |
| Commande | `host.run("nginx -t").rc == 0` |
| Paramètre noyau | `host.sysctl("net.ipv4.ip_forward") == 0` |
| Compte | `host.user("sauvegarde").shell == "/usr/sbin/nologin"` |
| Résolution et accès réseau | `host.addr("depot.corp.exemple.fr").port(443).is_reachable` |
| Point de montage | `host.mount_point("/srv").filesystem == "xfs"` |

```bash
pytest --hosts=srv-web-01,srv-web-02 --ssh-config=~/.ssh/config --sudo tests/
pytest --hosts=docker://inventaire tests/             # conteneur en cours d'exécution
pytest --hosts=ansible://web --ansible-inventory=inventaire --force-ansible tests/
pytest --hosts=ssh://admin@srv-web-01 --nagios -qq tests/      # sortie et code de retour pour la supervision
```

Autres connexions possibles : `podman`, `kubectl`, `lxc`, `chroot`, `salt`, `winrm`, `local`.

## Bonnes pratiques

- Tester le **résultat** (le port répond, la page s'affiche), pas la recopie du playbook.
- Garder un scénario par cas réel : installation neuve, mise à jour, haute disponibilité.
- Lancer `molecule test` dans la CI pour chaque demande de fusion du rôle, et `molecule converge` en local.
- Un conteneur ne remplace pas une VM pour les modules noyau, le pare-feu ou le chiffrement de disque : utiliser alors le pilote `vagrant`.

Suite : [[02-inspec-serverspec-kitchen|InSpec, Serverspec et Test Kitchen]] · [[90-aide-memoire|aide-mémoire]].
