# Test Android de NetWiki

Appareil : Android SDK built for x86_64 — versionCode=10000 minSdk=23 targetSdk=35 versionName=1.0.0 Failed to write while dumping service package: Broken pipe

| | Étape | Détail |
| --- | --- | --- |

![demarrage](01-demarrage.png)


![premier-lancement](02-premier-lancement.png)

| ✅ | Premier lancement : choix des mises à jour | Mises à jour de NetWiki |
| ❌ | Mise à jour proposée au démarrage (version de test 1.0.0) | page.waitForSelector: Timeout 30000ms exceeded. Call log: - waiting for locator('#overlays .modal h3') to be visible  |

![echec](03-echec.png)

| ✅ | Bouton Retour : ferme la fenêtre | fermée |

![accueil](04-accueil.png)

| ✅ | Écran d’accueil |  |

![article](05-article.png)

| ✅ | Ouverture d’un article | Présentation et installation |
| ❌ | Fenêtre Partager / exporter | page.click: Timeout 30000ms exceeded. Call log: - waiting for locator('[data-act="share"]') - locator resolved to <button class="icon-btn" data-act="share" data-tip="Partager ou exporter (PDF)">…</button> - attempting click action - waiting for element to be visible, enabled and stable  |

![echec](06-echec.png)

| ❌ | Enregistrer en PDF (Téléchargements) | page.click: Timeout 30000ms exceeded. Call log: - waiting for locator('[data-v="save"]')  |

![echec](07-echec.png)

| ❌ | Partager le PDF (sélecteur d’Android) | page.click: Timeout 30000ms exceeded. Call log: - waiting for locator('[data-act="share"]') - locator resolved to <button class="icon-btn" data-act="share" data-tip="Partager ou exporter (PDF)">…</button> - attempting click action - waiting for element to be visible, enabled and stable  |

![echec](08-echec.png)

| ❌ | Imprimer (boîte d’impression d’Android) | page.click: Timeout 30000ms exceeded. Call log: - waiting for locator('[data-act="share"]') - locator resolved to <button class="icon-btn" data-act="share" data-tip="Partager ou exporter (PDF)">…</button> - attempting click action - waiting for element to be visible, enabled and stable  |

![echec](09-echec.png)

| ❌ | Partager le texte (Markdown) | page.click: Timeout 30000ms exceeded. Call log: - waiting for locator('[data-act="share"]') - locator resolved to <button class="icon-btn" data-act="share" data-tip="Partager ou exporter (PDF)">…</button> - attempting click action - waiting for element to be visible, enabled and stable  |

![echec](10-echec.png)

| ❌ | Thème clair (barres système) | page.click: Timeout 30000ms exceeded. Call log: - waiting for locator('#btn-theme') - locator resolved to <button id="btn-theme" class="icon-btn" data-tip="Changer de thème">…</button> - attempting click action - waiting for element to be visible, enabled and stable  |

![echec](11-echec.png)


![parametres](12-parametres.png)

| ✅ | Paramètres → Mises à jour |  |
| ❌ | Notification de nouvelle version (tâche de fond) | page.evaluate: Error: Failed to connect to api.github.com/127.0.0.2:443 at returnResult (<anonymous>:955:32) at win.androidBridge.onmessage (<anonymous>:930:21) |

![echec](13-echec.png)


![depuis-notification](14-depuis-notification.png)

| ✅ | Notification touchée → fenêtre de mise à jour | Paramètres |
| ❌ | Téléchargement vérifié (refus d’un APK signé par une autre clé) | page.evaluate: TypeError: Failed to fetch at eval (eval at evaluate (:290:30), <anonymous>:3:32) at UtilityScript.evaluate (<anonymous>:292:16) at UtilityScript.<anonymous> (<anonymous>:1:44) |

![echec](15-echec.png)

| ✅ | Empreinte incorrecte refusée | Empreinte du fichier téléchargé incorrecte : mise à jour annulée. |

![autorisation-installation](16-autorisation-installation.png)

| ✅ | Autorisation « Installer des applications inconnues » |  |

![apres-retour](17-apres-retour.png)

| ✅ | Bouton Retour : article → accueil → sortie | accueil puis application en arrière-plan |

![tiroir-applications](18-tiroir-applications.png)

| ✅ | Icône dans le tiroir d’applications |  |
