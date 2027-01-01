#!/usr/bin/env node
// AGI Era - DSH desktop profile overlay sync core (Node 24, zero external deps)
// Commands:
//   export  : read live desktop profile -> regenerate overlay/ + manifest.json
//   apply   : read manifest.json -> expand placeholders -> write to target profile
//   check   : verify overlay/ files match manifest.json sha256
//   status  : show live profile vs overlay drift
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const HOME = process.env.USERPROFILE || os.homedir();
const LOCALAPPDATA = process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local');
const DEFAULT_PROFILE = process.env.DSH_PROFILE_DIR || path.join(HOME, '.dsh', 'profiles', 'desktop');

// fwd: Windows path -> forward slashes (DSH config uses '/')
const fwd = p => p.replace(/\\/g, '/');
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const read = p => fs.readFileSync(p);
// Normalize CRLF -> LF so files are byte-identical on every checkout (stable sha256)
const lf = buf => Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
const write = (p, buf) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, lf(buf)); };

// Every managed file: src in repo, dst relative to profile dir, template flag
const FILES = [
  { src: 'overlay/cordis.patch.yml.tpl', dst: 'cordis.patch.yml', template: true },
  { src: 'overlay/package.json', dst: 'package.json', template: false },
  { src: 'overlay/cordis.yml', dst: 'cordis.yml', template: false },
  { src: 'overlay/compatibility.json', dst: 'compatibility.json', template: false },
  { src: 'overlay/pnpm-workspace.yaml', dst: 'pnpm-workspace.yaml', template: false },
  { src: 'overlay/pnpm-lock.yaml', dst: 'pnpm-lock.yaml', template: false },
  { src: 'overlay/clients/dsh-codex-model-effort-selector.client.js',
    dst: 'node_modules/dsh-codex-model-effort-selector/client.js', template: false },
  { src: 'overlay/clients/dsh-device-fleet.client.js',
    dst: 'node_modules/dsh-device-fleet/client.js', template: false },
  { src: 'overlay/clients/dsh-token-bill.client.js',
    dst: 'node_modules/dsh-token-bill/client.js', template: false },
];

// Remove personal quota snapshot from live cordis.patch.yml before templating
function stripQuota(text) {
  const lines = text.split('\n');
  const out = [];
  let skip = false;
  for (const ln of lines) {
    if (ln.trimEnd() === '        quota:') { skip = true; continue; }
    if (skip) {
      if (ln.trim() === '') continue;
      const indent = ln.length - ln.trimStart().length;
      if (indent >= 10) continue;
      skip = false;
    }
    out.push(ln);
  }
  return out.join('\n');
}

function template(text) {
  return text
    .replaceAll(fwd(HOME), '{{USERPROFILE}}')
    .replaceAll(fwd(LOCALAPPDATA), '{{LOCALAPPDATA}}');
}
function expand(text) {
  return text
    .replaceAll('{{USERPROFILE}}', fwd(process.env.TARGET_USERPROFILE || HOME))
    .replaceAll('{{LOCALAPPDATA}}', fwd(process.env.TARGET_LOCALAPPDATA || LOCALAPPDATA));
}

function buildManifest() {
  const files = FILES.map(f => {
    const buf = read(path.join(REPO, f.src));
    return { ...f, sha256: sha256(buf), bytes: buf.length };
  });
  return {
    schema: 1,
    dshVersion: '0.4.0-rc.2',
    license: 'AGPL-3.0-only',
    updated: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
    note: 'quota snapshot stripped; each machine refreshes its own via scripts/refresh_quota.py',
    files,
  };
}

function cmdExport() {
  const prof = process.argv[3] || DEFAULT_PROFILE;
  if (!fs.existsSync(prof)) throw new Error('profile not found: ' + prof);
  // 1. cordis.patch.yml -> template
  let patch = read(path.join(prof, 'cordis.patch.yml')).toString('utf8').replace(/\r\n/g, '\n');
  patch = template(stripQuota(patch));
  write(path.join(REPO, 'overlay/cordis.patch.yml.tpl'), patch);
  // 2. plain config files
  for (const name of ['package.json', 'cordis.yml', 'compatibility.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml']) {
    write(path.join(REPO, 'overlay', name), read(path.join(prof, name)));
  }
  // 3. three patched client.js
  for (const f of FILES.filter(x => x.src.includes('/clients/'))) {
    write(path.join(REPO, f.src), read(path.join(prof, f.dst)));
  }
  const m = buildManifest();
  write(path.join(REPO, 'manifest.json'), JSON.stringify(m, null, 2) + '\n');
  console.log('[export] profile:', prof);
  for (const f of m.files) console.log('  ', f.dst, f.sha256.slice(0, 12), f.bytes + 'B');
}

function cmdApply() {
  const prof = process.argv[3] || DEFAULT_PROFILE;
  const m = JSON.parse(read(path.join(REPO, 'manifest.json')).toString('utf8'));
  let changed = 0;
  for (const f of m.files) {
    const buf = read(path.join(REPO, f.src));
    const actual = sha256(buf);
    if (actual !== f.sha256) throw new Error('manifest sha256 mismatch: ' + f.src);
    let out = buf;
    if (f.template) out = Buffer.from(expand(buf.toString('utf8')), 'utf8');
    const dest = path.join(prof, ...f.dst.split('/'));
    const before = fs.existsSync(dest) ? sha256(read(dest)) : null;
    const after = sha256(out);
    if (before !== after) {
      write(dest, out);
      changed++;
      console.log('[apply] updated:', f.dst);
    } else {
      console.log('[apply] same   :', f.dst);
    }
  }
  console.log(`[apply] done, ${changed}/${m.files.length} files changed -> ${prof}`);
  if (changed > 0) console.log('[apply] RESTART DSH desktop app to load new config/patches.');
}

function cmdCheck() {
  const m = JSON.parse(read(path.join(REPO, 'manifest.json')).toString('utf8'));
  let bad = 0;
  for (const f of m.files) {
    const p = path.join(REPO, f.src);
    if (!fs.existsSync(p)) { console.log('[check] MISSING:', f.src); bad++; continue; }
    const actual = sha256(read(p));
    const ok = actual === f.sha256;
    console.log(`[check] ${ok ? 'OK  ' : 'BAD '} ${f.src} ${actual.slice(0, 12)}`);
    if (!ok) bad++;
  }
  if (bad) { console.error('[check] FAILED:', bad, 'mismatch'); process.exit(1); }
  console.log('[check] ALL', m.files.length, 'files verified');
}

function cmdStatus() {
  const prof = process.argv[3] || DEFAULT_PROFILE;
  const m = JSON.parse(read(path.join(REPO, 'manifest.json')).toString('utf8'));
  let drift = 0;
  for (const f of m.files) {
    const dest = path.join(prof, ...f.dst.split('/'));
    if (!fs.existsSync(dest)) { console.log('[status] ABSENT :', f.dst); drift++; continue; }
    let want = read(path.join(REPO, f.src));
    if (f.template) want = Buffer.from(expand(want.toString('utf8')), 'utf8');
    const same = sha256(lf(want)) === sha256(lf(read(dest)));
    console.log(`[status] ${same ? 'IN-SYNC' : 'DRIFT  '} ${f.dst}`);
    if (!same) drift++;
  }
  console.log('[status] drifted:', drift, '/', m.files.length);
}

const cmd = process.argv[2] || 'check';
const dispatch = { export: cmdExport, apply: cmdApply, check: cmdCheck, status: cmdStatus };
if (!dispatch[cmd]) { console.error('unknown command:', cmd); process.exit(1); }
dispatch[cmd]();
