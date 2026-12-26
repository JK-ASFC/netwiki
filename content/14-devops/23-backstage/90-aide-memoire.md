---
title: Backstage — aide-mémoire des commandes
description: Commandes Backstage avec exemples (création, démarrage, construction, mise à jour).
tags: [aide-mémoire, backstage, portail développeurs]
icon: terminal
---

Explications : [[01-backstage|Backstage]].

```bash
npx @backstage/create-app@latest
yarn start
yarn install --immutable
yarn tsc
yarn build:backend
docker image build . -f packages/backend/Dockerfile --tag backstage
yarn backstage-cli versions:bump
```
