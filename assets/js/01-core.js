/* ============================================================
   01 · 核心：常量、工具、数学排版、存储、主题、图标
   ============================================================ */
'use strict';

const BANK = window.LINALG_BANK;
const PAPER = window.LINALG_PAPER;
const QS = BANK.questions;
const KP = BANK.kps;
const KPMAP = Object.fromEntries(KP.map(k => [k.id, k]));
const CHAPTERS = BANK.chapters;
const PRESETS = BANK.presets || [];
const KIND_LABEL = BANK.kindLabel;
const KIND_ORDER = BANK.kindOrder;
const KINDS = ['choice', 'fill', 'calc', 'comp', 'proof'];
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const MODULE_TITLE = { 1: '行列式', 2: '矩阵', 3: '向量组', 4: '线性方程组', 5: '考研拓展' };
const SRC_LABEL = { original: '原卷', variant: '同考点变式', classic: '名校·教辅', kaoyan: '考研' };
const SRC_CLASS = { original: 'navy', variant: 'green', classic: 'gold', kaoyan: 'red' };
const QMAP = new Map();
QS.forEach(q => QMAP.set(q.id, q));
const PAPER_QS = [];
PAPER.modules.forEach(m => m.sections.forEach(s => s.questions.forEach(q => {
  PAPER_QS.push(q);
  if (!QMAP.has(q.id)) QMAP.set(q.id, q);
})));

/* ---------------- 基础工具 ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const pad2 = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const fmtDate = ts => { const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const sum = arr => arr.reduce((a, b) => a + b, 0);
function unique(arr) { return Array.from(new Set(arr)); }
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function download(filename, text, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 300);
}

/* ---------------- 图标 ---------------- */
const ICON_PATHS = {
  home: '<path d="M3 10.6 12 3.5l9 7.1V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5" opacity=".45"/>',
  xcircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2"/><circle cx="15.5" cy="15.5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/><circle cx="8.5" cy="15.5" r="1.2"/>',
  shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6M4 4l5 5"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  cloud: '<path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9.5a4.25 4.25 0 0 1-.5 8.5z"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
  wand: '<path d="m4 20 11-11M14 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><path d="m19 14 .6 1.8L21 16l-1.4.6L19 18l-.6-1.4L17 16l1.4-.2z"/>',
  flag: '<path d="M5 21V4"/><path d="M5 5h11l-2 4 2 4H5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  pen: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="m14 6 4 4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
};
function icon(name, cls = '') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

/* ---------------- 数学 / 富文本 ---------------- */
function subDigits(s) {
  return String(s).replace(/\b([a-zA-Z])(\d{1,4})\b/g, '$1<sub>$2</sub>');
}
function matrixHtml(rows, bars) {
  const ncol = Math.max(...rows.map(r => r.length));
  const cells = rows.map(r => r.map(c => `<span>${subDigits(c)}</span>`).join('')).join('');
  const bl = bars ? '|' : '[', br = bars ? '|' : ']';
  return `<span class="mat${bars ? ' det' : ''}"><span class="bar">${bl}</span><span class="mgrid" style="grid-template-columns:repeat(${ncol},auto)">${cells}</span><span class="bar">${br}</span></span>`;
}
function sups(s) {
  return s
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^([0-9nT*τ])/g, '<sup>$1</sup>')
    .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
}
function mathHtml(seg) {
  let s = sups(esc(seg));
  const tokens = [];
  const put = h => { tokens.push(h); return `\u0001${tokens.length - 1}\u0001`; };
  // 矩阵语法：[ [1,2], [3,4] ]（外层单括号、每行一个内层括号）
  s = s.replace(/\[(\[[^\[\]]*\](?:\s*,\s*\[[^\[\]]*\])*)\]/g, (m, inner) => {
    const rows = [];
    inner.replace(/\[([^\[\]]*)\]/g, (_, r) => { rows.push(r.split(',').map(c => c.trim())); });
    return rows.length ? put(matrixHtml(rows, false)) : m;
  });
  s = s.replace(/\|([^|]*;[^|]*)\|/g, (m, inner) => {
    const rows = inner.split(';').map(r => r.trim()).filter(Boolean).map(r => r.includes(',') ? r.split(',').map(c => c.trim()) : r.split(/\s+/));
    return rows.length ? put(matrixHtml(rows, true)) : m;
  });
  return s.replace(/\u0001(\d+)\u0001/g, (m, i) => tokens[+i]);
}
function rich(text) {
  if (text == null || text === '') return '';
  const parts = String(text).split(/(`[^`]+`)/g);
  let out = '';
  for (const p of parts) {
    if (!p) continue;
    if (p.length >= 2 && p[0] === '`' && p[p.length - 1] === '`') out += mathHtml(p.slice(1, -1));
    else {
      let t = esc(p);
      t = sups(t);
      t = subDigits(t);
      out += t.replace(/\n/g, '<br>');
    }
  }
  return out;
}
function plainText(text) {
  return String(text == null ? '' : text).replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
}

/* ---------------- 存储 ---------------- */
const STORE_KEY = 'linalg_sprint_v1';
const DEFAULT_STORE = () => ({
  answers: {}, wrong: {}, bookmarks: [], history: [], days: [],
  session: null, settings: { theme: 'auto', font: 'm' }, savedPapers: [], syncCode: ''
});
function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return DEFAULT_STORE();
    const s = JSON.parse(raw);
    return Object.assign(DEFAULT_STORE(), s, { settings: Object.assign({ theme: 'auto', font: 'm' }, s.settings || {}) });
  } catch (e) { return DEFAULT_STORE(); }
}
let store = loadStore();
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* 隐私模式忽略 */ } }
function addDay() {
  const d = todayStr();
  if (!store.days.includes(d)) { store.days.push(d); if (store.days.length > 240) store.days = store.days.slice(-240); }
}
function recordAnswer(id, correct, picked) {
  const a = store.answers[id] || { attempts: 0, correct: 0, wrong: 0 };
  a.attempts++; a.last = Date.now(); a.lastCorrect = !!correct;
  if (picked !== undefined) a.picked = picked;
  if (correct) a.correct++; else a.wrong++;
  store.answers[id] = a;
  if (correct) delete store.wrong[id];
  else { const w = store.wrong[id] || { count: 0 }; store.wrong[id] = { count: w.count + 1, last: Date.now() }; }
  addDay();
  save();
}
function getStats() {
  const ans = Object.values(store.answers);
  const done = ans.length;
  const correct = ans.filter(a => a.lastCorrect).length;
  return {
    done, correct, wrong: Object.keys(store.wrong).length, bookmarks: store.bookmarks.length,
    acc: done ? Math.round(correct / done * 100) : 0
  };
}
function getStreak() {
  const set = new Set(store.days);
  const d = new Date();
  if (!set.has(todayStr())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function finalPool() { return QS.filter(q => q.origin === 'final'); }
function chapterPool(no) { return finalPool().filter(q => q.chapter === no); }
function isBookmarked(id) { return store.bookmarks.includes(id); }
function kpOf(q) { return KPMAP[q.kp] || { name: q.kpName || q.kp, short: q.kp, freq: 3, ch: q.chapter }; }
function sourceBadge(q) {
  const label = q.source === 'classic' ? '名校·教辅' : (SRC_LABEL[q.source] || '题目');
  return `<span class="badge ${SRC_CLASS[q.source] || 'gray'}">${label}</span>`;
}
function kindChip(q) { return `<span class="badge orange">${KIND_LABEL[q.kind]}</span>`; }
function kpChip(q) { return `<span class="badge gray">${esc(q.kp)} ${esc(kpOf(q).short || kpOf(q).name)}</span>`; }
function stars(n) { return '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n)); }

/* ---------------- 主题 ---------------- */
function isDarkNow() {
  const t = store.settings.theme;
  return t === 'dark' || (t === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
function applyTheme() {
  document.documentElement.dataset.theme = isDarkNow() ? 'dark' : 'light';
  document.documentElement.style.setProperty('--fs', store.settings.font === 'l' ? '1.08' : store.settings.font === 's' ? '0.94' : '1');
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDarkNow() ? '#14161c' : '#1c2a44');
}

/* ---------------- toast / 弹窗 ---------------- */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function openModal(html) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-mask" data-mask="1"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  $('#modal-root').innerHTML = '';
  document.body.style.overflow = '';
}
function confirmModal(title, text, okLabel, okAction, okData = '', danger = false) {
  const data = Object.entries(okData).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  openModal(`<h3>${esc(title)}</h3><p>${text}</p>
    <div class="modal-actions"><button class="btn btn-ghost" data-action="close-modal">取消</button>
    <button class="btn ${danger ? 'btn-primary' : 'btn-primary'}" data-action="${okAction}"${data}>${esc(okLabel)}</button></div>`);
}
