/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT, 'index.html');
const BASE_URL = 'https://amikom-schedule.vercel.app';
const LASTMOD = '2027-01-02';
const GSC_TOKEN = '29CnmVlPwO8uPHulbQR6KYzol5wqfKfgDzUtH2isZPk';
const GTM_ID = 'GTM-KL3J48FW';

const DAYS = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'];
const DAY_INDEX = { SENIN: 1, SELASA: 2, RABU: 3, KAMIS: 4, JUMAT: 5 };
const TIMES = [
  '07:00 - 08:40',
  '08:50 - 10:30',
  '10:40 - 12:20',
  '13:20 - 15:00',
  '15:30 - 17:10'
];

function getRoomCategory(r) {
  if (r.startsWith('04.')) return 'Gedung 04 (Teori)';
  if (r.startsWith('05.')) return 'Gedung 05 (Teori)';
  if (r.startsWith('06.')) return 'Gedung 06 (Internasional)';
  if (r.startsWith('07.')) return 'Gedung 07 (Teori)';
  if (r.startsWith('L '))  return 'Laboratorium (L)';
  if (r.startsWith('S '))  return 'Studio (S)';
  if (r.startsWith('V'))   return 'Virtual (VL / VR)';
  return 'Lainnya';
}

function getAngkatan(kelas) {
  const m = String(kelas || '').trim().match(/^(\d{2})/);
  return m ? '20' + m[1] : '';
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function titleCaseCourse(s) {
  const str = String(s || '').trim();
  if (str !== str.toUpperCase()) return str;
  const minor = new Set(['dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'yang', 'atau', 'dalam', 'of', 'and', 'to', 'for', 'in']);
  const keepUpper = new Set(['2D', '3D', 'AI', 'API', 'AR', 'VR', 'XR', 'UI', 'UX', 'UI/UX', 'IOT', 'IT', 'IS', 'IP', 'OS', 'DB', 'SQL', 'GIS', 'SIG', 'ERP', 'CRM', 'KPI', 'OKR', 'HR', 'PR', 'PR.', 'ICT', 'TIK', 'PPL', 'RPL', 'K3', 'SDN', 'LAN', 'WAN', 'HTML', 'CSS', 'PHP', 'XML', 'JSON', 'REST', 'II', 'III', 'IV', 'V', 'VI', 'I', 'PKN', 'PAI', 'TK', 'TI', 'SI', 'IF', 'MI', 'DT', 'SE', 'CV', 'NLP', 'ML', 'DL', 'BI', 'BIM', 'CAD', 'KDK', 'KKN', 'MCU', 'PCB', 'PLC', 'VFX', 'CG', 'TCP/IP', 'AWS', 'GCP', 'SEO', 'SEM', 'UMKM', 'CSR', 'PRK', 'B2B', 'B2C']);
  return str.split(/\s+/).map((w, i) => {
    const clean = w.replace(/[()]/g, '');
    if (keepUpper.has(clean)) return w;
    if (i > 0 && minor.has(clean.toLowerCase())) return w.toLowerCase();
    return w.toLowerCase().replace(/(^|[-(/])([a-z])/g, (_, p, c) => p + c.toUpperCase());
  }).join(' ');
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function isDegreeToken(tok) {
  const t = tok.trim();
  if (!t) return false;
  if (/^(Prof|Dr|Ir|H|Hj|Drs|Dra)\.\s+/i.test(t)) return false;
  if (/^[SMDB]\.\s+[A-Z][a-z]{2,}/.test(t)) return false;
  if (t.split(/\s+/).length > 3) return false;
  return /^(A\.Md|A\.P|D\.|S\.|M\.|B\.|Ph\.D|Ed\.D|LL\.M|Sn\.?|Ars\.?|Akt\.?|Apt\.?|Psi\.?|Ak\.?|CA\.?|CRA\.?|CRP\.?|CIA\.?|CMA\.?|CFA\.?|CH\.?|CISA|CISM|GRC|IPM|IPU|SE\.?|SH\.?|ST\.?|SI\.?|MM\.?|MA\.?|MS\.?|MT\.?|MH\.?|MSi\.?|MSc\.?|MKom\.?|MCs\.?|MEng\.?|MDes\.?|MBA\.?|M\.URP|P\.W\.K|Ns\.?)/i.test(t)
    || /^([A-Za-z]{1,4}\.){2,}$/.test(t.replace(/\s+/g, ''));
}

function splitLecturers(raw) {
  const fixed = String(raw || '')
    .replace(/,\s*S\s*,\s*Kom/gi, ', S.Kom')
    .replace(/\bAkt\s*,\s*CA\.,\s*CRA\b/gi, 'Akt., CA., CRA')
    .replace(/\s+/g, ' ')
    .trim();
  const parts = fixed.split(',').map(s => s.trim()).filter(Boolean);
  const out = [];
  let cur = '';
  let seenDegree = false;
  for (const p of parts) {
    const deg = isDegreeToken(p);
    if (!cur) {
      cur = p;
      seenDegree = deg;
    } else if (deg) {
      cur += ', ' + p;
      seenDegree = true;
    } else if (seenDegree) {
      out.push(cur);
      cur = p;
      seenDegree = false;
    } else {
      out.push(cur);
      cur = p;
      seenDegree = false;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function lecturerBaseName(full) {
  return String(full || '').split(',')[0].trim();
}

function lecturerKey(full) {
  return lecturerBaseName(full)
    .toLowerCase()
    .replace(/\b(prof|dr|ir|h|hj|drs|dra)\.\s*/g, '')
    .replace(/\s+s\.[a-z.]+$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function writeFileEnsure(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function cleanDir(relDir) {
  const full = path.join(ROOT, relDir);
  if (fs.existsSync(full)) fs.rmSync(full, { recursive: true, force: true });
}

function sortEntries(list) {
  return [...list].sort((a, b) =>
    (DAY_INDEX[a.h] || 9) - (DAY_INDEX[b.h] || 9) ||
    a.j.localeCompare(b.j) ||
    a.r.localeCompare(b.r) ||
    a.m.localeCompare(b.m)
  );
}

function uniqueSlugs(items, getBase) {
  const used = new Map();
  const map = new Map();
  for (const it of items) {
    const base = slugify(getBase(it));
    let slug = base;
    if (used.has(slug)) {
      const n = used.get(slug) + 1;
      used.set(slug, n);
      slug = `${base}-${n}`;
    } else {
      used.set(slug, 1);
    }
    map.set(it, slug);
  }
  return map;
}

// ============================================================
// SHARED HTML TEMPLATE
// ============================================================
const SHARED_CSS = `
:root {
  --bg: #f5f6fa; --surface: #ffffff; --surface-2: #f8f9fc;
  --border: #e2e8f0; --border-strong: #cbd5e1;
  --text: #0f172a; --text-muted: #64748b;
  --primary: #5b21b6; --primary-hover: #4c1d95; --primary-soft: #ede9fe; --primary-text: #5b21b6;
  --accent: #d97706; --accent-soft: #fef3c7;
  --teal: #0f766e; --teal-soft: #ccfbf1;
  --green: #15803d; --green-soft: #dcfce7;
  --radius: 12px; --radius-sm: 8px;
  --shadow-sm: 0 1px 2px rgba(15,23,42,0.06);
  --shadow-md: 0 4px 12px rgba(15,23,42,0.08);
}
[data-theme="dark"] {
  --bg: #0b1120; --surface: #111827; --surface-2: #1e293b;
  --border: #1f2937; --border-strong: #334155;
  --text: #f1f5f9; --text-muted: #94a3b8;
  --primary: #8b5cf6; --primary-hover: #7c3aed; --primary-soft: rgba(139,92,246,0.18); --primary-text: #c4b5fd;
  --accent: #f59e0b; --accent-soft: rgba(245,158,11,0.16);
  --teal: #2dd4bf; --teal-soft: rgba(45,212,191,0.15);
  --green: #4ade80; --green-soft: rgba(74,222,128,0.14);
  --shadow-sm: 0 1px 2px rgba(0,0,0,0.3); --shadow-md: 0 6px 18px rgba(0,0,0,0.4);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-text-size-adjust: 100%; overflow-x: clip; }
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Arial, sans-serif;
  background: var(--bg); color: var(--text); line-height: 1.5; font-size: 14px;
  min-height: 100vh; overflow-x: clip; -webkit-tap-highlight-color: transparent;
}
a { color: var(--primary-text); text-decoration: none; }
a:hover { text-decoration: underline; }
.topbar {
  background: linear-gradient(135deg, #3b0764 0%, #5b21b6 60%, #6d28d9 100%);
  color: #fff; padding: 14px 20px; box-shadow: var(--shadow-md);
}
.topbar-inner {
  max-width: 1280px; margin: 0 auto; display: flex; flex-wrap: wrap;
  align-items: center; justify-content: space-between; gap: 10px;
}
.brand { display: flex; align-items: center; gap: 10px; color: #fff; }
.brand:hover { text-decoration: none; }
.brand-badge {
  width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
  background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.26);
  display: grid; place-items: center; font-weight: 800; font-size: 15px;
}
.brand-title { font-size: 16px; font-weight: 700; line-height: 1.2; }
.brand-sub { font-size: 11.5px; opacity: 0.85; }
.nav-links { display: flex; gap: 6px; flex-wrap: wrap; }
.nav-btn {
  background: rgba(255,255,255,0.14); color: #fff; border: 1px solid rgba(255,255,255,0.22);
  padding: 6px 11px; border-radius: var(--radius-sm); font-size: 12.5px; font-weight: 600;
  cursor: pointer; touch-action: manipulation; white-space: nowrap;
}
.nav-btn:hover { background: rgba(255,255,255,0.24); text-decoration: none; }
.container {
  max-width: 1280px; margin: 0 auto;
  padding: 18px max(16px, env(safe-area-inset-right)) max(40px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
}
.breadcrumb {
  font-size: 12.5px; color: var(--text-muted); margin-bottom: 12px;
  display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
}
.hero {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 18px 20px; box-shadow: var(--shadow-sm); margin-bottom: 16px;
}
.hero h1 { font-size: 24px; line-height: 1.25; margin-bottom: 6px; letter-spacing: -0.3px; overflow-wrap: anywhere; }
.hero p { color: var(--text-muted); font-size: 14px; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.btn {
  display: inline-flex; align-items: center; gap: 6px; padding: 9px 14px;
  border-radius: var(--radius-sm); font-size: 13px; font-weight: 600;
  border: 1px solid transparent; cursor: pointer; touch-action: manipulation;
}
.btn-primary { background: var(--primary); color: #fff; }
.btn-primary:hover { background: var(--primary-hover); text-decoration: none; }
.btn-outline { background: var(--surface); color: var(--text); border-color: var(--border-strong); }
.btn-outline:hover { border-color: var(--primary); background: var(--surface-2); text-decoration: none; }
.stats {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
  gap: 10px; margin-bottom: 16px;
}
.stat {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 12px 14px; box-shadow: var(--shadow-sm);
}
.stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; color: var(--text-muted); font-weight: 700; }
.stat-val { font-size: 20px; font-weight: 800; margin-top: 2px; }
.card {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  box-shadow: var(--shadow-sm); overflow: hidden; margin-bottom: 16px;
}
.card-head {
  padding: 12px 16px; background: var(--surface-2); border-bottom: 1px solid var(--border);
  display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
}
.card-head h2 { font-size: 15px; font-weight: 800; }
.card-body { padding: 14px 16px; }
.table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { padding: 9px 11px; border-bottom: 1px solid var(--border); text-align: left; vertical-align: top; }
thead th {
  background: var(--surface-2); color: var(--text-muted); font-size: 11px;
  text-transform: uppercase; letter-spacing: 0.4px; font-weight: 700; white-space: nowrap;
}
tbody tr:hover { background: var(--surface-2); }
.badge {
  display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
  font-size: 11.5px; font-weight: 700; white-space: nowrap;
}
.badge-T { background: var(--primary-soft); color: var(--primary-text); }
.badge-P { background: var(--accent-soft); color: var(--accent); }
.badge-day { background: var(--surface-2); color: var(--text); border: 1px solid var(--border-strong); }
.badge-room { background: var(--teal-soft); color: var(--teal); }
.badge-room:hover { text-decoration: underline; }
.matrix { min-width: 720px; border-collapse: separate; border-spacing: 0; }
.matrix th, .matrix td { border-right: 1px solid var(--border); }
.matrix th:first-child, .matrix td.time-col {
  position: sticky; left: 0; z-index: 2; background: var(--surface-2);
  font-weight: 700; white-space: nowrap; width: 112px;
}
.slot-card {
  background: var(--surface-2); border-left: 3.5px solid var(--primary);
  border-radius: 6px; padding: 6px 8px; margin-bottom: 6px; font-size: 11.5px;
}
.slot-card.type-P { border-left-color: var(--accent); }
.slot-card:last-child { margin-bottom: 0; }
.slot-empty { color: var(--text-muted); font-size: 11.5px; opacity: 0.65; text-align: center; padding: 10px 4px; }
.chip-list { display: flex; flex-wrap: wrap; gap: 7px; }
.chip {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px;
  border-radius: 999px; border: 1px solid var(--border-strong); background: var(--surface-2);
  color: var(--text); font-size: 12.5px; font-weight: 600;
}
.chip:hover { border-color: var(--primary); color: var(--primary-text); text-decoration: none; }
.chip span { color: var(--text-muted); font-size: 11px; }
.dir-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: 10px;
}
.dir-card {
  background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius-sm);
  padding: 12px 14px; display: flex; flex-direction: column; gap: 3px; color: var(--text);
}
.dir-card:hover { border-color: var(--primary); text-decoration: none; }
.dir-card strong { font-size: 14px; color: var(--primary-text); overflow-wrap: anywhere; }
.dir-card small { font-size: 12px; color: var(--text-muted); }
.filter-input {
  width: 100%; max-width: 420px; padding: 10px 12px; font-size: 15px;
  border-radius: var(--radius-sm); border: 1px solid var(--border-strong);
  background: var(--surface); color: var(--text);
}
.filter-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
.az-bar { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 12px; }
.az-bar a {
  padding: 4px 9px; border-radius: 6px; border: 1px solid var(--border-strong);
  background: var(--surface-2); font-size: 12px; font-weight: 700; color: var(--text);
}
.az-bar a:hover { border-color: var(--primary); color: var(--primary-text); text-decoration: none; }
.footer {
  margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--border);
  font-size: 12.5px; color: var(--text-muted); display: flex; flex-wrap: wrap;
  justify-content: space-between; gap: 10px;
}
.footer-links { display: flex; flex-wrap: wrap; gap: 12px; }
.scroll-hint { display: none; font-size: 11.5px; color: var(--text-muted); padding: 6px 14px; background: var(--surface-2); border-bottom: 1px solid var(--border); }
.mk-sub { font-size: 11.5px; color: var(--text-muted); }
@media (max-width: 640px) {
  .hero h1 { font-size: 20px; }
  .hero { padding: 14px; }
  .hero-actions .btn { width: 100%; justify-content: center; text-align: center; min-height: 44px; font-size: 12.5px; }
  .filter-input { font-size: 16px; min-height: 44px; max-width: 100%; }
  .az-bar a { min-width: 34px; min-height: 34px; display: inline-flex; align-items: center; justify-content: center; }
  .chip { padding: 7px 11px; }
  .scroll-hint { display: block; }
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .nav-links { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; flex-wrap: nowrap; scrollbar-width: none; }
  .nav-links::-webkit-scrollbar { display: none; }
  .nav-btn { min-height: 38px; display: inline-flex; align-items: center; }
}
`;

function renderPage({ title, description, canonicalPath, keywords, jsonLdList, breadcrumbs, bodyHtml, extraScript = '' }) {
  const canonicalUrl = `${BASE_URL}${canonicalPath}`;
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: b.name,
      item: `${BASE_URL}${b.path}`
    }))
  };
  const ldBlocks = [breadcrumbLd, ...(jsonLdList || [])]
    .map(obj => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join('\n');

  const bcHtml = breadcrumbs
    .map((b, i) => i === breadcrumbs.length - 1
      ? `<span aria-current="page">${esc(b.name)}</span>`
      : `<a href="${esc(b.path)}">${esc(b.name)}</a><span aria-hidden="true">/</span>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="keywords" content="${esc(keywords)}" />
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
<meta name="theme-color" content="#5b21b6" />
<link rel="canonical" href="${esc(canonicalUrl)}" />
<link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />
<meta name="google-site-verification" content="${GSC_TOKEN}" />
<script async src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());</script>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="shortcut icon" href="/favicon.ico" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<meta property="og:type" content="website" />
<meta property="og:locale" content="id_ID" />
<meta property="og:site_name" content="Jadwal Amikom 2026/2027" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(canonicalUrl)}" />
<meta property="og:image" content="${BASE_URL}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${BASE_URL}/og-image.png" />
${ldBlocks}
<style>${SHARED_CSS}</style>
<script>try{if(localStorage.getItem('amikom_theme')==='dark')document.documentElement.setAttribute('data-theme','dark');}catch(e){}</script>
</head>
<body>
<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="/">
      <span class="brand-badge">AM</span>
      <span>
        <span class="brand-title" style="display:block;">Jadwal Amikom 2026/2027</span>
        <span class="brand-sub" style="display:block;">Amikom Jadwal Kuliah Interaktif</span>
      </span>
    </a>
    <nav class="nav-links" aria-label="Direktori Jadwal">
      <a class="nav-btn" href="/">Aplikasi</a>
      <a class="nav-btn" href="/prodi/">Prodi</a>
      <a class="nav-btn" href="/dosen/">Dosen</a>
      <a class="nav-btn" href="/matkul/">Mata Kuliah</a>
      <a class="nav-btn" href="/kelas/">Kelas</a>
      <a class="nav-btn" href="/ruang/">Ruang</a>
      <a class="nav-btn" href="/ruang-kosong/">Ruang Kosong</a>
      <a class="nav-btn" href="/hari/">Hari</a>
      <a class="nav-btn" href="/angkatan/">Angkatan</a>
      <button type="button" class="nav-btn" id="btnTheme">Tema</button>
    </nav>
  </div>
</header>
<main class="container">
  <nav class="breadcrumb" aria-label="Breadcrumb">${bcHtml}</nav>
  ${bodyHtml}
  <footer class="footer">
    <div>Jadwal Perkuliahan Universitas AMIKOM Yogyakarta &bull; Semester Ganjil TA 2026/2027</div>
    <div class="footer-links">
      <a href="/">Pencarian Interaktif</a>
      <a href="/prodi/">Prodi</a>
      <a href="/dosen/">Dosen</a>
      <a href="/matkul/">Matkul</a>
      <a href="/kelas/">Kelas</a>
      <a href="/ruang/">Ruang</a>
      <a href="/ruang-kosong/">Ruang Kosong</a>
      <a href="/hari/">Per Hari</a>
      <a href="/angkatan/">Per Angkatan</a>
    </div>
  </footer>
</main>
<script>
document.getElementById('btnTheme')?.addEventListener('click',function(){
  var r=document.documentElement;
  var n=r.getAttribute('data-theme')==='dark'?'light':'dark';
  r.setAttribute('data-theme',n);
  try{localStorage.setItem('amikom_theme',n);}catch(e){}
});
${extraScript}
</script>
</body>
</html>`;
}

// ============================================================
// MAIN GENERATOR
// ============================================================
const indexHtml = fs.readFileSync(INDEX_PATH, 'utf8');
const dataLine = indexHtml.split(/\r?\n/).find(l => l.startsWith('const DATA = '));
if (!dataLine) throw new Error('const DATA = ... line not found in index.html');
const DATA = JSON.parse(dataLine.replace(/^const DATA = /, '').replace(/;\s*$/, ''));

function parseKelasInfo(kelasStr) {
  const m = String(kelasStr || '').trim().match(/^(\d{2})((?:S1|D3|BC)[A-Z]+?)(\d{2})?-/);
  if (!m) return { ang: '', group: '', num: '', key: '', full: '', short: '' };
  const ang = m[1];
  const group = m[2];
  const num = m[3] || '';
  const shortPrefix = group.replace(/^(S1|D3)/, '');
  return {
    ang,
    group,
    num,
    key: num ? group + num : '',
    full: num ? ang + group + num : '',
    short: num ? shortPrefix + num : ''
  };
}

// Build normalized entity indices
const prodiMap = new Map();
const courseMap = new Map();
const roomMap = new Map();
const dayMap = new Map();
const angMap = new Map();
const kelasMap = new Map(); // full (e.g. '24S1TK01') -> { full, ang, group, num, short, prodi, fak, exact: [], gab: [] }
const gabByAngGroup = new Map(); // `${ang}|${group}` -> []
const dosenMap = new Map(); // lecturerKey -> { display, base, entries: [], aliases: Set }

DATA.forEach((x, idx) => {
  const ki = parseKelasInfo(x.c);
  const row = { ...x, _id: idx, _ang: getAngkatan(x.c), _ki: ki, _lecturers: [] };

  if (!prodiMap.has(x.p)) prodiMap.set(x.p, []);
  prodiMap.get(x.p).push(row);

  if (!courseMap.has(x.m)) courseMap.set(x.m, []);
  courseMap.get(x.m).push(row);

  if (!roomMap.has(x.r)) roomMap.set(x.r, []);
  roomMap.get(x.r).push(row);

  if (!dayMap.has(x.h)) dayMap.set(x.h, []);
  dayMap.get(x.h).push(row);

  if (row._ang) {
    if (!angMap.has(row._ang)) angMap.set(row._ang, []);
    angMap.get(row._ang).push(row);
  }

  if (ki.full) {
    if (!kelasMap.has(ki.full)) {
      kelasMap.set(ki.full, {
        full: ki.full, ang: ki.ang, year: '20' + ki.ang, group: ki.group,
        num: ki.num, key: ki.key, short: ki.short, prodi: x.p, fak: x.f, exact: []
      });
    }
    kelasMap.get(ki.full).exact.push(row);
  } else if (ki.ang && ki.group) {
    const gk = `${ki.ang}|${ki.group}`;
    if (!gabByAngGroup.has(gk)) gabByAngGroup.set(gk, []);
    gabByAngGroup.get(gk).push(row);
  }

  for (const full of splitLecturers(x.d)) {
    const k = lecturerKey(full);
    if (!k) continue;
    if (!dosenMap.has(k)) {
      dosenMap.set(k, { key: k, display: full, base: lecturerBaseName(full), entries: [], seenIds: new Set() });
    }
    const rec = dosenMap.get(k);
    if (full.length > rec.display.length) {
      rec.display = full;
      rec.base = lecturerBaseName(full);
    }
    if (!rec.seenIds.has(idx)) {
      rec.seenIds.add(idx);
      rec.entries.push(row);
    }
    row._lecturers.push(k);
  }
});

const prodiNames = [...prodiMap.keys()].sort((a, b) => a.localeCompare(b));
const courseNames = [...courseMap.keys()].sort((a, b) => a.localeCompare(b));
const roomNames = [...roomMap.keys()].sort((a, b) => a.localeCompare(b));
const dayNames = DAYS.filter(d => dayMap.has(d));
const angNames = [...angMap.keys()].sort((a, b) => b.localeCompare(a));
const dosenList = [...dosenMap.values()].sort((a, b) => a.base.localeCompare(b.base));

const prodiSlugs = uniqueSlugs(prodiNames, s => s);
const courseSlugs = uniqueSlugs(courseNames, s => s);
const roomSlugs = uniqueSlugs(roomNames, s => s);
const dosenSlugs = uniqueSlugs(dosenList.map(d => d.key), k => dosenMap.get(k).base);

function renderScheduleTable(entries, { showProdi = true, showCourse = true, showRoom = true, showDosen = true } = {}) {
  const sorted = sortEntries(entries);
  return `
  <div class="scroll-hint">&#8596; Geser tabel ke kiri/kanan untuk melihat semua kolom</div>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Hari</th>
          <th>Jam</th>
          ${showRoom ? '<th>Ruang</th>' : ''}
          ${showCourse ? '<th>Mata Kuliah</th>' : ''}
          <th>T/P</th>
          <th>Kelas</th>
          ${showDosen ? '<th>Dosen</th>' : ''}
          ${showProdi ? '<th>Prodi</th>' : ''}
        </tr>
      </thead>
      <tbody>
        ${sorted.map(x => `
        <tr>
          <td><a class="badge badge-day" href="/hari/${x.h.toLowerCase()}/">${esc(x.h)}</a></td>
          <td style="white-space:nowrap;font-weight:600;">${esc(x.j)}</td>
          ${showRoom ? `<td><a class="badge badge-room" href="/ruang/${roomSlugs.get(x.r)}/">${esc(x.r)}</a></td>` : ''}
          ${showCourse ? `<td><a style="font-weight:700;" href="/matkul/${courseSlugs.get(x.m)}/">${esc(titleCaseCourse(x.m))}</a><div class="mk-sub">Kode: ${esc(x.k)} &bull; Hal. ${x.pg}</div></td>` : ''}
          <td><span class="badge badge-${x.t}">${x.t === 'T' ? 'Teori' : 'Praktikum'}</span></td>
          <td style="font-family:ui-monospace,monospace;font-size:12px;">${x._ki && x._ki.full ? `<a href="/kelas/${x._ki.full.toLowerCase()}/">${esc(x.c)}</a>` : esc(x.c)}</td>
          ${showDosen ? `<td>${x._lecturers.map(k => `<a href="/dosen/${dosenSlugs.get(k)}/">${esc(dosenMap.get(k).base)}</a>`).join(', ')}</td>` : ''}
          ${showProdi ? `<td><a href="/prodi/${prodiSlugs.get(x.p)}/">${esc(x.p)}</a></td>` : ''}
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

// Clean output folders
['prodi', 'dosen', 'matkul', 'ruang', 'hari', 'angkatan', 'kelas', 'ruang-kosong'].forEach(cleanDir);

const sitemapEntries = [
  { loc: `${BASE_URL}/`, priority: '1.0', changefreq: 'daily' }
];

// ============================================================
// 1. PRODI HUB + 19 PAGES
// ============================================================
writeFileEnsure('prodi/index.html', renderPage({
  title: 'Daftar Jadwal Program Studi Amikom 2026/2027 | Jadwal Amikom',
  description: `Direktori lengkap jadwal 19 program studi Universitas AMIKOM Yogyakarta TA 2026/2027: Informatika, Sistem Informasi, Teknik Komputer, Ilmu Komunikasi, Akuntansi, dan lainnya.`,
  canonicalPath: '/prodi/',
  keywords: 'Jadwal Amikom, Amikom Jadwal, jadwal prodi amikom, jadwal informatika amikom, jadwal sistem informasi amikom, jadwal teknik komputer amikom',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Program Studi', path: '/prodi/' }],
  jsonLdList: [{
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: 'Daftar Program Studi Jadwal Amikom 2026/2027',
    numberOfItems: prodiNames.length,
    itemListElement: prodiNames.map((p, i) => ({
      '@type': 'ListItem', position: i + 1, name: p, url: `${BASE_URL}/prodi/${prodiSlugs.get(p)}/`
    }))
  }],
  bodyHtml: `
  <section class="hero">
    <h1>Jadwal Per Program Studi AMIKOM 2026/2027</h1>
    <p>Pilih program studi untuk melihat seluruh jadwal kuliah, mata kuliah, dosen pengampu, dan ruang kelas.</p>
    <div class="hero-actions">
      <input type="search" class="filter-input" id="dirFilter" placeholder="Cari program studi (mis. Informatika, Komunikasi)..." />
      <a class="btn btn-primary" href="/?tab=all">Buka Filter Interaktif &rarr;</a>
    </div>
  </section>
  <div class="card"><div class="card-body"><div class="dir-grid" id="dirGrid">
    ${prodiNames.map(p => {
      const list = prodiMap.get(p);
      const fak = list[0].f;
      const mks = new Set(list.map(x => x.m)).size;
      const rms = new Set(list.map(x => x.r)).size;
      return `<a class="dir-card" data-q="${esc((p + ' ' + fak).toLowerCase())}" href="/prodi/${prodiSlugs.get(p)}/">
        <strong>${esc(p)}</strong>
        <small>${esc(fak)}</small>
        <small>${list.length} sesi &bull; ${mks} matkul &bull; ${rms} ruang</small>
      </a>`;
    }).join('')}
  </div></div></div>`,
  extraScript: `document.getElementById('dirFilter')?.addEventListener('input',function(e){var q=e.target.value.trim().toLowerCase();document.querySelectorAll('#dirGrid .dir-card').forEach(function(c){c.style.display=!q||c.dataset.q.includes(q)?'':'none';});});`
}));
sitemapEntries.push({ loc: `${BASE_URL}/prodi/`, priority: '0.9', changefreq: 'weekly' });

for (const p of prodiNames) {
  const slug = prodiSlugs.get(p);
  const list = prodiMap.get(p);
  const fak = list[0].f;
  const mks = [...new Set(list.map(x => x.m))].sort();
  const rms = [...new Set(list.map(x => x.r))].sort();
  const angs = [...new Set(list.map(x => x._ang).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  const dosKeys = [...new Set(list.flatMap(x => x._lecturers))].sort((a, b) => dosenMap.get(a).base.localeCompare(dosenMap.get(b).base));

  writeFileEnsure(`prodi/${slug}/index.html`, renderPage({
    title: `Jadwal ${p} Amikom 2026/2027 (${list.length} Sesi) | Jadwal Amikom`,
    description: `Jadwal kuliah ${p} (${fak}) Universitas AMIKOM Yogyakarta TA 2026/2027. Menampilkan ${list.length} sesi, ${mks.length} mata kuliah, ${dosKeys.length} dosen, dan ${rms.length} ruang.`,
    canonicalPath: `/prodi/${slug}/`,
    keywords: `jadwal ${p.toLowerCase()} amikom, jadwal amikom ${p.toLowerCase()}, amikom jadwal ${p.toLowerCase()}, kuliah ${p.toLowerCase()} amikom 2026 2027`,
    breadcrumbs: [
      { name: 'Beranda', path: '/' },
      { name: 'Program Studi', path: '/prodi/' },
      { name: p, path: `/prodi/${slug}/` }
    ],
    jsonLdList: [{
      '@context': 'https://schema.org', '@type': 'WebPage',
      name: `Jadwal ${p} Amikom 2026/2027`,
      about: { '@type': 'EducationalOccupationalProgram', name: p, provider: { '@type': 'CollegeOrUniversity', name: 'Universitas AMIKOM Yogyakarta' } },
      inLanguage: 'id-ID'
    }],
    bodyHtml: `
    <section class="hero">
      <h1>Jadwal ${esc(p)} AMIKOM 2026/2027</h1>
      <p>${esc(fak)} &bull; Semester Ganjil TA 2026/2027 &bull; Angkatan ${esc(angs.join(', '))}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/?tab=all&amp;prodi=${encodeURIComponent(p)}">Filter di Jadwal Interaktif &rarr;</a>
        <a class="btn btn-outline" href="/prodi/">Semua Program Studi</a>
      </div>
    </section>
    <div class="stats">
      <div class="stat"><div class="stat-label">Total Sesi</div><div class="stat-val">${list.length}</div></div>
      <div class="stat"><div class="stat-label">Mata Kuliah</div><div class="stat-val">${mks.length}</div></div>
      <div class="stat"><div class="stat-label">Dosen</div><div class="stat-val">${dosKeys.length}</div></div>
      <div class="stat"><div class="stat-label">Ruang Aktif</div><div class="stat-val">${rms.length}</div></div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Tabel Jadwal Lengkap ${esc(p)}</h2></div>
      ${renderScheduleTable(list, { showProdi: false })}
    </div>
    <div class="card">
      <div class="card-head"><h2>Mata Kuliah ${esc(p)} (${mks.length})</h2></div>
      <div class="card-body"><div class="chip-list">
        ${mks.map(m => `<a class="chip" href="/matkul/${courseSlugs.get(m)}/">${esc(titleCaseCourse(m))}</a>`).join('')}
      </div></div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Dosen Pengampu ${esc(p)} (${dosKeys.length})</h2></div>
      <div class="card-body"><div class="chip-list">
        ${dosKeys.map(k => `<a class="chip" href="/dosen/${dosenSlugs.get(k)}/">${esc(dosenMap.get(k).base)}</a>`).join('')}
      </div></div>
    </div>`
  }));
  sitemapEntries.push({ loc: `${BASE_URL}/prodi/${slug}/`, priority: '0.9', changefreq: 'weekly' });
}

// ============================================================
// 2. DOSEN HUB + INDIVIDUAL LECTURER PAGES
// ============================================================
const dosenLetters = [...new Set(dosenList.map(d => (d.base.replace(/^(Prof|Dr|Ir|H|Hj|Drs|Dra)\.\s*/gi, '')[0] || '#').toUpperCase()))].sort();

writeFileEnsure('dosen/index.html', renderPage({
  title: `Daftar Jadwal Dosen Amikom 2026/2027 (${dosenList.length} Dosen) | Jadwal Amikom`,
  description: `Cari jadwal mengajar ${dosenList.length} dosen Universitas AMIKOM Yogyakarta TA 2026/2027 lengkap dengan mata kuliah, kelas, ruang, dan jam kuliah.`,
  canonicalPath: '/dosen/',
  keywords: 'jadwal dosen amikom, daftar dosen amikom, jadwal amikom dosen, amikom jadwal mengajar dosen 2026 2027',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Dosen', path: '/dosen/' }],
  jsonLdList: [{
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: 'Daftar Dosen AMIKOM 2026/2027',
    numberOfItems: dosenList.length
  }],
  bodyHtml: `
  <section class="hero">
    <h1>Jadwal Mengajar Dosen AMIKOM 2026/2027</h1>
    <p>Direktori ${dosenList.length} dosen Universitas AMIKOM Yogyakarta. Klik nama dosen untuk melihat seluruh jadwal mengajar, mata kuliah, dan ruang kelas.</p>
    <div class="hero-actions">
      <input type="search" class="filter-input" id="dirFilter" placeholder="Cari nama dosen (mis. Kusrini, Andi Sunyoto)..." />
      <a class="btn btn-primary" href="/?tab=all">Pencarian Fuzzy &rarr;</a>
    </div>
  </section>
  <div class="card"><div class="card-body">
    <div class="az-bar">${dosenLetters.map(l => `<a href="#L-${l}">${l}</a>`).join('')}</div>
    ${dosenLetters.map(l => {
      const grp = dosenList.filter(d => (d.base.replace(/^(Prof|Dr|Ir|H|Hj|Drs|Dra)\.\s*/gi, '')[0] || '#').toUpperCase() === l);
      return `<section class="az-sec" id="L-${l}" style="margin-bottom:18px;">
        <h2 style="font-size:15px;margin-bottom:8px;color:var(--primary-text);">${l}</h2>
        <div class="dir-grid">
          ${grp.map(d => {
            const mks = new Set(d.entries.map(x => x.m)).size;
            return `<a class="dir-card" data-q="${esc((d.display + ' ' + d.base).toLowerCase())}" href="/dosen/${dosenSlugs.get(d.key)}/">
              <strong>${esc(d.base)}</strong>
              <small>${esc(d.display)}</small>
              <small>${d.entries.length} sesi &bull; ${mks} matkul</small>
            </a>`;
          }).join('')}
        </div>
      </section>`;
    }).join('')}
  </div></div>`,
  extraScript: `document.getElementById('dirFilter')?.addEventListener('input',function(e){var q=e.target.value.trim().toLowerCase();document.querySelectorAll('.az-sec').forEach(function(sec){var vis=0;sec.querySelectorAll('.dir-card').forEach(function(c){var ok=!q||c.dataset.q.includes(q);c.style.display=ok?'':'none';if(ok)vis++;});sec.style.display=vis?'':'none';});});`
}));
sitemapEntries.push({ loc: `${BASE_URL}/dosen/`, priority: '0.9', changefreq: 'weekly' });

for (const d of dosenList) {
  const slug = dosenSlugs.get(d.key);
  const mks = [...new Set(d.entries.map(x => x.m))].sort();
  const prodis = [...new Set(d.entries.map(x => x.p))].sort();
  const days = DAYS.filter(h => d.entries.some(x => x.h === h));
  const cleanSearchName = d.base.replace(/^(?:(?:Prof|Dr|Ir|H|Hj|Drs|Dra)\.\s*)+/gi, '').trim();
  const hasTitleDiff = cleanSearchName.toLowerCase() !== d.base.toLowerCase();

  writeFileEnsure(`dosen/${slug}/index.html`, renderPage({
    title: hasTitleDiff
      ? `Jadwal ${d.base} (${cleanSearchName}) Amikom 2026/2027 | Jadwal Amikom`
      : `Jadwal ${d.base} Amikom 2026/2027 | Jadwal Dosen Amikom`,
    description: `Jadwal mengajar ${d.display}${hasTitleDiff ? ' (' + cleanSearchName + ')' : ''} di Universitas AMIKOM Yogyakarta TA 2026/2027 (${d.entries.length} sesi, hari ${days.join(', ')}): ${mks.slice(0, 4).map(titleCaseCourse).join(', ')}.`,
    canonicalPath: `/dosen/${slug}/`,
    keywords: `${d.base}, jadwal ${d.base}, ${cleanSearchName} amikom, jadwal ${cleanSearchName} amikom, dosen amikom, jadwal amikom`,
    breadcrumbs: [
      { name: 'Beranda', path: '/' },
      { name: 'Dosen', path: '/dosen/' },
      { name: d.base, path: `/dosen/${slug}/` }
    ],
    jsonLdList: [{
      '@context': 'https://schema.org', '@type': 'Person',
      name: d.display,
      alternateName: [d.base, cleanSearchName],
      jobTitle: 'Dosen',
      affiliation: { '@type': 'CollegeOrUniversity', name: 'Universitas AMIKOM Yogyakarta' },
      knowsAbout: mks.map(titleCaseCourse)
    }],
    bodyHtml: `
    <section class="hero">
      <h1>Jadwal ${esc(d.base)}${hasTitleDiff ? ` (${esc(cleanSearchName)})` : ''} — AMIKOM 2026/2027</h1>
      <p>${esc(d.display)} &bull; Mengajar di ${prodis.map(p => `<a href="/prodi/${prodiSlugs.get(p)}/">${esc(p)}</a>`).join(', ')}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/?tab=all&amp;q=${encodeURIComponent(cleanSearchName)}">Buka di Jadwal Interaktif &rarr;</a>
        <a class="btn btn-outline" href="/dosen/">Semua Dosen</a>
      </div>
    </section>
    <div class="stats">
      <div class="stat"><div class="stat-label">Total Sesi</div><div class="stat-val">${d.entries.length}</div></div>
      <div class="stat"><div class="stat-label">Mata Kuliah</div><div class="stat-val">${mks.length}</div></div>
      <div class="stat"><div class="stat-label">Hari Mengajar</div><div class="stat-val">${days.length}</div></div>
      <div class="stat"><div class="stat-label">Program Studi</div><div class="stat-val">${prodis.length}</div></div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Jadwal Mengajar Lengkap</h2></div>
      ${renderScheduleTable(d.entries, { showDosen: true })}
    </div>
    <div class="card">
      <div class="card-head"><h2>Mata Kuliah yang Diampu</h2></div>
      <div class="card-body"><div class="chip-list">
        ${mks.map(m => `<a class="chip" href="/matkul/${courseSlugs.get(m)}/">${esc(titleCaseCourse(m))}</a>`).join('')}
      </div></div>
    </div>`
  }));
  sitemapEntries.push({ loc: `${BASE_URL}/dosen/${slug}/`, priority: '0.8', changefreq: 'weekly' });
}

// ============================================================
// 3. MATA KULIAH HUB + 381 PAGES
// ============================================================
const mkLetters = [...new Set(courseNames.map(m => (titleCaseCourse(m)[0] || '#').toUpperCase()))].sort();

writeFileEnsure('matkul/index.html', renderPage({
  title: `Daftar Mata Kuliah Amikom 2026/2027 (${courseNames.length} Matkul) | Jadwal Amikom`,
  description: `Direktori ${courseNames.length} mata kuliah Universitas AMIKOM Yogyakarta Semester Ganjil TA 2026/2027 lengkap dengan jadwal, kelas, ruang, dan dosen pengampu.`,
  canonicalPath: '/matkul/',
  keywords: 'jadwal mata kuliah amikom, daftar matkul amikom, jadwal amikom, amikom jadwal kuliah 2026 2027',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Mata Kuliah', path: '/matkul/' }],
  jsonLdList: [{
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: 'Daftar Mata Kuliah AMIKOM 2026/2027',
    numberOfItems: courseNames.length
  }],
  bodyHtml: `
  <section class="hero">
    <h1>Daftar Mata Kuliah AMIKOM 2026/2027</h1>
    <p>${courseNames.length} mata kuliah dari 19 program studi. Klik mata kuliah untuk melihat seluruh jadwal kelas, ruang, dan dosen pengampunya.</p>
    <div class="hero-actions">
      <input type="search" class="filter-input" id="dirFilter" placeholder="Cari mata kuliah atau kode MK (mis. Struktur Data, ST015)..." />
      <a class="btn btn-primary" href="/?tab=all">Buka Pencarian Fuzzy &rarr;</a>
    </div>
  </section>
  <div class="card"><div class="card-body">
    <div class="az-bar">${mkLetters.map(l => `<a href="#M-${l}">${l}</a>`).join('')}</div>
    ${mkLetters.map(l => {
      const grp = courseNames.filter(m => (titleCaseCourse(m)[0] || '#').toUpperCase() === l);
      return `<section class="az-sec" id="M-${l}" style="margin-bottom:18px;">
        <h2 style="font-size:15px;margin-bottom:8px;color:var(--primary-text);">${l}</h2>
        <div class="dir-grid">
          ${grp.map(m => {
            const list = courseMap.get(m);
            const kodes = [...new Set(list.map(x => x.k))].join(', ');
            const prodis = [...new Set(list.map(x => x.p))].join(', ');
            return `<a class="dir-card" data-q="${esc((m + ' ' + kodes + ' ' + prodis).toLowerCase())}" href="/matkul/${courseSlugs.get(m)}/">
              <strong>${esc(titleCaseCourse(m))}</strong>
              <small>Kode: ${esc(kodes)} &bull; ${list.length} kelas</small>
              <small>${esc(prodis)}</small>
            </a>`;
          }).join('')}
        </div>
      </section>`;
    }).join('')}
  </div></div>`,
  extraScript: `document.getElementById('dirFilter')?.addEventListener('input',function(e){var q=e.target.value.trim().toLowerCase();document.querySelectorAll('.az-sec').forEach(function(sec){var vis=0;sec.querySelectorAll('.dir-card').forEach(function(c){var ok=!q||c.dataset.q.includes(q);c.style.display=ok?'':'none';if(ok)vis++;});sec.style.display=vis?'':'none';});});`
}));
sitemapEntries.push({ loc: `${BASE_URL}/matkul/`, priority: '0.9', changefreq: 'weekly' });

for (const m of courseNames) {
  const slug = courseSlugs.get(m);
  const nice = titleCaseCourse(m);
  const list = courseMap.get(m);
  const kodes = [...new Set(list.map(x => x.k))].sort();
  const prodis = [...new Set(list.map(x => x.p))].sort();
  const dosKeys = [...new Set(list.flatMap(x => x._lecturers))];

  writeFileEnsure(`matkul/${slug}/index.html`, renderPage({
    title: `Jadwal ${nice} Amikom 2026/2027 (${kodes[0]}) | Jadwal Amikom`,
    description: `Jadwal kuliah ${nice} (kode ${kodes.join(', ')}) di Universitas AMIKOM Yogyakarta TA 2026/2027: ${list.length} sesi untuk prodi ${prodis.join(', ')}.`,
    canonicalPath: `/matkul/${slug}/`,
    keywords: `${nice}, jadwal ${nice} amikom, ${kodes.join(', ')}, mata kuliah amikom, jadwal amikom, amikom jadwal`,
    breadcrumbs: [
      { name: 'Beranda', path: '/' },
      { name: 'Mata Kuliah', path: '/matkul/' },
      { name: nice, path: `/matkul/${slug}/` }
    ],
    jsonLdList: [{
      '@context': 'https://schema.org', '@type': 'Course',
      name: nice,
      courseCode: kodes.join(', '),
      inLanguage: 'id-ID',
      provider: { '@type': 'CollegeOrUniversity', name: 'Universitas AMIKOM Yogyakarta' }
    }],
    bodyHtml: `
    <section class="hero">
      <h1>Jadwal ${esc(nice)} — AMIKOM 2026/2027</h1>
      <p>Kode MK: <strong>${esc(kodes.join(', '))}</strong> &bull; Program Studi: ${prodis.map(p => `<a href="/prodi/${prodiSlugs.get(p)}/">${esc(p)}</a>`).join(', ')}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/?tab=all&amp;q=${encodeURIComponent(m)}">Buka di Jadwal Interaktif &rarr;</a>
        <a class="btn btn-outline" href="/matkul/">Semua Mata Kuliah</a>
      </div>
    </section>
    <div class="stats">
      <div class="stat"><div class="stat-label">Total Sesi</div><div class="stat-val">${list.length}</div></div>
      <div class="stat"><div class="stat-label">Kode MK</div><div class="stat-val" style="font-size:16px;">${esc(kodes.join(', '))}</div></div>
      <div class="stat"><div class="stat-label">Dosen</div><div class="stat-val">${dosKeys.length}</div></div>
      <div class="stat"><div class="stat-label">Prodi</div><div class="stat-val">${prodis.length}</div></div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Jadwal Kelas ${esc(nice)}</h2></div>
      ${renderScheduleTable(list, { showCourse: false })}
    </div>`
  }));
  sitemapEntries.push({ loc: `${BASE_URL}/matkul/${slug}/`, priority: '0.8', changefreq: 'weekly' });
}

// ============================================================
// 4. RUANG HUB + 71 PAGES (WITH WEEKLY MATRIX)
// ============================================================
const CAT_ORDER = ['Gedung 04 (Teori)', 'Gedung 05 (Teori)', 'Gedung 06 (Internasional)', 'Gedung 07 (Teori)', 'Laboratorium (L)', 'Studio (S)', 'Virtual (VL / VR)', 'Lainnya'];
const usedCats = CAT_ORDER.filter(c => roomNames.some(r => getRoomCategory(r) === c));

writeFileEnsure('ruang/index.html', renderPage({
  title: `Daftar Jadwal Ruang & Lab Amikom 2026/2027 (${roomNames.length} Ruang) | Jadwal Amikom`,
  description: `Jadwal mingguan dan ketersediaan ${roomNames.length} ruang kuliah, laboratorium, studio, dan ruang virtual Universitas AMIKOM Yogyakarta TA 2026/2027.`,
  canonicalPath: '/ruang/',
  keywords: 'ruang kosong amikom, jadwal ruang amikom, lab amikom, gedung 04 05 06 07 amikom, jadwal amikom',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Ruang', path: '/ruang/' }],
  jsonLdList: [{
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: 'Daftar Ruang Kuliah AMIKOM 2026/2027',
    numberOfItems: roomNames.length
  }],
  bodyHtml: `
  <section class="hero">
    <h1>Jadwal &amp; Matriks Ruang AMIKOM 2026/2027</h1>
    <p>Pilih ruang kuliah atau laboratorium untuk melihat matriks jadwal mingguan, tingkat okupansi, dan slot waktu kosong.</p>
    <div class="hero-actions">
      <input type="search" class="filter-input" id="dirFilter" placeholder="Cari nomor ruang (mis. 05.02, L 7.5)..." />
      <a class="btn btn-primary" href="/?tab=free">Cek Ruang Kosong Real-time &rarr;</a>
    </div>
  </section>
  ${usedCats.map(cat => {
    const grp = roomNames.filter(r => getRoomCategory(r) === cat);
    return `<div class="card dir-sec">
      <div class="card-head"><h2>${esc(cat)} (${grp.length})</h2></div>
      <div class="card-body"><div class="dir-grid">
        ${grp.map(r => {
          const list = roomMap.get(r);
          const occ = Math.round((new Set(list.map(x => `${x.h}|${x.j}`)).size / 25) * 100);
          return `<a class="dir-card" data-q="${esc((r + ' ' + cat).toLowerCase())}" href="/ruang/${roomSlugs.get(r)}/">
            <strong>Ruang ${esc(r)}</strong>
            <small>${list.length} sesi/minggu &bull; okupansi ${occ}%</small>
          </a>`;
        }).join('')}
      </div></div>
    </div>`;
  }).join('')}`,
  extraScript: `document.getElementById('dirFilter')?.addEventListener('input',function(e){var q=e.target.value.trim().toLowerCase();document.querySelectorAll('.dir-sec').forEach(function(sec){var vis=0;sec.querySelectorAll('.dir-card').forEach(function(c){var ok=!q||c.dataset.q.includes(q);c.style.display=ok?'':'none';if(ok)vis++;});sec.style.display=vis?'':'none';});});`
}));
sitemapEntries.push({ loc: `${BASE_URL}/ruang/`, priority: '0.9', changefreq: 'weekly' });

for (const r of roomNames) {
  const slug = roomSlugs.get(r);
  const cat = getRoomCategory(r);
  const list = roomMap.get(r);
  const grid = {};
  list.forEach(x => {
    const k = `${x.h}|${x.j}`;
    if (!grid[k]) grid[k] = [];
    grid[k].push(x);
  });
  const filled = Object.keys(grid).length;
  const occ = Math.round((filled / 25) * 100);
  const freeSlots = 25 - filled;

  const matrixRows = TIMES.map(jam => `
    <tr>
      <td class="time-col">${esc(jam)}</td>
      ${DAYS.map(hari => {
        const items = grid[`${hari}|${jam}`] || [];
        if (!items.length) return `<td><div class="slot-empty">Kosong</div></td>`;
        return `<td>${items.map(x => `<div class="slot-card type-${x.t}">
          <div><a style="font-weight:700;" href="/matkul/${courseSlugs.get(x.m)}/">${esc(titleCaseCourse(x.m))}</a></div>
          <div class="mk-sub">${esc(x.p)} &bull; ${esc(x.c)}</div>
          <div class="mk-sub">${x._lecturers.map(k => esc(dosenMap.get(k).base)).join(', ')}</div>
        </div>`).join('')}</td>`;
      }).join('')}
    </tr>`).join('');

  writeFileEnsure(`ruang/${slug}/index.html`, renderPage({
    title: `Jadwal Ruang ${r} Amikom 2026/2027 (${cat}) | Cek Kosong`,
    description: `Jadwal mingguan Ruang ${r} (${cat}) Universitas AMIKOM Yogyakarta TA 2026/2027: ${list.length} sesi terisi, ${freeSlots} slot kosong (okupansi ${occ}%).`,
    canonicalPath: `/ruang/${slug}/`,
    keywords: `ruang ${r} amikom, jadwal ruang ${r}, ${cat.toLowerCase()} amikom, ruang kosong amikom, jadwal amikom`,
    breadcrumbs: [
      { name: 'Beranda', path: '/' },
      { name: 'Ruang', path: '/ruang/' },
      { name: r, path: `/ruang/${slug}/` }
    ],
    jsonLdList: [{
      '@context': 'https://schema.org', '@type': 'Place',
      name: `Ruang ${r} — Universitas AMIKOM Yogyakarta`,
      description: `${cat}, ${list.length} sesi kuliah per minggu, ${freeSlots} slot kosong.`
    }],
    bodyHtml: `
    <section class="hero">
      <h1>Jadwal Ruang ${esc(r)} — AMIKOM 2026/2027</h1>
      <p>${esc(cat)} &bull; ${filled}/25 slot terisi (okupansi <strong>${occ}%</strong>) &bull; ${freeSlots} slot kosong per minggu</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/?tab=room&amp;room=${encodeURIComponent(r)}">Buka Matriks Interaktif &rarr;</a>
        <a class="btn btn-outline" href="/?tab=free">Cek Ruang Kosong Lain</a>
      </div>
    </section>
    <div class="card">
      <div class="card-head"><h2>Matriks Jadwal Mingguan Ruang ${esc(r)}</h2></div>
      <div class="scroll-hint">&#8596; Geser matriks ke kiri/kanan</div>
      <div class="table-wrap"><table class="matrix">
        <thead><tr><th>Jam</th>${DAYS.map(d => `<th><a href="/hari/${d.toLowerCase()}/">${d}</a></th>`).join('')}</tr></thead>
        <tbody>${matrixRows}</tbody>
      </table></div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Daftar Kronologis Ruang ${esc(r)} (${list.length} Sesi)</h2></div>
      ${renderScheduleTable(list, { showRoom: false })}
    </div>`
  }));
  sitemapEntries.push({ loc: `${BASE_URL}/ruang/${slug}/`, priority: '0.7', changefreq: 'weekly' });
}

// ============================================================
// 5. HARI HUB + 5 PAGES
// ============================================================
writeFileEnsure('hari/index.html', renderPage({
  title: 'Jadwal Kuliah Amikom Per Hari (Senin–Jumat) 2026/2027 | Jadwal Amikom',
  description: 'Lihat jadwal perkuliahan Universitas AMIKOM Yogyakarta TA 2026/2027 berdasarkan hari: Senin, Selasa, Rabu, Kamis, dan Jumat.',
  canonicalPath: '/hari/',
  keywords: 'jadwal amikom senin, jadwal amikom selasa, jadwal amikom rabu, jadwal amikom kamis, jadwal amikom jumat',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Per Hari', path: '/hari/' }],
  bodyHtml: `
  <section class="hero">
    <h1>Jadwal Kuliah AMIKOM Per Hari</h1>
    <p>Pilih hari aktif perkuliahan untuk melihat seluruh sesi dari pukul 07:00 sampai 17:10.</p>
    <div class="hero-actions"><a class="btn btn-primary" href="/?tab=today">Lihat Jadwal Hari Ini (Real-time) &rarr;</a></div>
  </section>
  <div class="card"><div class="card-body"><div class="dir-grid">
    ${dayNames.map(d => {
      const list = dayMap.get(d);
      const nice = d[0] + d.slice(1).toLowerCase();
      return `<a class="dir-card" href="/hari/${d.toLowerCase()}/">
        <strong>${nice}</strong>
        <small>${list.length} sesi perkuliahan &bull; ${new Set(list.map(x => x.r)).size} ruang aktif</small>
      </a>`;
    }).join('')}
  </div></div></div>`
}));
sitemapEntries.push({ loc: `${BASE_URL}/hari/`, priority: '0.8', changefreq: 'weekly' });

for (const d of dayNames) {
  const nice = d[0] + d.slice(1).toLowerCase();
  const list = dayMap.get(d);
  writeFileEnsure(`hari/${d.toLowerCase()}/index.html`, renderPage({
    title: `Jadwal Kuliah Amikom Hari ${nice} 2026/2027 (${list.length} Sesi) | Jadwal Amikom`,
    description: `Daftar lengkap ${list.length} sesi kuliah Universitas AMIKOM Yogyakarta pada hari ${nice} (07:00–17:10) TA 2026/2027.`,
    canonicalPath: `/hari/${d.toLowerCase()}/`,
    keywords: `jadwal amikom ${nice.toLowerCase()}, jadwal kuliah amikom hari ${nice.toLowerCase()}, amikom jadwal ${nice.toLowerCase()}`,
    breadcrumbs: [
      { name: 'Beranda', path: '/' },
      { name: 'Per Hari', path: '/hari/' },
      { name: nice, path: `/hari/${d.toLowerCase()}/` }
    ],
    bodyHtml: `
    <section class="hero">
      <h1>Jadwal Kuliah AMIKOM Hari ${nice}</h1>
      <p>${list.length} sesi kuliah aktif di ${new Set(list.map(x => x.r)).size} ruang &amp; lab pada Semester Ganjil TA 2026/2027.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/?tab=day&amp;day=${d}">Buka Tampilan Hari Interaktif &rarr;</a>
        <a class="btn btn-outline" href="/hari/">Semua Hari</a>
      </div>
    </section>
    ${TIMES.map(jam => {
      const slot = list.filter(x => x.j === jam);
      if (!slot.length) return '';
      return `<div class="card">
        <div class="card-head"><h2>Sesi ${esc(jam)} (${slot.length} Kelas)</h2></div>
        ${renderScheduleTable(slot)}
      </div>`;
    }).join('')}`
  }));
  sitemapEntries.push({ loc: `${BASE_URL}/hari/${d.toLowerCase()}/`, priority: '0.7', changefreq: 'weekly' });
}

// ============================================================
// 6. ANGKATAN HUB + 4 PAGES
// ============================================================
writeFileEnsure('angkatan/index.html', renderPage({
  title: 'Jadwal Kuliah Amikom Per Angkatan (2023–2026) | Jadwal Amikom',
  description: 'Cari jadwal perkuliahan Universitas AMIKOM Yogyakarta TA 2026/2027 berdasarkan angkatan: 2026, 2025, 2024, dan 2023.',
  canonicalPath: '/angkatan/',
  keywords: 'jadwal amikom 2026, jadwal amikom 2025, jadwal amikom 2024, jadwal amikom 2023, angkatan amikom',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Angkatan', path: '/angkatan/' }],
  bodyHtml: `
  <section class="hero">
    <h1>Jadwal Kuliah AMIKOM Per Angkatan</h1>
    <p>Pilih tahun angkatan mahasiswa untuk melihat seluruh jadwal kuliah beserta kelas gabungan di setiap program studi.</p>
    <div class="hero-actions"><a class="btn btn-primary" href="/?tab=all">Filter Angkatan Interaktif &rarr;</a></div>
  </section>
  <div class="card"><div class="card-body"><div class="dir-grid">
    ${angNames.map(a => {
      const list = angMap.get(a);
      return `<a class="dir-card" href="/angkatan/${a}/">
        <strong>Angkatan ${a} (kode ${a.slice(2)})</strong>
        <small>${list.length} sesi kuliah &bull; ${new Set(list.map(x => x.p)).size} prodi</small>
      </a>`;
    }).join('')}
  </div></div></div>`
}));
sitemapEntries.push({ loc: `${BASE_URL}/angkatan/`, priority: '0.8', changefreq: 'weekly' });

for (const a of angNames) {
  const list = angMap.get(a);
  const prodis = [...new Set(list.map(x => x.p))].sort();
  writeFileEnsure(`angkatan/${a}/index.html`, renderPage({
    title: `Jadwal Kuliah Amikom Angkatan ${a} (Kode ${a.slice(2)}) | Jadwal Amikom`,
    description: `Jadwal lengkap ${list.length} sesi kuliah mahasiswa Universitas AMIKOM Yogyakarta angkatan ${a} (kode kelas ${a.slice(2)}) across ${prodis.length} program studi.`,
    canonicalPath: `/angkatan/${a}/`,
    keywords: `jadwal amikom angkatan ${a}, jadwal amikom ${a}, kelas ${a.slice(2)} amikom, amikom jadwal ${a}`,
    breadcrumbs: [
      { name: 'Beranda', path: '/' },
      { name: 'Angkatan', path: '/angkatan/' },
      { name: `Angkatan ${a}`, path: `/angkatan/${a}/` }
    ],
    bodyHtml: `
    <section class="hero">
      <h1>Jadwal AMIKOM Angkatan ${a} (Kode ${a.slice(2)})</h1>
      <p>${list.length} sesi kuliah di ${prodis.length} program studi &bull; Semester Ganjil TA 2026/2027.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/?tab=all&amp;angkatan=${a.slice(2)}">Filter Angkatan ${a} di Aplikasi &rarr;</a>
        <a class="btn btn-outline" href="/angkatan/">Semua Angkatan</a>
      </div>
    </section>
    <div class="card">
      <div class="card-head"><h2>Jadwal Lengkap Angkatan ${a} (${list.length} Sesi)</h2></div>
      ${renderScheduleTable(list)}
    </div>`
  }));
  sitemapEntries.push({ loc: `${BASE_URL}/angkatan/${a}/`, priority: '0.8', changefreq: 'weekly' });
}

// ============================================================
// 7. KELAS HUB + 127 PAGES (EXACT + GABUNGAN)
// ============================================================
const kelasList = [...kelasMap.values()].sort((a, b) =>
  b.ang.localeCompare(a.ang) || a.prodi.localeCompare(b.prodi) || a.group.localeCompare(b.group) || a.num.localeCompare(b.num)
);
const kelasYears = [...new Set(kelasList.map(k => k.year))].sort((a, b) => b.localeCompare(a));

writeFileEnsure('kelas/index.html', renderPage({
  title: `Daftar Jadwal Kelas Amikom 2026/2027 (${kelasList.length} Kelas) | Jadwal Amikom`,
  description: `Direktori lengkap ${kelasList.length} kode kelas Universitas AMIKOM Yogyakarta TA 2026/2027 (angkatan 2023–2026), lengkap beserta kelas gabungan di setiap prodi.`,
  canonicalPath: '/kelas/',
  keywords: 'jadwal kelas amikom, 24s1tk01, 25s1if01, 26s1si01, jadwal amikom per kelas, amikom jadwal',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Kelas', path: '/kelas/' }],
  jsonLdList: [{
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: 'Daftar Kode Kelas AMIKOM 2026/2027',
    numberOfItems: kelasList.length
  }],
  bodyHtml: `
  <section class="hero">
    <h1>Jadwal Per Kelas AMIKOM 2026/2027</h1>
    <p>Pilih kode kelas (mis. <code>24S1TK01</code>, <code>25S1IF01</code>, <code>26D3TI01</code>) untuk melihat jadwal kelas tersebut beserta kelas gabungan prodi terkait.</p>
    <div class="hero-actions">
      <input type="search" class="filter-input" id="dirFilter" placeholder="Cari kode kelas atau prodi (mis. 24S1TK01, Informatika)..." />
      <a class="btn btn-primary" href="/?tab=all">Filter Kelas Interaktif &rarr;</a>
    </div>
  </section>
  ${kelasYears.map(yr => {
    const grp = kelasList.filter(k => k.year === yr);
    return `<div class="card dir-sec">
      <div class="card-head"><h2>Angkatan ${yr} (${grp.length} Kelas)</h2></div>
      <div class="card-body"><div class="dir-grid">
        ${grp.map(k => {
          const gab = gabByAngGroup.get(`${k.ang}|${k.group}`) || [];
          return `<a class="dir-card" data-q="${esc((k.full + ' ' + k.short + ' ' + k.prodi + ' ' + k.year).toLowerCase())}" href="/kelas/${k.full.toLowerCase()}/">
            <strong>${esc(k.full)}</strong>
            <small>${esc(k.prodi)}</small>
            <small>${k.exact.length} sesi kelas${gab.length ? ` + ${gab.length} gabungan` : ''}</small>
          </a>`;
        }).join('')}
      </div></div>
    </div>`;
  }).join('')}`,
  extraScript: `document.getElementById('dirFilter')?.addEventListener('input',function(e){var q=e.target.value.trim().toLowerCase();document.querySelectorAll('.dir-sec').forEach(function(sec){var vis=0;sec.querySelectorAll('.dir-card').forEach(function(c){var ok=!q||c.dataset.q.includes(q);c.style.display=ok?'':'none';if(ok)vis++;});sec.style.display=vis?'':'none';});});`
}));
sitemapEntries.push({ loc: `${BASE_URL}/kelas/`, priority: '0.9', changefreq: 'weekly' });

for (const k of kelasList) {
  const slug = k.full.toLowerCase();
  const gab = gabByAngGroup.get(`${k.ang}|${k.group}`) || [];
  const combined = [...k.exact, ...gab];
  const mks = [...new Set(combined.map(x => x.m))].sort();
  const dosKeys = [...new Set(combined.flatMap(x => x._lecturers))];

  writeFileEnsure(`kelas/${slug}/index.html`, renderPage({
    title: `Jadwal Kelas ${k.full} Amikom 2026/2027${gab.length ? ' (+ Gabungan)' : ''} | Jadwal Amikom`,
    description: `Jadwal kuliah kelas ${k.full} (${k.prodi}, angkatan ${k.year}) Universitas AMIKOM Yogyakarta TA 2026/2027: ${k.exact.length} sesi kelas${gab.length ? ` + ${gab.length} sesi gabungan` : ''} (${mks.slice(0, 4).map(titleCaseCourse).join(', ')}).`,
    canonicalPath: `/kelas/${slug}/`,
    keywords: `jadwal ${k.full}, ${k.full} amikom, jadwal ${k.short} amikom, jadwal ${k.prodi.toLowerCase()} ${k.year}, jadwal amikom`,
    breadcrumbs: [
      { name: 'Beranda', path: '/' },
      { name: 'Kelas', path: '/kelas/' },
      { name: k.full, path: `/kelas/${slug}/` }
    ],
    jsonLdList: [{
      '@context': 'https://schema.org', '@type': 'WebPage',
      name: `Jadwal Kelas ${k.full} Amikom 2026/2027`,
      inLanguage: 'id-ID'
    }],
    bodyHtml: `
    <section class="hero">
      <h1>Jadwal Kelas ${esc(k.full)} — AMIKOM 2026/2027</h1>
      <p><a href="/prodi/${prodiSlugs.get(k.prodi)}/">${esc(k.prodi)}</a> &bull; <a href="/angkatan/${k.year}/">Angkatan ${k.year}</a>${gab.length ? ` &bull; Termasuk ${gab.length} jadwal kelas gabungan (<code>${esc(k.ang + k.group)}-*</code>)` : ''}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/?tab=all&amp;angkatan=${k.ang}&amp;kelas=${k.key}">Buka di Jadwal Interaktif &rarr;</a>
        <a class="btn btn-outline" href="/kelas/">Semua Kelas</a>
      </div>
    </section>
    <div class="stats">
      <div class="stat"><div class="stat-label">Total Sesi</div><div class="stat-val">${combined.length}</div></div>
      <div class="stat"><div class="stat-label">Sesi ${esc(k.short)}</div><div class="stat-val">${k.exact.length}</div></div>
      <div class="stat"><div class="stat-label">Kelas Gabungan</div><div class="stat-val">${gab.length}</div></div>
      <div class="stat"><div class="stat-label">Dosen</div><div class="stat-val">${dosKeys.length}</div></div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Jadwal Lengkap Kelas ${esc(k.full)}${gab.length ? ' (+ Gabungan)' : ''}</h2></div>
      ${renderScheduleTable(combined, { showProdi: false })}
    </div>`
  }));
  sitemapEntries.push({ loc: `${BASE_URL}/kelas/${slug}/`, priority: '0.8', changefreq: 'weekly' });
}

// ============================================================
// 8. RUANG KOSONG LANDING PAGE (/ruang-kosong/)
// ============================================================
const freeSlotSummary = DAYS.map(hari => {
  const slots = TIMES.map(jam => {
    const busy = new Set(DATA.filter(x => x.h === hari && x.j === jam).map(x => x.r));
    const free = roomNames.filter(r => !busy.has(r));
    return { hari, jam, free, busyCount: busy.size };
  });
  return { hari, slots };
});

writeFileEnsure('ruang-kosong/index.html', renderPage({
  title: 'Cek Ruang Kosong Amikom 2026/2027 (Senin–Jumat) | Jadwal Amikom',
  description: `Daftar lengkap ruang kuliah dan laboratorium kosong di Universitas AMIKOM Yogyakarta TA 2026/2027 untuk semua 25 sesi mingguan (Senin–Jumat, 07:00–17:10) dari total ${roomNames.length} ruang.`,
  canonicalPath: '/ruang-kosong/',
  keywords: 'ruang kosong amikom, cek ruang kosong amikom, kelas kosong amikom, lab kosong amikom, jadwal ruang amikom',
  breadcrumbs: [{ name: 'Beranda', path: '/' }, { name: 'Ruang Kosong', path: '/ruang-kosong/' }],
  jsonLdList: [{
    '@context': 'https://schema.org', '@type': 'WebPage',
    name: 'Cek Ruang Kosong AMIKOM 2026/2027',
    inLanguage: 'id-ID'
  }],
  bodyHtml: `
  <section class="hero">
    <h1>Cek Ruang Kosong AMIKOM 2026/2027</h1>
    <p>Ringkasan ketersediaan dari ${roomNames.length} ruang kuliah, laboratorium, studio, dan ruang virtual pada seluruh 25 sesi mingguan (Senin&ndash;Jumat).</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/?tab=free">Pencari Ruang Kosong Real-time&nbsp;&rarr;</a>
      <a class="btn btn-outline" href="/ruang/">Lihat Matriks Semua Ruang</a>
    </div>
  </section>
  ${freeSlotSummary.map(({ hari, slots }) => {
    const nice = hari[0] + hari.slice(1).toLowerCase();
    return `<div class="card">
      <div class="card-head">
        <h2>${nice}</h2>
        <a href="/hari/${hari.toLowerCase()}/" style="font-size:12.5px;font-weight:600;">Semua jadwal ${nice} &rarr;</a>
      </div>
      <div class="card-body" style="display:flex;flex-direction:column;gap:8px;">
        ${slots.map(s => `<details style="border:1px solid var(--border);border-radius:8px;padding:10px 12px;background:var(--surface-2);">
          <summary style="cursor:pointer;font-weight:700;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span>Sesi ${esc(s.jam)}</span>
            <span style="color:var(--green);">${s.free.length} ruang kosong &bull; <span style="color:var(--text-muted);font-weight:600;">${s.busyCount} terpakai</span></span>
          </summary>
          <div style="margin-top:10px;">
            <div class="chip-list">
              ${s.free.map(r => `<a class="chip" href="/ruang/${roomSlugs.get(r)}/">${esc(r)} <span>${esc(getRoomCategory(r).split(' ')[0])}</span></a>`).join('')}
            </div>
            <div style="margin-top:10px;">
              <a class="btn btn-outline" style="padding:5px 10px;font-size:12px;" href="/?tab=free&amp;freeHari=${s.hari}&amp;freeJam=${encodeURIComponent(s.jam)}">Filter sesi ini di aplikasi &rarr;</a>
            </div>
          </div>
        </details>`).join('')}
      </div>
    </div>`;
  }).join('')}`
}));
sitemapEntries.push({ loc: `${BASE_URL}/ruang-kosong/`, priority: '0.9', changefreq: 'weekly' });

// ============================================================
// 9. SITEMAP.XML
// ============================================================
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.map(e => `  <url>
    <loc>${esc(e.loc)}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
writeFileEnsure('sitemap.xml', sitemapXml);

// ============================================================
// 8. UPDATE LLMS.TXT
// ============================================================
const llms = `# Jadwal Amikom 2026/2027 — Amikom Jadwal Kuliah Interaktif

> Aplikasi web Jadwal Amikom / Amikom Jadwal perkuliahan interaktif Universitas AMIKOM Yogyakarta (Semester Ganjil TA 2026/2027) dengan indikator kelas real-time, filter angkatan dan kelas gabungan, pencarian toleran typo (fuzzy search), matriks ruang mingguan, pencari ruang kosong, serta direktori halaman statis lengkap per dosen, mata kuliah, program studi, ruang, hari, dan angkatan.

## Halaman Utama & Direktori

- [Aplikasi Jadwal Amikom Interaktif](${BASE_URL}/): Pencarian real-time untuk ${DATA.length} sesi kuliah, ${roomNames.length} ruang, ${prodiNames.length} program studi, ${dosenList.length} dosen, ${courseNames.length} mata kuliah, dan 4 angkatan (2023–2026).
- [Direktori Program Studi](${BASE_URL}/prodi/): Halaman jadwal lengkap untuk seluruh ${prodiNames.length} program studi.
- [Direktori Dosen](${BASE_URL}/dosen/): Halaman jadwal mengajar individual untuk ${dosenList.length} dosen AMIKOM.
- [Direktori Mata Kuliah](${BASE_URL}/matkul/): Halaman jadwal kelas untuk seluruh ${courseNames.length} mata kuliah.
- [Direktori Kelas](${BASE_URL}/kelas/): Halaman jadwal lengkap untuk ${kelasList.length} kode kelas (otomatis menyertakan kelas gabungan).
- [Direktori Ruang & Lab](${BASE_URL}/ruang/): Matriks jadwal mingguan dan slot kosong untuk ${roomNames.length} ruang kuliah & laboratorium.
- [Cek Ruang Kosong](${BASE_URL}/ruang-kosong/): Daftar ruang kosong untuk seluruh 25 sesi mingguan (Senin–Jumat).
- [Jadwal Per Hari](${BASE_URL}/hari/): Ringkasan jadwal Senin sampai Jumat per sesi jam.
- [Jadwal Per Angkatan](${BASE_URL}/angkatan/): Jadwal kuliah angkatan 2023, 2024, 2025, dan 2026.

## Parameter URL Aplikasi Interaktif

- \`tab\`: \`today\` | \`all\` | \`room\` | \`day\` | \`free\`
- \`q\`: Kata kunci pencarian fuzzy (mendukung tahun angkatan, nama dosen, mata kuliah, kode MK, ruang)
- \`hari\`: \`SENIN\` | \`SELASA\` | \`RABU\` | \`KAMIS\` | \`JUMAT\`
- \`jam\`: \`07:00 - 08:40\` | \`08:50 - 10:30\` | \`10:40 - 12:20\` | \`13:20 - 15:00\` | \`15:30 - 17:10\`
- \`ruang\`: Kode ruang (mis. \`05.02.01\`, \`L 7.5.3\`)
- \`fak\`: Nama fakultas
- \`prodi\`: Nama program studi
- \`angkatan\`: \`23\`..\`26\` atau \`2023\`..\`2026\`
- \`kelas\`: Kode kelas (mis. \`S1TK01\`, \`tk01\`, \`D3TI01\`, \`S1TI01\`) — otomatis menyertakan kelas gabungan prodi terkait
- \`tp\`: \`T\` (Teori) | \`P\` (Praktikum)

## Metadata Teknis

- [Sitemap XML](${BASE_URL}/sitemap.xml) (${sitemapEntries.length} URL)
- [Robots Policy](${BASE_URL}/robots.txt)
`;
writeFileEnsure('llms.txt', llms);

// ============================================================
// 9. EMIT SUMMARY JSON FOR INDEX.HTML FOOTER LINKS (OPTIONAL INSPECTION)
// ============================================================
const topDosen = [...dosenList].sort((a, b) => b.entries.length - a.entries.length).slice(0, 12);
const topCourses = [...courseNames].sort((a, b) => courseMap.get(b).length - courseMap.get(a).length).slice(0, 12);
const topRooms = [...roomNames].sort((a, b) => roomMap.get(b).length - roomMap.get(a).length).slice(0, 12);

const footerLinksHtml = {
  prodi: prodiNames.map(p => `<a class="seo-chip" href="/prodi/${prodiSlugs.get(p)}/">${esc(p)}</a>`).join(''),
  hari: dayNames.map(d => `<a class="seo-chip" href="/hari/${d.toLowerCase()}/">${d[0] + d.slice(1).toLowerCase()}</a>`).join(''),
  angkatan: angNames.map(a => `<a class="seo-chip" href="/angkatan/${a}/">Angkatan ${a}</a>`).join(''),
  dosen: topDosen.map(d => `<a class="seo-chip" href="/dosen/${dosenSlugs.get(d.key)}/">${esc(d.base)}</a>`).join(''),
  matkul: topCourses.map(m => `<a class="seo-chip" href="/matkul/${courseSlugs.get(m)}/">${esc(titleCaseCourse(m))}</a>`).join(''),
  ruang: topRooms.map(r => `<a class="seo-chip" href="/ruang/${roomSlugs.get(r)}/">${esc(r)}</a>`).join(''),
  counts: {
    total: DATA.length,
    prodi: prodiNames.length,
    dosen: dosenList.length,
    matkul: courseNames.length,
    kelas: kelasList.length,
    ruang: roomNames.length,
    urls: sitemapEntries.length
  }
};
fs.writeFileSync(path.join(ROOT, 'scripts', 'seo-summary.json'), JSON.stringify(footerLinksHtml, null, 2), 'utf8');

console.log('[OK] Generated static SEO pages:');
console.log(`  Prodi:        ${prodiNames.length} (+1 hub)`);
console.log(`  Dosen:        ${dosenList.length} (+1 hub)`);
console.log(`  Matkul:       ${courseNames.length} (+1 hub)`);
console.log(`  Kelas:        ${kelasList.length} (+1 hub)`);
console.log(`  Ruang:        ${roomNames.length} (+1 hub)`);
console.log(`  Ruang Kosong: 1 landing page`);
console.log(`  Hari:         ${dayNames.length} (+1 hub)`);
console.log(`  Angkatan:     ${angNames.length} (+1 hub)`);
console.log(`  Sitemap:      ${sitemapEntries.length} total URLs written to sitemap.xml`);
