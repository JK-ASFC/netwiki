---
title: Bazel — aide-mémoire des commandes
description: Commandes Bazel avec exemples (build, test, query, info, clean, shutdown).
tags: [aide-mémoire, bazel, compilation]
icon: terminal
---

Explications : [[01-bazel|Bazel]].

```bash
bazel --version
bazel build //:bonjour
bazel test //...
bazel test --test_output=errors //...
bazel query 'deps(//:bonjour)' --noimplicit_deps
bazel query 'rdeps(//..., //:calcul)'
bazel info output_base
bazel clean
bazel shutdown
```
