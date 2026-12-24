/* ============================================================
   07 · 路由、全局事件、云同步（可降级）、初始化
   ============================================================ */
let route = { name: 'home', query: {} };
let prevRouteName = '';
let API_OK = false;
let PENDING_CLOUD = null;

const VIEWS = {
  home: homeHtml, library: libraryHtml, practice: practiceHtml, generator: generatorHtml,
  wrong: wrongHtml, more: moreHtml, formulas: formulasHtml, research: researchHtml,
  original: originalHtml, search: searchHtml
};

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const name = path || 'home';
  const query = {};
  new URLSearchParams(qs || '').forEach((v, k) => { query[k] = v; });
  return { name: VIEWS[name] ? name : 'home', query };
}
function go(hash) {
  if (location.hash === hash) { render(); return; }
  location.hash = hash;
}

/* ---------------- 渲染 ---------------- */
function render() {
  route = parseRoute();
  const view = VIEWS[route.name] || homeHtml;
  const isTab = TAB_ROUTES.includes(route.name);
  document.body.classList.toggle('no-nav', !isTab);
  document.body.classList.toggle('wide', route.name === 'generator');
  let keepFormScroll = 0, keepPaperScroll = 0;
  if (route.name === 'generator' && prevRouteName === 'generator') {
    keepFormScroll = $('#gen-form-col') ? $('#gen-form-col').scrollTop : GEN_PAPER_SCROLL;
    keepPaperScroll = $('#paper-scroll') ? $('#paper-scroll').scrollTop : 0;
  }
  app.innerHTML = `<div class="page">${view()}</div>`;
  document.title = (PAGE_TITLE[route.name] ? PAGE_TITLE[route.name] + ' · ' : '') + '线代速刷 · 线性代数期末';
  renderTop(); renderNav();
  if (route.name === 'generator' && prevRouteName === 'generator') {
    const fc = $('#gen-form-col'); if (fc) fc.scrollTop = keepFormScroll;
    GEN_PAPER_SCROLL = keepFormScroll;
    const ps = $('#paper-scroll'); if (ps) ps.scrollTop = keepPaperScroll;
  }
  if (prevRouteName !== route.name) window.scrollTo(0, 0);
  prevRouteName = route.name;
  afterRender();
}
function afterRender() {
  if (route.name === 'practice') afterPractice();
}

/* ---------------- 云同步 ---------------- */
async function checkApi() {
  if (location.protocol === 'file:') { API_OK = false; return false; }
  try {
    const r = await fetch('api/health', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    API_OK = !!j.ok;
  } catch (e) { API_OK = false; }
  return API_OK;
}
function syncPayload() {
  const c = clone(store);
  delete c.session;
  return c;
}
function setSyncStatus(msg) { const el = $('#sync-status'); if (el) el.textContent = msg; }
function makeSyncCode() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s.slice(0, 4) + '-' + s.slice(4);
}
function syncGen() {
  store.syncCode = makeSyncCode(); save(); render();
  toast('已生成同步码，点“上传本机进度”');
}
async function syncCopy() {
  const code = store.syncCode; if (!code) return;
  try { await navigator.clipboard.writeText(code); toast('已复制同步码：' + code); }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制同步码：' + code); } catch (e2) { toast('复制失败，请手动记录：' + code); }
    ta.remove();
  }
}
async function syncPush() {
  const code = store.syncCode; if (!code) { toast('先生成同步码'); return; }
  setSyncStatus('上传中…');
  try {
    const r = await fetch('api/sync/' + encodeURIComponent(code), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: syncPayload() })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || ('HTTP ' + r.status));
    setSyncStatus('已上传 · ' + fmtDate(j.updatedAt || Date.now()));
    toast('已上传到云端');
  } catch (e) { setSyncStatus('上传失败：' + e.message); toast('上传失败：服务不可用或同步码无效'); }
}
async function syncPull() {
  const code = store.syncCode; if (!code) { toast('先生成同步码'); return; }
  setSyncStatus('正在读取云端…');
  try {
    const r = await fetch('api/sync/' + encodeURIComponent(code), { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.status === 404) { setSyncStatus('云端还没有这个同步码的数据'); toast('云端没有这个同步码，先在第一台设备上传'); return; }
    if (!r.ok || !j.ok) throw new Error(j.error || ('HTTP ' + r.status));
    PENDING_CLOUD = j.data || {};
    setSyncStatus('已读取云端 · ' + fmtDate(j.updatedAt || Date.now()));
    confirmModal('用云端进度覆盖本机？', `云端更新于 ${fmtDate(j.updatedAt || Date.now())}。覆盖后本机当前的刷题记录、错题与收藏会被替换，可先导出本机 JSON 备份。`, '覆盖本机', 'sync-pull-ok');
  } catch (e) { setSyncStatus('读取失败：' + e.message); toast('读取失败：' + e.message); }
}
function syncPullConfirm() {
  if (!PENDING_CLOUD) { closeModal(); return; }
  const base = DEFAULT_STORE();
  store = Object.assign(base, PENDING_CLOUD, { settings: Object.assign(base.settings, PENDING_CLOUD.settings || {}) });
  if (!store.syncCode) store.syncCode = makeSyncCode();
  save(); applyTheme(); GEN = loadGen(); PENDING_CLOUD = null; closeModal(); render();
  toast('已应用云端进度');
}

/* ---------------- 导入 / 导出 ---------------- */
function exportAllData() {
  const data = { app: 'linalg-sprint', version: 1, exportedAt: new Date().toISOString(), store };
  download('线代速刷_学习数据_' + todayStr().replace(/-/g, '') + '.json', JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
  toast('已导出学习数据 JSON');
}
function handleImport(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const raw = JSON.parse(reader.result);
      const s = raw.store || raw;
      if (!s || typeof s !== 'object' || !s.answers) throw new Error('bad');
      const base = DEFAULT_STORE();
      store = Object.assign(base, s, { settings: Object.assign(base.settings, s.settings || {}) });
      save(); applyTheme(); GEN = loadGen(); render();
      toast('已导入学习数据');
    } catch (e) { toast('导入失败：不是有效的学习数据 JSON'); }
  };
  reader.readAsText(file, 'utf-8');
}

/* ---------------- 组卷输入 ---------------- */
function handleGenRangeInput(el) {
  const key = el.dataset.genRange;
  const v = parseFloat(el.value);
  if (key === 'freq' || key === 'preferVariants' || key === 'kyBoost') {
    GEN[key] = v;
    const out = el.closest('.range-row')?.querySelector('output');
    if (out) out.textContent = v + '%';
  } else if (key === 'kp') {
    const id = el.dataset.kp; GEN.kpWeights[id] = v;
    const row = el.closest('.kp-weight-row');
    if (row) { row.classList.toggle('zero', v === 0); const out = row.querySelector('output'); if (out) out.textContent = v === 0 ? '排除' : '×' + v; }
  } else if (key.startsWith('diff')) {
    const i = +key.slice(4) - 1;
    GEN.diff[i] = v;
    const n = normDiff(GEN.diff);
    [0, 1, 2].forEach(j => {
      const o = $('#out-diff' + (j + 1)); if (o) o.textContent = Math.round(n[j] * 100) + '%';
      const b = $('#dbar' + (j + 1)); if (b) b.style.width = (n[j] * 100) + '%';
    });
  }
  markCustom(); saveGen();
}
function regenAndRender() { regen(true); }

/* ---------------- 点击动作 ---------------- */
function handleAction(act, btn) {
  const d = btn.dataset;
  switch (act) {
    case 'close-modal': closeModal(); break;
    case 'back': if (history.length > 1) history.back(); else go('#/home'); break;
    case 'theme': {
      store.settings.theme = isDarkNow() ? 'light' : 'dark'; save(); applyTheme(); render(); break;
    }
    case 'theme-set': store.settings.theme = d.value; save(); applyTheme(); render(); break;
    case 'font-set': store.settings.font = d.value; save(); applyTheme(); render(); break;
    case 'start-chapter': { const ch = +d.ch; if (startChapter(ch)) { /* routed */ } break; }
    case 'start-kp': { const k = KPMAP[d.kp]; if (k) startChapter(k.ch, k.id); break; }
    case 'start-src': startSrc(d.src); break;
    case 'home-continue': {
      const s = store.session;
      if (s && s.ids && s.ids.length && !s.finished && !s.submitted) go('#/practice'); else startSrc('random10');
      break;
    }
    case 'home-variant': startSrc('variant'); break;
    case 'home-exam': {
      const cfg = defaultGenConfig('final100'); cfg.seed = makeSeed();
      const p = generatePaper(cfg);
      if (p.error) { toast(p.error); break; }
      startExamPaper(p);
      break;
    }
    case 'gen-preset-go': genSwitchPreset(d.id); go('#/generator'); break;
    case 'start-variant': startVariant(d.kp, d.exclude); break;
    case 'toggle-bookmark': toggleBookmark(d.id); break;
    case 'pick-option': pickOption(d.id, d.k); break;
    case 'reveal': revealCurrent(); break;
    case 'self': selfAssess(d.id, d.ok === '1'); break;
    case 'prev-q': prevQ(); break;
    case 'next-q': nextQ(); break;
    case 'jump-q': jumpQ(+d.i); break;
    case 'finish-session': finishSession(); break;
    case 'submit-exam': submitExamAsk(); break;
    case 'confirm-submit': doSubmitExam(false); break;
    case 'exam-self': examSelf(d.id, d.ok === '1'); break;
    case 'practice-one': practiceOne(d.id); break;
    case 'wrong-filter': WRONG_FILTER = d.ch; render(); break;
    case 'toggle-wrong-detail': { const el = $('#wd-' + d.id); if (el) el.classList.toggle('hidden'); break; }
    case 'remove-wrong': delete store.wrong[d.id]; save(); render(); toast('已移出错题本'); break;
    case 'clear-wrong': confirmModal('清空错题本？', '所有错题记录会被移除，刷题统计不受影响。', '清空', 'clear-wrong-ok'); break;
    case 'clear-wrong-ok': store.wrong = {}; save(); closeModal(); render(); toast('错题本已清空'); break;
    case 'retry-ids': retryWrongIds(String(d.ids || '').split(',').filter(Boolean)); break;
    case 'orig-filter': ORIG_FILTER = d.m; if (d.m !== 'all') ORIG_OPEN[+d.m] = true; render(); break;
    case 'orig-toggle': ORIG_OPEN[+d.m] = !ORIG_OPEN[+d.m]; render(); break;
    case 'search-hot': {
      const q = d.q; SEARCH_Q = q;
      if (route.name === 'search') {
        const inp = $('#search-input'); if (inp) inp.value = q;
        const r = $('#search-results'); if (r) r.innerHTML = searchResultsHtml(q);
      } else go('#/search?q=' + encodeURIComponent(q));
      break;
    }
    case 'formula-jump': {
      const el = document.getElementById('fch' + d.ch);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    /* ---- 组卷器 ---- */
    case 'gen-preset': genSwitchPreset(d.id); break;
    case 'gen-mode': genSwitchMode(d.value); break;
    case 'gen-count': genCount(d.kind, +d.delta); break;
    case 'gen-order': genOrder(d.value); break;
    case 'gen-reset-kp': genResetKp(); break;
    case 'gen-answers':
      GEN.includeAnswers = d.value === '1';
      if (GEN.paper) GEN.paper.includeAnswers = GEN.includeAnswers;
      saveGen(); render();
      break;
    case 'gen-random-seed': GEN.seed = makeSeed(); saveGen(); regen(true); toast('已换种子：' + GEN.seed); break;
    case 'gen-generate': {
      if (!String(GEN.seed || '').trim()) GEN.seed = makeSeed();
      regen(true);
      if (GEN.paper) {
        toast(`已生成：${GEN.paper.count} 题 / ${GEN.paper.total} 分`);
        if (window.innerWidth < 980) setTimeout(() => { const r = $('#gen-result'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      }
      break;
    }
    case 'gen-random-go': {
      GEN.seed = makeSeed(); saveGen(); regen(true);
      if (GEN.paper) {
        toast('已换种子并生成：' + GEN.paper.count + ' 题 / ' + GEN.paper.total + ' 分');
        if (window.innerWidth < 980) setTimeout(() => { const r = $('#gen-result'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
      }
      break;
    }
    case 'gen-save': genSavePaper(); break;
    case 'gen-open-saved': genOpenSaved(d.id); break;
    case 'gen-del-saved': genDeleteSaved(d.id); break;
    case 'gen-del-saved-ok': {
      store.savedPapers = (store.savedPapers || []).filter(s => s.id !== d.id);
      if (GEN.paper && GEN.paper.savedId === d.id) { GEN.paper.savedId = ''; saveGen(); }
      save(); closeModal(); render(); toast('已删除保存的试卷'); break;
    }
    case 'gen-exam': if (GEN.paper) startExamPaper(GEN.paper); break;
    case 'gen-exam-saved': {
      const e = (store.savedPapers || []).find(s => s.id === d.id);
      if (e) startExamPaper(e.paper);
      break;
    }
    case 'gen-print': genPrint(); break;
    case 'gen-export-md': genExportMD(); break;
    case 'gen-export-json': genExportJSON(); break;
    /* ---- 同步与数据 ---- */
    case 'sync-gen': syncGen(); break;
    case 'sync-copy': syncCopy(); break;
    case 'sync-push': syncPush(); break;
    case 'sync-pull': syncPull(); break;
    case 'sync-pull-ok': syncPullConfirm(); break;
    case 'api-recheck': checkApi().then(ok => { render(); toast(ok ? '已连接同步服务' : '仍未检测到同步接口（当前为静态部署）'); }); break;
    case 'export-data': exportAllData(); break;
    case 'reset-data': confirmModal('重置全部进度？', '将清空刷题记录、错题、收藏、保存的试卷与外观设置（不可恢复）。建议先导出 JSON 备份。', '确认重置', 'reset-data-ok', {}, true); break;
    case 'reset-data-ok': {
      const keepTheme = store.settings.theme; store = DEFAULT_STORE(); store.settings.theme = keepTheme;
      GEN = defaultGenConfig('final100'); saveGen(); applyTheme(); closeModal(); render(); toast('全部进度已重置');
      break;
    }
    default: break;
  }
}

document.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    const href = nav.dataset.nav;
    if (nav.tagName === 'A' && href.startsWith('#')) e.preventDefault();
    if (href.startsWith('#')) { go(href); return; }
  }
  const actBtn = e.target.closest('[data-action]');
  if (actBtn) { handleAction(actBtn.dataset.action, actBtn); return; }
  if (e.target.matches && e.target.matches('[data-mask]')) closeModal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('[role="button"][data-action]')) {
    e.preventDefault(); handleAction(e.target.dataset.action, e.target);
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'formula-search') { FORMULA_Q = el.value; refreshFormulaList(); return; }
  if (el.id === 'search-input') { SEARCH_Q = el.value; const r = $('#search-results'); if (r) r.innerHTML = searchResultsHtml(el.value); return; }
  if (el.dataset && el.dataset.genRange) { handleGenRangeInput(el); return; }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset && el.dataset.genRange) { regenAndRender(); return; }
  if (el.dataset && el.dataset.genScore) {
    const kind = el.dataset.genScore;
    GEN.scores[kind] = Math.max(1, Math.min(20, Math.round(+el.value || 1)));
    markCustom(); saveGen(); regen(true); return;
  }
  if (el.id === 'gen-title') { GEN.title = el.value.trim() || '线性代数模拟卷'; saveGen(); regen(true); return; }
  if (el.id === 'gen-time') { GEN.time = Math.max(10, Math.min(240, Math.round(+el.value || 120))); saveGen(); regen(true); return; }
  if (el.id === 'gen-seed') { GEN.seed = el.value.trim() || makeSeed(); saveGen(); regen(true); return; }
  if (el.id === 'import-file') { handleImport(el.files && el.files[0]); return; }
  if (el.id === 'sync-code-input') {
    const v = el.value.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (v.length < 4) { toast('同步码至少 4 位（字母/数字/连字符）'); return; }
    store.syncCode = v; save(); render(); toast('同步码已设为 ' + v);
    return;
  }
});
window.addEventListener('hashchange', () => { render(); });
window.addEventListener('scroll', () => { const top = $('#topbar'); if (top) top.classList.toggle('scrolled', window.scrollY > 8); }, { passive: true });
window.addEventListener('afterprint', () => { const pv = $('#print-view'); if (pv) pv.innerHTML = ''; });

/* 跟随系统主题变化 */
if (window.matchMedia) {
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (store.settings.theme === 'auto') { applyTheme(); renderTop(); }
    });
  } catch (e) { /* 旧浏览器忽略 */ }
}

/* ---------------- 启动 ---------------- */
applyTheme();
if (!location.hash) location.hash = '#/home';
render();
checkApi().then(ok => {
  if (ok && route.name === 'more') render();
  else if (!ok && route.name === 'more') render();
});

/* PWA：登记 Service Worker，让已访问过的页面断网也能打开（file:// 与离线单文件模式自动跳过） */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.__OFFLINE_SINGLE__) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* 静态托管不支持时忽略 */ });
  });
}
