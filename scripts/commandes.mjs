// Contrôle des commandes citées dans les articles : chaque option longue (« --option ») est comparée aux options
// réelles de l'outil, relevées dans ses pages de manuel, sa complétion ou ses sources officielles.
//   node scripts/commandes.mjs                    tout le wiki
//   node scripts/commandes.mjs fichier.md …       seulement ces articles
//   node scripts/commandes.mjs --depuis origin/main   articles modifiés depuis cette référence Git
//   options : --annotations (avertissements GitHub), --strict (code 1 s'il reste des écarts), --json
// Référence  : docs/catalogue/commandes-options.json, produite par scripts/commandes-reference.py
// Exceptions : docs/catalogue/commandes-exceptions.json — { "outil": { "option": "justification et source" } }
// Limites : seules les options longues des outils connus sont contrôlées, tous sous-commandes confondus ;
// une option acceptée ici existe dans l'outil, mais pas forcément dans la sous-commande citée.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHELLS = new Set(['bash', 'sh', 'shell', 'console', 'zsh']);
const PREFIXES = new Set(['sudo', 'doas', 'env', 'time', 'nohup', 'exec', 'then', 'do', 'else', '!', 'xargs', 'command', 'if', 'while', 'until', 'watch', '$', '#']);
// Outils qui lancent un autre programme : après la cible (image, script, paquet…), les options ne sont plus les leurs.
const LANCEURS = {
  docker: /^(run|exec|create|compose)$/, podman: /^(run|exec|create)$/, nerdctl: /^(run|exec|create|compose)$/, buildah: /^run$/,
  kubectl: /^(exec|run|debug)$/, incus: /^exec$/, lxc: /^exec$/,
};
const EXECUTEURS = new Set(['npx', 'bunx', 'pipx', 'uvx', 'perl', 'node', 'ssh', 'nsenter', 'systemd-run', 'ip', 'strace', 'ltrace', 'gdb', 'watch', 'timeout', 'nice', 'ionice', 'chroot', 'setpriv', 'unshare', 'torsocks', 'proxychains4', 'fakeroot', 'parallel', 'tmux', 'screen', 'flatpak', 'snap', 'distrobox', 'toolbox', 'go', 'java', 'dotnet', 'php', 'su', 'runuser', 'mpirun', 'borgmatic-x']);
const SOUS_EXEC = /^(run|exec|x|dlx|tool)$/; // « bundle exec », « poetry run », « uv run », « npm exec »…
// Options avec valeur séparée, à ne pas confondre avec l'image d'un « docker run ».
const SANS_VALEUR = /^(-[dtiPq]+|--(rm|detach|init|interactive|tty|privileged|read-only|publish-all|no-healthcheck|replace|quiet|oom-kill-disable|stdin|help|env-host|tls-verify|yes|user|now|scope|collect))$/;

/** Découpe un bloc shell en commandes [outil, arguments[], ligne]. */
export function commandes(bloc) {
  const out = [];
  let code = bloc.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, (m, _q, _t, reste) => ' ' + reste + '\n'.repeat(m.split('\n').length - 1));
  code = code.replace(/\\\r?\n/g, ' \u0001').replace(/'[^']*'/g, (m) => 'Q' + '\n'.repeat(m.split('\n').length - 1)).replace(/"(?:[^"\\]|\\.)*"/g, (m) => 'Q' + '\n'.repeat(m.split('\n').length - 1));
  let no = 0;
  for (const brute of code.split('\n')) {
    no++;
    const ligne = brute.replace(/(^|\s)#.*/, '');
    for (const part of ligne.split(/\|\||&&|[;|]|\$\(|[()`]|&(?![\w>])/)) {
      let t = part.replaceAll('\u0001', ' ').split(/\s+/).filter(Boolean);
      while (t.length && (PREFIXES.has(t[0]) || /^[A-Za-z_]\w*=/.test(t[0]))) {
        const p = t.shift();
        if (p === 'sudo') while (t[0]?.startsWith('-')) t = t.slice(/^-[ughpC]$/.test(t[0]) ? 2 : 1);
      }
      if (t.length) out.push([path.basename(t[0]), t.slice(1), no]);
    }
    no += (brute.match(/\u0001/g) || []).length;
  }
  return out;
}

/** Options longues appartenant réellement à l'outil (et non au programme qu'il lance). */
export function optionsDe(outil, args) {
  const out = [];
  const sub = LANCEURS[outil];
  let mode = EXECUTEURS.has(outil) ? 'cible' : 'tout';
  let avant = '';
  for (const a of args) {
    if (a === '--') break;
    const o = /^--([A-Za-z0-9][\w.-]*)/.exec(a);
    if (o) {
      out.push(o[1].replace(/[.-]+$/, ''));
      if (o[1] === 'args') break; // « gdb --args programme … »
    } else if (!a.startsWith('-')) {
      if (mode === 'cible' && !(/^-/.test(avant) && !avant.includes('=') && !SANS_VALEUR.test(avant))) break;
      if (mode === 'tout' && ((sub && sub.test(a)) || (!sub && SOUS_EXEC.test(a) && /^(bundle|poetry|uv|npm|pnpm|yarn|bun|pdm|hatch|direnv|conda|micromamba|devbox|nix|pipenv|rbenv|pyenv|vagrant-x)$/.test(outil)))) mode = a === 'compose' ? 'compose' : 'cible';
      else if (mode === 'compose' && /^(run|exec)$/.test(a)) mode = 'cible';
    }
    avant = a;
  }
  return out;
}

/** Écarts d'un article : options absentes de la référence. */
export function controler(texte, reference, exceptions = {}) {
  const ecarts = [];
  const lignes = texte.split(/\r?\n/);
  let vus = 0;
  for (let i = 0; i < lignes.length; i++) {
    const f = /^(\s*)(```+|~~~+)\s*(\S*)/.exec(lignes[i]);
    if (!f) continue;
    const debut = i + 1;
    let j = debut;
    while (j < lignes.length && !new RegExp(`^\\s*${f[2][0]}{${f[2].length},}\\s*$`).test(lignes[j])) j++;
    if (SHELLS.has(f[3].toLowerCase())) {
      for (const [outil, args, no] of commandes(lignes.slice(debut, j).join('\n'))) {
        const ref = Object.hasOwn(reference, outil) ? reference[outil] : null;
        if (!ref) continue;
        for (const o of optionsDe(outil, args)) {
          vus++;
          if (o === 'help' || o === 'version' || ref.has(o) || (/^(no|with|without)-/.test(o) && ref.has(o.replace(/^\w+-/, ''))) || exceptions[outil]?.[o]) continue;
          ecarts.push({ ligne: debut + no, outil, option: o });
        }
      }
    }
    i = j;
  }
  return { ecarts, vus };
}

export function chargerReference(fichier = path.join(root, 'docs/catalogue/commandes-options.json')) {
  const j = JSON.parse(fs.readFileSync(fichier, 'utf8'));
  return { reference: Object.fromEntries(Object.entries(j.outils).map(([k, v]) => [k, new Set(v.options.split(' '))])), sources: j.outils };
}

function articles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? articles(p) : e.name.endsWith('.md') ? [p] : [];
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const drapeau = (n) => args.includes(n) && args.splice(args.indexOf(n), 1).length > 0;
  const strict = drapeau('--strict');
  const annotations = drapeau('--annotations');
  const json = drapeau('--json');
  const d = args.indexOf('--depuis');
  let fichiers = args;
  if (d >= 0) {
    const base = args[d + 1];
    fichiers = execFileSync('git', ['diff', '--name-only', '-z', '--diff-filter=AMR', `${base}...HEAD`, '--', 'content'], { cwd: root, encoding: 'utf8' })
      .split('\0').filter((f) => f.endsWith('.md')).map((f) => path.join(root, f));
  } else if (!fichiers.length) fichiers = articles(path.join(root, 'content'));
  const { reference, sources } = chargerReference();
  const exceptions = JSON.parse(fs.readFileSync(path.join(root, 'docs/catalogue/commandes-exceptions.json'), 'utf8'));
  const tous = [];
  let vus = 0;
  for (const f of fichiers) {
    const r = controler(fs.readFileSync(f, 'utf8'), reference, exceptions);
    vus += r.vus;
    for (const e of r.ecarts) tous.push({ fichier: path.relative(root, f).replaceAll('\\', '/'), ...e });
  }
  if (json) console.log(JSON.stringify(tous));
  else {
    for (const e of tous) {
      const src = sources[e.outil].source;
      if (annotations) console.log(`::warning file=${e.fichier},line=${e.ligne},title=Option inconnue::« ${e.outil} --${e.option} » est absente de la référence (${src}). Vérifier dans la documentation officielle.`);
      else console.log(` - ${e.fichier}:${e.ligne} → ${e.outil} --${e.option} (${src})`);
    }
    console.log(`Commandes : ${fichiers.length} article(s) · ${vus} option(s) contrôlée(s) sur ${Object.keys(reference).length} outils · ${tous.length} écart(s).`);
  }
  if (strict && tous.length) process.exitCode = 1;
}
