// Tests de l'application réelle : lance NetWiki dans un profil temporaire et parcourt les fonctions essentielles.
//   npm run test:app   (sous Linux sans écran : xvfb-run -a npx electron --no-sandbox tests/application.js)
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
const { app, clipboard } = require('electron');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');

process.env.NETWIKI_AUTOMATION = '1';
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'netwiki-test-'));
app.setPath('userData', profil);

// Exécuté dans la page. Chaque test lève une erreur en cas d'échec.
const TESTS = async () => {
  const { store, state, actions, search, ensureIndex } = window.__netwiki;
  const $ = (s, r = document) => r.querySelector(s);
  const vrai = (c, m) => { if (!c) throw new Error(m); };
  const egal = (a, b, m) => vrai(a === b, `${m} : obtenu « ${a} », attendu « ${b} »`);
  const attendre = async (f, m, ms = 15000) => {
    for (const fin = Date.now() + ms; Date.now() < fin; ) {
      const r = await f();
      if (r) return r;
      await new Promise((s) => setTimeout(s, 40));
    }
    throw new Error('Délai dépassé : ' + m);
  };
  const bouton = (texte) => [...document.querySelectorAll('.modal button, .modal-backdrop button, dialog button')].find((b) => b.textContent.trim().startsWith(texte));
  const page = async (p) => {
    actions.navigate({ type: 'page', path: p }, { force: true });
    await attendre(() => state.view.path === p && $('.page-body'), 'affichage de ' + p);
  };
  const res = [];
  const test = async (nom, fn) => {
    const t = performance.now();
    try {
      await fn();
      res.push({ nom, ok: true, ms: Math.round(performance.now() - t) });
    } catch (e) {
      res.push({ nom, ok: false, erreur: String((e && e.message) || e) });
    }
  };
  let creee = '';

  await test('le wiki livré est chargé', () => vrai(store.pages.size > 3000 && store.folders.size > 300, `${store.pages.size} pages`));

  await test('recherche : service, faute de frappe et accents', async () => {
    await ensureIndex();
    const chemins = (q) => search(q).slice(0, 10).map((r) => r.page?.path || r.path || r.id);
    vrai(chemins('fail2ban').some((p) => /fail2ban/.test(p)), 'fail2ban : ' + chemins('fail2ban').slice(0, 3));
    vrai(chemins('postgrsql').some((p) => /postgres/i.test(p)), 'faute : ' + chemins('postgrsql').slice(0, 3));
    vrai(chemins('repartition de charge').length > 0, 'sans accents');
  });

  await test('création d’un article dans l’éditeur, puis enregistrement', async () => {
    actions.navigate({ type: 'edit', path: null, draft: { isNew: true, folder: '', title: 'Essai automatique', fm: { title: 'Essai automatique' }, body: '## Partie\n\nTexte zyxwvut.\n\n```bash\nping srv-web-01.corp.exemple.fr 10.0.20.5\n```\n', tags: [] } });
    await attendre(() => $('.editor .cm-content'), 'éditeur');
    $('#ed-f-tags').value = 'essai, réseau';
    $('[data-ed="save"]').click();
    creee = (await attendre(() => state.view.type === 'page' && $('.page h1')?.textContent === 'Essai automatique' && state.view.path, 'article enregistré'));
    const p = store.pages.get(creee);
    egal(p.fm.title, 'Essai automatique', 'titre');
    vrai(p.tags.includes('essai') && /zyxwvut/.test(p.body), 'contenu relu');
  });

  await test('modification : les champs inconnus de l’en-tête sont conservés', async () => {
    const p = store.pages.get(creee);
    await window.netwiki.write(creee, `---\ntitle: Essai automatique\ntags: [essai]\nverifie: 2026-12-01\nversion_testee: Kea 3.0\nsource: https://exemple.org/doc\n---\n\n${p.body}`);
    await actions.reload();
    await page(creee);
    $('[data-act="edit"]').click();
    await attendre(() => $('.editor .cm-content'), 'éditeur');
    $('#ed-f-title').value = 'Essai modifié';
    $('[data-ed="save"]').click();
    await attendre(() => state.view.type === 'page' && $('.page h1')?.textContent === 'Essai modifié', 'article modifié');
    egal(String(store.pages.get(creee).fm.verifie), '2026-12-01', 'verifie');
    egal(store.pages.get(creee).fm.source, 'https://exemple.org/doc', 'source');
  });

  await test('favoris : ajout, étoile, retrait', async () => {
    actions.toggleFav(creee);
    vrai(state.settings.favorites.includes(creee), 'ajouté');
    vrai($('[data-act="fav"]').classList.contains('active'), 'étoile active');
    actions.toggleFav(creee);
    vrai(!state.settings.favorites.includes(creee), 'retiré');
  });

  await test('exemples personnalisés : affichage adapté, fichier intact', async () => {
    actions.openSettings('exemples');
    const champ = await attendre(() => $('#st-ex-interne'), 'paramètres');
    const saisir = (id, v) => { const c = $(id); c.value = v; c.dispatchEvent(new Event('change')); };
    saisir('#st-ex-interne', 'lab.monsite.net');
    saisir('#st-ex-reseau', '172.20.0.0/16');
    saisir('#st-ex-public', 'pas un domaine');
    vrai($('#st-ex-public').classList.contains('invalide') && !state.settings.exemples.public, 'saisie invalide refusée');
    vrai(champ.isConnected, 'fenêtre ouverte');
    (bouton('Fermer')).click();
    await page(creee);
    const code = $('.page-body .code-block');
    egal(code.querySelector('code').textContent.trim(), 'ping srv-web-01.lab.monsite.net 172.20.20.5', 'bloc');
    vrai(code.querySelector('.code-adapte'), 'mention « adapté »');
    vrai(/corp\.exemple\.fr 10\.0\.20\.5/.test(store.pages.get(creee).body), 'article non modifié');
  });

  await test('fiabilité : article vérifié et article non vérifié', async () => {
    const classe = [...store.pages.keys()];
    await page(classe.find((p) => p.startsWith('16-securite/02-crowdsec/03-')));
    vrai($('.fiab.verifie') && /Vérifié le/.test($('.fiab').textContent), 'pastille vérifiée');
    vrai($('.fiab-source')?.dataset.href.startsWith('https://'), 'source');
    await page(classe.find((p) => /^\d\d-[^/]+\/[^/]+\//.test(p) && !store.pages.get(p).fm.verifie));
    vrai(/Pas encore vérifié/.test($('.fiab').textContent), 'pastille neutre');
  });

  await test('dossier : création, déplacement de l’article, favori suivi', async () => {
    const d = await window.netwiki.createFolder('', { title: 'Zone essai', icon: 'folder' });
    await actions.reload();
    actions.toggleFav(creee);
    await actions.move(creee, d);
    const nouveau = [...store.pages.keys()].find((p) => p.startsWith(d + '/'));
    vrai(nouveau && !store.pages.has(creee), 'déplacé');
    vrai(state.settings.favorites.includes(nouveau), 'favori mis à jour');
    creee = nouveau;
  });

  await test('outils : ouverture, calcul en direct, valeurs gardées et erreurs lisibles', async () => {
    const saisir = (id, v) => { const c = $(id); c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); };
    actions.navigate({ type: 'outils' });
    const cartes = [...document.querySelectorAll('[data-outil]')].map((c) => c.dataset.outil);
    vrai(cartes.length >= 9, `${cartes.length} outils`);
    for (const id of cartes) {
      actions.navigate({ type: 'outils', id });
      await attendre(() => $('#ot-resultat, .ot-zone')?.children.length, id);
      if ($('.ot-zone')) continue; // écran construit à partir des articles, testé à part
      vrai(/^(certificat|erreur|expliquer)$/.test(id) || !$('#ot-resultat > .ot-alerte:only-child'), `${id} : ${$('#ot-resultat').textContent.slice(0, 80)}`);
    }
    actions.navigate({ type: 'outils', id: 'sous-reseaux' });
    saisir('#ot-reseau', '192.168.5.9/26');
    await attendre(() => /192\.168\.5\.62/.test($('#ot-resultat').textContent), 'dernière adresse');
    saisir('#ot-reseau', '<img src=x>');
    await attendre(() => $('#ot-resultat > .ot-alerte'), 'erreur affichée');
    saisir('#ot-reseau', '192.168.5.9/26');
    await attendre(() => state.settings.outils['sous-reseaux'].reseau === '192.168.5.9/26', 'valeur gardée');
    actions.navigate({ type: 'outils', id: 'regex' });
    saisir('#ot-texte', 'a'.repeat(40) + '!');
    saisir('#ot-regex', '^(a+)+$');
    await attendre(() => /trop lente/.test($('#ot-resultat').textContent), 'expression trop lente arrêtée');
    vrai(!('certificat' in state.settings.outils), 'certificat non enregistré');
  });

  await test('commandes : danger, retour en arrière, explication', async () => {
    const f = '\n```bash\n';
    await window.netwiki.write(creee, `---\ntitle: Essai\n---\n\n## Installer\n${f}sudo systemctl enable --now nginx\n\`\`\`\n\n## Nettoyer\n${f}rm -rf /srv/<nom>\nping 10.9.8.7\n\`\`\`\n\n1. Premier\n2. Deuxième\n3. Troisième\n\n| Symptôme | Cause |\n| --- | --- |\n| \`zorglub_failed: 42 bulgroz\` | Essai |\n`);
    await actions.reload();
    await page(creee);
    const blocs = document.querySelectorAll('.page-body .code-block');
    egal(document.querySelectorAll('.code-risque').length, 1, 'un seul avertissement');
    vrai(/Efface des données/.test(blocs[1].textContent), 'suppression signalée');
    blocs[0].querySelector('[data-code="retour"]').click();
    vrai(/systemctl disable --now nginx/.test($('.code-retour').textContent), 'commande inverse');
    blocs[0].querySelector('[data-code="expliquer"]').click();
    await attendre(() => $('.modal .ex-j'), 'explication');
    vrai([...document.querySelectorAll('.modal .ex-j')].map((x) => x.textContent).join(' ') === 'sudo systemctl enable --now nginx', 'morceaux');
    bouton('Fermer').click();
    await attendre(() => !$('.modal'), 'fenêtre fermée');
  });

  await test('valeurs de la page, script et étapes cochées', async () => {
    $('[data-act="valeurs"]').click();
    const champs = await attendre(() => $('.modal input[data-i]') && [...document.querySelectorAll('.modal input[data-i]')], 'champs');
    champs.find((c) => c.placeholder === '<nom>').value = 'archives';
    champs.find((c) => c.placeholder === '10.9.8.7').value = '192.0.2.8';
    bouton('Appliquer').click();
    await attendre(() => /rm -rf \/srv\/archives\s+ping 192\.0\.2\.8/.test($('.page-body').textContent), 'commandes adaptées');
    vrai(/<nom>/.test(store.pages.get(creee).body), 'article intact');
    $('[data-act="script"]').click();
    await attendre(() => $('.sc-apercu code'), 'script');
    const script = () => $('.sc-apercu code').textContent;
    vrai(/systemctl enable/.test(script()) && !/rm -rf/.test(script()), 'partie à risque décochée');
    const cases = document.querySelectorAll('.sc-choix input');
    cases[1].click();
    vrai(/# ATTENTION : efface des données[^]*rm -rf \/srv\/archives/.test(script()), 'partie ajoutée avec son avertissement');
    bouton('Fermer').click();
    await attendre(() => !$('.modal'), 'fenêtre fermée');
    $('.etapes button').click();
    document.querySelector('.etape-case').click();
    await page(creee);
    vrai(/Étape 2 sur 3/.test($('.etapes').textContent) && $('.etape-case').checked, 'étape retrouvée');
    actions.navigate({ type: 'home' });
    vrai(/Procédures en cours/.test($('#view').textContent), 'reprise depuis l’accueil');
  });

  await test('erreur collée : l’article et la ligne sont retrouvés', async () => {
    actions.navigate({ type: 'outils', id: 'erreur' });
    const c = $('#ot-message');
    c.value = 'Dec 22 10:00:00 srv app[12]: zorglub_failed: 42 bulgroz';
    c.dispatchEvent(new Event('input', { bubbles: true }));
    (await attendre(() => $('.er-lien'), 'résultat')).click();
    await attendre(() => $('tr.repere'), 'ligne repérée');
    vrai(!state.settings.outils.erreur, 'message non enregistré');
  });

  await test('ports, comparateur et aide au choix répondent avec le contenu livré', async () => {
    const saisir = (sel, v) => {
      $(sel).value = v;
      $(sel).dispatchEvent(new Event('input', { bubbles: true }));
    };
    await actions.navigate({ type: 'outils', id: 'ports' });
    saisir('#po-q', '10051');
    await attendre(() => document.querySelectorAll('.po-table tbody tr').length < 5 && $('.po-table tbody').textContent.includes('Zabbix'), 'port 10051');
    await actions.navigate({ type: 'outils', id: 'choix' });
    saisir('#ch-besoin', 'supervision pour 20 postes, peu de temps');
    await attendre(() => $('.ch-carte.tete blockquote'), 'proposition justifiée');
    $('.ch-comparer').click();
    await attendre(() => document.querySelectorAll('.cp-table thead th').length === 3, 'trois services comparés');
  });

  await test('parcours : lire un article fait avancer', async () => {
    await actions.navigate({ type: 'outils', id: 'parcours' });
    $('[data-p="linux"]').click();
    const premier = await attendre(() => $('.pa-etapes a[data-page]'), 'étapes');
    const p = premier.dataset.page;
    premier.click();
    (await attendre(() => $('[data-act="parcours-suivant"]'), 'suite du parcours')).click();
    await attendre(() => state.view.type === 'page' && state.view.path !== p, 'article suivant');
    vrai(state.settings.lus[p], 'article lu');
  });

  await test('révision : une réponse est retenue', async () => {
    await actions.navigate({ type: 'outils', id: 'revision' });
    (await attendre(() => $('[data-voir]'), 'carte')).click();
    (await attendre(() => $('[data-note="su"]'), 'réponse')).click();
    egal(Object.values(state.settings.revision.cartes).length, 1, 'cartes notées');
  });

  await test('essai Compose : ports fermés par défaut', async () => {
    await actions.navigate({ type: 'outils', id: 'compose' });
    (await attendre(() => $('[data-i]'), 'fichiers')).click();
    await attendre(() => $('.ot-resultat').textContent.includes('127.0.0.1:'), 'fichier Compose');
  });

  await test('note et surlignage : gardés, retrouvés et retirés', async () => {
    await page('02-dns/01-bind9/01-presentation.md');
    const zone = $('.note-perso textarea');
    zone.value = 'Rappel zorglub';
    zone.dispatchEvent(new Event('blur'));
    egal(state.settings.notes['02-dns/01-bind9/01-presentation.md'], 'Rappel zorglub', 'note');
    const p = $('.page-body .md p');
    const debut = p.textContent.trim().slice(0, 20);
    const r = document.createRange();
    r.selectNodeContents(p);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    (await attendre(() => $('.bulle-surligner'), 'bouton Surligner')).click();
    vrai($('mark.surligne'), 'passage surligné');
    await page('00-bienvenue.md');
    await page('02-dns/01-bind9/01-presentation.md');
    vrai([...document.querySelectorAll('mark.surligne')].map((m) => m.textContent).join('').trim().startsWith(debut), 'surlignage retrouvé');
    await actions.navigate({ type: 'outils', id: 'marques' });
    vrai($('.mq-article').textContent.includes('zorglub'), 'note listée');
    $('[data-oter]').click();
    vrai(!state.settings.surlignages['02-dns/01-bind9/01-presentation.md'], 'surlignage retiré');
  });

  await test('intervention : une commande à la fois, puis retour à l’article', async () => {
    await page('08-acces-distant-vpn/03-wireguard/01-presentation-installation.md');
    $('[data-act="intervention"]').click();
    const t = await attendre(() => $('.terrain'), 'mode intervention');
    const avant = t.querySelector('code').textContent;
    t.querySelector('.tr-apres').click();
    vrai(t.querySelector('code').textContent !== avant, 'commande suivante');
    t.querySelector('.tr-fermer').click();
    vrai(!$('.terrain'), 'mode fermé');
  });

  await test('carte des liens, versions et code QR', async () => {
    await actions.navigate({ type: 'outils', id: 'liens' });
    vrai(document.querySelectorAll('.ln-droite [data-centre]').length > 5, 'services qui utilisent PostgreSQL');
    await actions.navigate({ type: 'outils', id: 'versions' });
    vrai($('.vs-etapes li [data-href^="https://"]'), 'notes officielles');
    const p = state.settings && window.__netwiki.store.pages.get('02-dns/01-bind9/01-presentation.md');
    actions.qrPage(p);
    vrai(await attendre(() => $('.modal svg.qr path'), 'code QR'), 'code QR');
    $('.modal .modal-close, .modal [aria-label="Fermer"], .modal header button')?.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await attendre(() => !$('.modal'), 'fenêtre fermée');
  });

  await test('sigles expliqués dans l’article, sans toucher au code ni aux liens', async () => {
    await page('02-dns/01-bind9/01-presentation.md');
    const a = [...document.querySelectorAll('.page-body abbr.sigle')].find((x) => x.textContent === 'DNS');
    vrai(a, 'DNS souligné');
    vrai(!$('.page-body code abbr, .page-body a abbr, .page-body h2 abbr'), 'code, liens et titres intacts');
    a.click();
    vrai($('.bulle-sigle')?.textContent.includes('Domain Name System'), 'explication');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    vrai(!$('.bulle-sigle'), 'bulle fermée');
  });

  await test('recherche sans résultat gardée, faute corrigée oubliée', async () => {
    const taper = async (q) => {
      const c = $('.palette input');
      c.value = q;
      c.dispatchEvent(new Event('input'));
      await new Promise((r) => setTimeout(r, 120));
    };
    const fermer = () => $('.palette input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    actions.openPalette();
    await taper('wireguardzz');
    await taper('wireguard');
    fermer();
    vrai(!state.settings.recherchesVides?.length, 'faute corrigée non gardée');
    await attendre(() => !$('.palette'), 'palette fermée');
    actions.openPalette();
    await taper('qzxjk wvbnq');
    fermer();
    egal(state.settings.recherchesVides[0].q, 'qzxjk wvbnq', 'recherche gardée');
    await actions.navigate({ type: 'outils', id: 'recherches' });
    (await attendre(() => $('.rv-liste [data-rv="ecrire"]'), 'bouton Écrire')).closest('li').querySelector('[data-rv="retirer"]').click();
    egal(state.settings.recherchesVides.length, 0, 'recherche retirée');
  });

  await test('contenu dangereux neutralisé à l’affichage', async () => {
    const { el } = window.__netwiki.renderMarkdown('<img src=x onerror="window.__xss=1"><script>window.__xss=1</script>[a](javascript:alert(1)) `<b>x</b>`', { path: 'x.md' });
    document.body.append(el);
    await new Promise((r) => setTimeout(r, 200));
    vrai(!window.__xss && !el.querySelector('script, [onerror]') && !/javascript:/i.test(el.innerHTML.replace(/<code>.*?<\/code>/g, '')), el.innerHTML);
    egal(el.querySelector('code').textContent, '<b>x</b>', 'code');
    el.remove();
  });

  await window.netwiki.write(creee, '---\ntitle: Essai\n---\n\n```bash\nping srv-web-01.corp.exemple.fr 10.0.20.5\n```\n');
  await actions.reload();
  await page(creee); // laissé à l'écran pour le vrai clic sur « Copier »
  const b = $('.page-body .code-copy');
  b.scrollIntoView({ block: 'center' });
  await new Promise((r) => setTimeout(r, 400));
  const c = b.getBoundingClientRect();
  return { res, creee, clic: { x: Math.round(c.x + c.width / 2), y: Math.round(c.y + c.height / 2) } };
};

let fini = false;
const terminer = (code) => {
  if (fini) return;
  fini = true;
  app.once('quit', () => fs.rmSync(profil, { recursive: true, force: true }));
  app.exit(code);
  try { fs.rmSync(profil, { recursive: true, force: true }); } catch {}
};
setTimeout(() => { console.error('Délai global dépassé.'); terminer(2); }, 110000);

app.on('browser-window-created', (_e, win) => {
  win.webContents.setBackgroundThrottling(false);
  win.webContents.once('did-finish-load', async () => {
    try {
      for (let i = 0; i < 200; i++) {
        if (await win.webContents.executeJavaScript('!!(window.__netwiki && window.__netwiki.store.pages.size)').catch(() => false)) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      win.show();
      win.focus();
      win.webContents.focus(); // le navigateur refuse la copie si la fenêtre n'est pas active
      const { res, creee, clic } = await win.webContents.executeJavaScript(`(${TESTS})()`, true);
      const ajouter = (nom, ok, erreur) => res.push({ nom, ok, erreur });
      // Vrai clic de souris : la copie exige un geste de l'utilisateur.
      for (const type of ['mouseMove', 'mouseDown', 'mouseUp']) win.webContents.sendInputEvent({ type, ...clic, button: 'left', clickCount: 1 });
      await new Promise((r) => setTimeout(r, 600));
      const copie = String(await clipboard.readText());
      ajouter('presse-papiers : commande adaptée', copie.trim() === 'ping srv-web-01.lab.monsite.net 172.20.20.5', copie);
      const disque = path.join(await win.webContents.executeJavaScript('window.netwiki.info().then((i) => i.dataDir)'), creee);
      ajouter('l’article est un vrai fichier Markdown sur le disque', fs.existsSync(disque) && /corp\.exemple\.fr/.test(fs.readFileSync(disque, 'utf8')), disque);
      await new Promise((r) => setTimeout(r, 500));
      const reglages = JSON.parse(fs.readFileSync(path.join(profil, 'settings.json'), 'utf8'));
      ajouter('les réglages sont conservés sur le disque', reglages.exemples?.interne === 'lab.monsite.net' && reglages.exemples?.reseau === '172.20', JSON.stringify(reglages.exemples));
      for (const r of res) console.log(`${r.ok ? 'ok    ' : 'ÉCHEC '} ${r.nom}${r.ok ? '' : ' → ' + r.erreur}`);
      const ko = res.filter((r) => !r.ok).length;
      console.log(`Application : ${res.length - ko}/${res.length} tests réussis.`);
      terminer(ko ? 1 : 0);
    } catch (err) {
      console.error('Échec des tests :', err);
      terminer(2);
    }
  });
});

require('../main.js');
