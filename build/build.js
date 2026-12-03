#!/usr/bin/env node
/* =====================================================================
   Dhis bogga Xisaabaadka Bilaha oo xogta ka akhri Google Sheet-ka.
   ---------------------------------------------------------------------
   1. Akhri 4-ta tab (CSV) ee sheet-ka la daabacay (Publish to web).
   2. U beddel FASALLADA, BILAHA, XISAABXIDH, hubi xisaabta.
   3. Ku dar src/index.html, qufulo (AES-256-GCM, PBKDF2), qor index.html.
   Haddii xogtu aysan isbeddelin, index.html lama taabto.

   Env:
     SHEET_PUB_URL  link-ga "Publish to web" (sir: GitHub Secret)
     SITE_PASSWORD  password-ka bogga        (sir: GitHub Secret)
   Tijaabo gudaha: node build/build.js --csv-dir <folder> [--out x.html] [--data-out data.js]
     folder-ka waa inuu hayaa Fasallada.csv, Biilasha.csv, Usbuuc.csv, Bisha.csv
   ===================================================================== */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const TABS = { // gid = sheetId-ga tab kasta
  fasallada: { gid: 101, file: 'Fasallada.csv' },
  biilasha:  { gid: 102, file: 'Biilasha.csv' },
  usbuuc:    { gid: 103, file: 'Usbuuc.csv' },
  bisha:     { gid: 104, file: 'Bisha.csv' },
};

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const fail = msg => { console.error('KHALAD: ' + msg); process.exit(1); };

/* ---------- CSV ---------- */
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(f); rows.push(row); row = []; f = '';
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.map(r => r.map(s => s.trim()));
}

function pubCsvUrl(base, gid) {
  // Aqbal link kasta oo "Publish to web" ah (pubhtml, pub?output=csv, ...)
  const m = base.match(/^(https:\/\/docs\.google\.com\/spreadsheets\/d\/e\/[A-Za-z0-9_-]+)\//);
  if (!m) fail('SHEET_PUB_URL ma aha link "Publish to web" (https://docs.google.com/spreadsheets/d/e/.../pub...).');
  return `${m[1]}/pub?gid=${gid}&single=true&output=csv`;
}

async function loadTabs() {
  const dir = opt('--csv-dir');
  const out = {};
  for (const [k, t] of Object.entries(TABS)) {
    let text;
    if (dir) text = fs.readFileSync(path.join(dir, t.file), 'utf8');
    else {
      const base = process.env.SHEET_PUB_URL || fail('SHEET_PUB_URL lama helin.');
      let res;
      for (let n = 1; n <= 4; n++) {
        try { res = await fetch(pubCsvUrl(base, t.gid), { redirect: 'follow' }); if (res.ok) break; }
        catch (e) { res = { ok: false, status: e.message }; }
        await new Promise(r => setTimeout(r, 2000 * n));
      }
      if (!res.ok) fail(`tab-ka ${k} lama soo akhrin karo (${res.status}). Hubi in sheet-ka "Publish to web" la sameeyay.`);
      text = await res.text();
      if (/^\s*<(!doctype|html)/i.test(text)) fail(`tab-ka ${k}: Google wuxuu soo celiyay bog HTML, ma aha CSV. Hubi "Publish to web" → CSV.`);
    }
    const rows = parseCSV(text).filter(r => r.some(c => c !== ''));
    if (!rows.length) fail(`tab-ka ${k} waa madhan yahay.`);
    out[k] = rows;
  }
  return out;
}

/* ---------- helpers ---------- */
const num = (s, where) => {
  if (s == null || s === '') return null;
  const v = Number(String(s).replace(/[$,\s]/g, '').replace(/^\((.*)\)$/, '-$1'));
  if (!Number.isFinite(v)) fail(`${where}: "${s}" ma aha tiro.`);
  return v;
};
const r2 = v => Math.round(v * 100) / 100;
const BIL = /^\d{4}-(0[1-9]|1[0-2])$/;
function checkHeader(rows, tab, expected) {
  const h = rows[0].map(s => s.toLowerCase());
  expected.forEach((e, i) => {
    if (!(h[i] || '').startsWith(e.toLowerCase()))
      fail(`tab-ka ${tab}: tiirka ${String.fromCharCode(65 + i)} waa inuu noqdaa "${e}" (waxaa ku qoran "${rows[0][i] || ''}"). Ha beddelin cinwaannada safka 1aad.`);
  });
  return rows.slice(1);
}

/* ---------- convert ---------- */
function convert(T) {
  const warnings = [];
  const W = s => { warnings.push(s); console.warn('DIGNIIN: ' + s); };

  // Fasallada
  const FASALLADA = {};
  checkHeader(T.fasallada, 'Fasallada', ['Fasal ID', 'Magaca (Carabi)', 'Magaca (Soomaali)', 'Heerka'])
    .forEach((r, i) => {
      const id = r[0]; if (!id) return;
      if (FASALLADA[id]) fail(`Fasallada saf ${i + 2}: "${id}" laba jeer ayuu ku qoran yahay.`);
      if (!['Dhexe', 'Sare'].includes(r[3])) W(`Fasallada: ${id} heerkiisu waa "${r[3]}" (waa inuu noqdaa Dhexe ama Sare).`);
      FASALLADA[id] = { ar: r[1] || id, so: r[2] || id, heer: r[3] || '' };
    });
  if (!Object.keys(FASALLADA).length) fail('Fasallada ma laha fasal.');

  // Biilasha
  const byBil = new Map();
  checkHeader(T.biilasha, 'Biilasha', ['Bisha', 'Fasal ID', 'Ardayda', 'Wadarta', 'La bixiyay', 'Discount', 'Haraaga', 'Balance'])
    .forEach((r, i) => {
      const at = `Biilasha saf ${i + 2}`;
      const [bil, id] = r; if (!bil && !id) return;
      if (!BIL.test(bil)) fail(`${at}: bisha "${bil}" waa inay u qoran tahay sidan 2026-12.`);
      if (!FASALLADA[id]) fail(`${at}: fasalka "${id}" kuma jiro tab-ka Fasallada.`);
      const ard = num(r[2], at) ?? 0, tot = num(r[3], at), paid = num(r[4], at), disc = num(r[5], at), due = num(r[6], at), bal = num(r[7], at);
      if (tot == null || paid == null || due == null) fail(`${at}: Wadarta, La bixiyay iyo Haraaga waa in la buuxiyaa.`);
      const m = byBil.get(bil) || byBil.set(bil, { rows: [], seen: new Set() }).get(bil);
      if (m.seen.has(id)) fail(`${at}: ${id} laba jeer ayuu ku jiraa ${bil}.`);
      m.seen.add(id);
      const diff = r2(tot - paid - (disc || 0) - due);
      if (Math.abs(diff) >= 0.005) W(`Biilasha ${bil} · ${id}: Wadarta ≠ La bixiyay + Discount + Haraaga (farqi ${diff.toFixed(2)}).`);
      const row = [id, ard, tot, paid, due];
      if (disc != null || bal != null) row.push(disc);
      if (bal != null) row.push(bal);
      m.rows.push(row);
    });
  const BILAHA = [...byBil.keys()].sort().map(bil => {
    const [y, mm] = bil.split('-');
    return { bil, xigasho: `Class Invoices Summary Report - ${mm}/${y} - ALSUNNA`, fasallo: byBil.get(bil).rows };
  });
  if (!BILAHA.length) fail('Biilasha ma laha xog.');

  // Xisaabxidh usbuuc
  const WK = ['hore', 'fee_full', 'fee_qayb', 'disc_full', 'disc_qayb', 'baajin_inv', 'baajin_pay', 'mushahar', 'kharash', 'bas', 'beddel', 'shahaado', 'deebaaji'];
  const weeks = new Map();
  checkHeader(T.usbuuc, 'Xisaabxidh Usbuuc', ['Bisha', 'Usbuuc', 'Hadhaa hore', 'Fee dhammaystiran', 'Fee qayb', 'Discount buuxa', 'Discount qayb', 'Qaan sheeg', 'Lacag bixin', 'Mushahar', 'Kharash', 'Lacag bas', 'Lacag beddel', 'Lacag shahaado', 'Deebaaji'])
    .forEach((r, i) => {
      const at = `Xisaabxidh Usbuuc saf ${i + 2}`;
      const bil = r[0]; if (!bil) return;
      if (!BIL.test(bil)) fail(`${at}: bisha "${bil}" waa inay u qoran tahay sidan 2026-12.`);
      const w = num(r[1], at);
      if (![1, 2, 3, 4].includes(w)) fail(`${at}: usbuucu waa inuu noqdaa 1, 2, 3 ama 4.`);
      const m = weeks.get(bil) || weeks.set(bil, {}).get(bil);
      if (m[w]) fail(`${at}: ${bil} usbuuca ${w} laba jeer ayuu ku jiraa.`);
      m[w] = WK.map((k, j) => num(r[j + 2], at) ?? 0);
    });

  // Xisaabxidh bisha
  const XISAABXIDH = [];
  checkHeader(T.bisha, 'Xisaabxidh Bisha', ['Bisha', 'Nambarka', 'Qasnajiga', 'Lacagta la filayay', 'Aan weli', 'Deebaaji lagu bixiyay', 'Bangiga', 'Lacagta la tiriyay', 'Sharaxaad'])
    .forEach((r, i) => {
      const at = `Xisaabxidh Bisha saf ${i + 2}`;
      const bil = r[0]; if (!bil) return;
      if (!BIL.test(bil)) fail(`${at}: bisha "${bil}" waa inay u qoran tahay sidan 2026-12.`);
      const wm = weeks.get(bil);
      if (!wm) { W(`Xisaabxidh ${bil}: usbuucyada lama helin (tab-ka Xisaabxidh Usbuuc). Bishan lama tusin.`); return; }
      const miss = [1, 2, 3, 4].filter(w => !wm[w]);
      if (miss.length) W(`Xisaabxidh ${bil}: usbuuca ${miss.join(', ')} ayaa maqan (0 ayaa loo qaatay).`);
      const o = { bil, lambar: r[1] || '', qasnaji: r[2] || '' };
      WK.forEach((k, j) => { o[k] = [1, 2, 3, 4].map(w => wm[w] ? wm[w][j] : 0); });
      o.la_filayay = num(r[3], at) ?? 0;
      o.aan_bixin = num(r[4], at) ?? 0;
      o.via_deebaaji = num(r[5], at) ?? 0;
      o.bangi = num(r[6], at) ?? 0;
      o.la_tiriyay = num(r[7], at) ?? 0;
      o.sharaxaad = r[8] || '';
      XISAABXIDH.push(o);
      weeks.delete(bil);
    });
  for (const bil of weeks.keys()) W(`Xisaabxidh ${bil}: usbuucyo ayaa jira laakiin safka tab-ka Xisaabxidh Bisha ayaa maqan.`);
  XISAABXIDH.sort((a, b) => a.bil.localeCompare(b.bil));

  return { FASALLADA, BILAHA, XISAABXIDH, warnings };
}

/* ---------- bundle + encrypt ---------- */
function dataJs(d, updated) {
  return '/* Waxaa si toos ah looga dhisay Google Sheet-ka. Ha gacan ku beddelin. */\n' +
    `const FASALLADA = ${JSON.stringify(d.FASALLADA)};\n` +
    `const BILAHA = ${JSON.stringify(d.BILAHA)};\n` +
    `const XISAABXIDH = ${JSON.stringify(d.XISAABXIDH)};\n` +
    `const BUILD_INFO = ${JSON.stringify({ updated, warnings: d.warnings })};\n`;
}

function bundle(data) {
  const src = path.join(ROOT, 'src');
  let h = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  if (!h.includes('<script src="data.js"></script>')) fail('src/index.html ma laha <script src="data.js">.');
  h = h.replace('<script src="data.js"></script>', () => '<script>' + data.replace(/<\/script/gi, '<\\/script') + '</script>');
  for (const f of ['logo-full.png', 'logo-mark.png']) {
    const d = 'data:image/png;base64,' + fs.readFileSync(path.join(src, f)).toString('base64');
    h = h.split(`"${f}"`).join(`"${d}"`);
  }
  return h;
}

function encryptPage(h, pw) {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), iter = 310000;
  const key = crypto.pbkdf2Sync(pw, salt, iter, 32, 'sha256');
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(h, 'utf8'), c.final(), c.getAuthTag()]);
  const mark = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'src', 'logo-mark.png')).toString('base64');
  return fs.readFileSync(path.join(__dirname, 'lock.html'), 'utf8')
    .split('__MARK__').join(mark)
    .replace('__DATA__', JSON.stringify({ s: salt.toString('base64'), i: iv.toString('base64'), n: iter, c: ct.toString('base64') }));
}

(async () => {
  const T = await loadTabs();
  const d = convert(T);
  const outFile = opt('--out') || path.join(ROOT, 'index.html');
  const pw = process.env.SITE_PASSWORD;

  // Fingerprint (xogta + template), lagu xidhay password-ka si aan xog looga garan.
  const plain = dataJs(d, '') + fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8');
  const fp = crypto.createHmac('sha256', pw || 'local').update(plain).digest('hex').slice(0, 32);
  const prev = fs.existsSync(outFile) ? (fs.readFileSync(outFile, 'utf8').match(/<meta name="fp" content="([0-9a-f]+)">/) || [])[1] : null;

  console.log(`Bilaha: ${d.BILAHA.map(b => b.bil + ' (' + b.fasallo.length + ')').join(', ')}`);
  console.log(`Xisaabxidh: ${d.XISAABXIDH.map(x => x.bil).join(', ')}`);
  console.log(`Digniino: ${d.warnings.length}`);

  const updated = new Date().toISOString();
  if (opt('--data-out')) fs.writeFileSync(opt('--data-out'), dataJs(d, updated));
  if (opt('--csv-dir') && !pw) { console.log('(tijaabo: password la\'aan, lama qufulin)'); return; }
  if (!pw) fail('SITE_PASSWORD lama helin.');
  if (prev === fp && !args.includes('--force')) { console.log('Xogtu isma beddelin. Bogga lama taabto.'); return; }

  const page = encryptPage(bundle(dataJs(d, updated)), pw).replace('<head>', `<head><meta name="fp" content="${fp}">`);
  fs.writeFileSync(outFile, page);
  console.log(`index.html waa la cusboonaysiiyay (${Math.round(page.length / 1024)} KB).`);
})().catch(e => fail(e.stack || e.message));
