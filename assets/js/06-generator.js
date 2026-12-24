/* ============================================================
   06 · 智能组卷：引擎 + 组卷器页面 + 试卷渲染 + 导出/打印
   ============================================================ */
const FINAL_KP_IDS = KP.filter(k => k.ch <= 4).map(k => k.id);
const KY_KP_IDS = KP.filter(k => k.ch === 5).map(k => k.id);
const ALL_KP_IDS = KP.map(k => k.id);
const DIFF_LABEL = { 1: '基础', 2: '中档', 3: '较难' };
const ORDER_LABEL = { type: '按题型', module: '按章节', kp: '按知识点', difficulty: '由易到难', random: '完全随机' };
const SRC_NAMES = { original: '原卷', variant: '变式', classic: '名校', kaoyan: '考研' };
const GEN_MAX_COUNT = 12;

/* ---------------- 随机与配置 ---------------- */
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function makeSeed() {
  const d = new Date();
  const tail = String(Math.floor(1000 + Math.random() * 9000));
  return `${String(d.getFullYear()).slice(2)}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${tail}`;
}
function defaultGenConfig(presetId) {
  const p = PRESETS.find(x => x.id === presetId) || PRESETS.find(x => x.id === 'final100') || PRESETS[0];
  const final = p.mode !== 'kaoyan';
  const kpWeights = {};
  ALL_KP_IDS.forEach(id => { kpWeights[id] = final ? 1 : (id.startsWith('K') ? 2.5 : 1); });
  return {
    presetId: p.id, mode: p.mode, title: p.name + '模拟卷', subtitle: p.subtitle, time: p.time,
    counts: clone(p.counts), scores: clone(p.scores),
    diff: [p.diff['1'] || 1, p.diff['2'] || 1, p.diff['3'] || 1],
    kpWeights, freq: 50, preferVariants: Math.round((p.preferVariants || 0) * 100),
    kyBoost: 70, order: p.order || 'type', seed: makeSeed(), includeAnswers: true, paper: null
  };
}
function loadGen() {
  const c = store.gen;
  if (c && c.counts && c.scores) {
    const base = defaultGenConfig(c.presetId && PRESETS.some(p => p.id === c.presetId) ? c.presetId : 'final100');
    const merged = Object.assign(base, clone(c));
    merged.paper = c.paper || null;
    return merged;
  }
  return defaultGenConfig('final100');
}
let GEN = loadGen();
function saveGen() { store.gen = GEN; save(); }
function currentGenConfig() {
  const c = clone(GEN); delete c.paper; return c;
}
function genPool(mode) {
  const base = QS.filter(q => !q.duplicateOf);
  return mode === 'kaoyan' ? base : base.filter(q => q.origin === 'final');
}
function normDiff(arr) {
  const s = sum(arr.map(x => Math.max(0, +x || 0)));
  if (!s) return [1 / 3, 1 / 3, 1 / 3];
  return arr.map(x => Math.max(0, +x || 0) / s);
}
function allocateQuota(n, pct) {
  if (n <= 0) return [0, 0, 0];
  const raw = pct.map(p => p * n);
  const q = raw.map(Math.floor);
  let left = n - sum(q);
  const order = raw.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f);
  for (let k = 0; left > 0 && k < order.length; k++, left--) q[order[k].i]++;
  return q;
}
function stemKey(q) {
  return plainText(q.stem).replace(/[\s（）()，,。.；;：:、]/g, '').toLowerCase();
}
function weightedPickOnce(cands, weightFn, rng) {
  let total = 0;
  const ws = cands.map(q => { const w = Math.max(0, weightFn(q)); total += w; return w; });
  if (total <= 0) return null;
  let r = rng() * total;
  for (let i = 0; i < cands.length; i++) { r -= ws[i]; if (r <= 0) return cands[i]; }
  return cands[cands.length - 1];
}

/* ---------------- 抽样：题型 × 难度配额 × 知识点/考频/来源权重 ---------------- */
function selectForKind(kind, want, cfg, rng, selected, usedStems, pool, kpCount) {
  const kpW = cfg.kpWeights || {};
  const activePool = pool.filter(q => q.kind === kind && (kpW[q.kp] === undefined ? 1 : kpW[q.kp]) > 0);
  const pct = normDiff(cfg.diff || [1, 1, 1]);
  const quota = allocateQuota(want, pct);
  const picked = [];
  const freqEm = (cfg.freq || 0) / 100;
  const pv = (cfg.preferVariants || 0) / 100;
  const kyB = (cfg.kyBoost || 0) / 100;
  function baseWeight(q) {
    const kw = kpW[q.kp] === undefined ? 1 : kpW[q.kp];
    const freqPart = Math.max(0.25, 1 + freqEm * ((q.freq || 3) - 2.5) / 2.5 * 1.15);
    let srcPart = 1;
    if (q.source === 'variant') srcPart = 1 + 2.0 * pv;
    else if (q.source === 'classic') srcPart = 1 + 2.6 * pv;
    else if (q.source === 'kaoyan') srcPart = cfg.mode === 'kaoyan' ? (1 + 2.6 * kyB) : 0;
    else srcPart = Math.max(0.35, 1 - 0.3 * pv);
    const div = 1 / (1 + 0.9 * (kpCount[q.kp] || 0));
    return Math.max(0.0001, kw * freqPart * srcPart * div);
  }
  const avail = () => activePool.filter(q => !selected.has(q.id) && !usedStems.has(stemKey(q)));
  function tryPick(diff) {
    const cands = avail().filter(q => diff ? q.difficulty === diff : true);
    const chosen = weightedPickOnce(cands, baseWeight, rng);
    if (!chosen) return false;
    selected.add(chosen.id); usedStems.add(stemKey(chosen)); picked.push(chosen.id);
    kpCount[chosen.kp] = (kpCount[chosen.kp] || 0) + 1;
    return true;
  }
  outer: for (let d = 1; d <= 3; d++) {
    for (let i = 0; i < quota[d - 1]; i++) {
      if (picked.length >= want) break outer;
      if (!tryPick(d)) break; // 该难度不够，稍后从其他难度补
    }
  }
  while (picked.length < want) { if (!tryPick(null)) break; }
  return picked;
}

/* ---------------- 排序 ---------------- */
function orderPaperIds(ids, order, rng) {
  const qs = ids.map(id => QMAP.get(id)).filter(Boolean);
  if (order === 'random') return shuffle(qs, rng).map(q => q.id);
  const cmp = {
    type: (a, b) => (KIND_ORDER[a.kind] - KIND_ORDER[b.kind]) || (a.chapter - b.chapter) || String(a.kp).localeCompare(String(b.kp)) || (a.difficulty - b.difficulty) || String(a.id).localeCompare(String(b.id)),
    module: (a, b) => (a.chapter - b.chapter) || (KIND_ORDER[a.kind] - KIND_ORDER[b.kind]) || String(a.kp).localeCompare(String(b.kp)) || (a.difficulty - b.difficulty) || String(a.id).localeCompare(String(b.id)),
    kp: (a, b) => (a.chapter - b.chapter) || String(a.kp).localeCompare(String(b.kp)) || (KIND_ORDER[a.kind] - KIND_ORDER[b.kind]) || (a.difficulty - b.difficulty) || String(a.id).localeCompare(String(b.id)),
    difficulty: (a, b) => (a.difficulty - b.difficulty) || (KIND_ORDER[a.kind] - KIND_ORDER[b.kind]) || (a.chapter - b.chapter) || String(a.kp).localeCompare(String(b.kp)) || String(a.id).localeCompare(String(b.id)),
  }[order] || null;
  return qs.slice().sort(cmp).map(q => q.id);
}

/* ---------------- 生成 ---------------- */
function generatePaper(cfg) {
  const mode = cfg.mode === 'kaoyan' ? 'kaoyan' : 'final';
  const wantTotal = sum(KINDS.map(k => Math.max(0, Math.floor(+cfg.counts[k] || 0))));
  if (wantTotal <= 0) return { error: '题量为 0：请至少给一个题型分配题目。' };
  const seed = String(cfg.seed || makeSeed()).trim() || makeSeed();
  const rng = mulberry32(hashSeed(seed + '|' + mode));
  const pool = genPool(mode);
  const selected = new Set(), usedStems = new Set(), kpCount = {};
  // 原卷中的重复题（同题干）预先只保留第一次出现
  const sections = [], shortages = [];
  KINDS.forEach(kind => {
    const want = Math.max(0, Math.floor(+cfg.counts[kind] || 0));
    if (!want) return;
    const picked = selectForKind(kind, want, cfg, rng, selected, usedStems, pool, kpCount);
    if (picked.length < want) {
      const availKp = pool.filter(q => q.kind === kind && (cfg.kpWeights[q.kp] === undefined ? 1 : cfg.kpWeights[q.kp]) > 0).length;
      shortages.push({ kind, want, got: picked.length, avail: availKp });
    }
    if (picked.length) {
      sections.push({
        kind, label: KIND_LABEL[kind], scoreEach: Math.max(0, +cfg.scores[kind] || 0),
        ids: orderPaperIds(picked, cfg.order, rng)
      });
    }
  });
  if (!sections.length) return { error: '没有符合条件的题目：请调高知识点权重，或增加题量。' };
  const ids = [];
  const scores = {};
  sections.forEach(sec => {
    sec.subtotal = sec.ids.length * sec.scoreEach;
    scores[sec.kind] = sec.scoreEach;
    sec.ids.forEach(id => ids.push(id));
  });
  const total = sum(sections.map(s => s.subtotal));
  const stats = {
    byChapter: {}, byKp: {}, byDiff: { 1: 0, 2: 0, 3: 0 }, bySource: {}, byKind: {}
  };
  ids.forEach(id => {
    const q = QMAP.get(id); if (!q) return;
    const ch = q.chapter === 5 ? '考研' : '第' + q.chapter + '章';
    stats.byChapter[ch] = (stats.byChapter[ch] || 0) + 1;
    stats.byKp[q.kp] = (stats.byKp[q.kp] || 0) + 1;
    stats.byDiff[q.difficulty] = (stats.byDiff[q.difficulty] || 0) + 1;
    stats.bySource[q.source] = (stats.bySource[q.source] || 0) + 1;
    stats.byKind[q.kind] = (stats.byKind[q.kind] || 0) + 1;
  });
  const norm = normDiff(cfg.diff || [1, 1, 1]);
  const paper = {
    title: (cfg.title || '线性代数模拟卷').trim(), subtitle: cfg.subtitle || '',
    mode, presetId: cfg.presetId || 'custom', seed, time: Math.max(10, +cfg.time || 120),
    durationMin: Math.max(10, +cfg.time || 120), createdAt: Date.now(),
    total, count: ids.length, ids, sections, scores,
    order: cfg.order || 'type', diffTarget: norm.map(x => Math.round(x * 100)),
    stats, shortages, includeAnswers: cfg.includeAnswers !== false, savedId: ''
  };
  return paper;
}
function regen(renderNow = true) {
  const p = generatePaper(GEN);
  if (p.error) { GEN.paper = null; toast(p.error); }
  else GEN.paper = p;
  saveGen();
  if (renderNow) render();
}

/* ---------------- 试卷渲染 ---------------- */
function paperOptionsHtml(q) {
  const entries = Object.entries(q.options || {});
  if (!entries.length) return '';
  const maxLen = Math.max(...entries.map(([, v]) => plainText(v).length));
  const cls = maxLen > 24 ? 'one' : maxLen > 11 ? 'two' : 'four';
  return `<div class="opts ${cls}">` + entries.map(([k, v]) =>
    `<div class="opt"><span class="ol">${k}.</span><span class="ot">${rich(v)}</span></div>`).join('') + `</div>`;
}
function paperNotice(paper) {
  return paper.mode === 'kaoyan'
    ? '本卷为考研拓展模式，包含特征值、相似对角化、二次型等期末范围外内容，请与期末四章复习区分使用。'
    : '本卷仅覆盖行列式、矩阵、向量组、线性方程组四章，不含特征值、相似对角化、二次型；标注【修正】的题目已按确认错误更正。';
}
function paperHtml(paper, opts = {}) {
  const withAns = opts.withAnswers !== false;
  let no = 0;
  const secs = paper.sections.map((sec, si) => {
    const qs = sec.ids.map(id => QMAP.get(id)).filter(Boolean);
    const head = `<div class="p-sec">${CN_NUM[si]}、${esc(KIND_LABEL[sec.kind])}<small>共 ${qs.length} 小题，每小题 ${sec.scoreEach} 分，共 ${qs.length * sec.scoreEach} 分</small></div>`;
    const body = qs.map(q => {
      no++;
      return `<div class="pq" id="pq-${no}">
        <div class="pq-head"><span class="pq-no">${no}.</span><span class="pq-score">${sec.scoreEach} 分</span></div>
        <div class="pq-stem">${rich(q.stem)}</div>${q.options ? paperOptionsHtml(q) : ''}
      </div>`;
    }).join('');
    return head + body;
  }).join('');
  let ans = '';
  if (withAns) {
    let n2 = 0;
    const items = paper.sections.map((sec, si) => {
      const qs = sec.ids.map(id => QMAP.get(id)).filter(Boolean);
      const group = qs.map(q => {
        n2++;
        const kp = kpOf(q);
        return `<div class="ans-item">
          <span class="an-no">${n2}.</span><span class="an-tag">${esc(KIND_LABEL[q.kind])} · ${esc(q.kp)} ${esc(kp.short || kp.name)}</span>
          ${q.kind === 'proof' ? '' : `<div class="an-line"><b>答案</b>${rich(q.answer)}</div>`}
          <div class="an-line an-ana"><b>${q.kind === 'proof' ? '证明' : '解析'}</b>${rich(q.analysis)}</div>
          ${q.why ? `<div class="an-line"><b>考法</b>${rich(q.why)}</div>` : ''}
          ${q.note ? `<div class="an-line"><b>${q.corr ? '【修正】' : q.duplicateOf ? '【原卷重复】' : '【说明】'}</b>${rich(q.note)}</div>` : ''}
        </div>`;
      }).join('');
      return `<div class="ans-sec" style="margin-top:8px"><div class="p-sec" style="margin-top:10px">${CN_NUM[si]}、${esc(KIND_LABEL[sec.kind])}</div>${group}</div>`;
    }).join('');
    ans = `<div class="answer-page">
      <h2>参考答案与解析</h2>
      <div class="ans-note">选择题自动判分；填空、计算、综合、证明题按解析要点自评</div>
      ${items}
    </div>`;
  }
  return `<div class="p-head">
      <div class="p-kicker">${paper.mode === 'kaoyan' ? '考研线性代数 · 独立拓展' : '线性代数期末 · 智能组卷'}</div>
      <h1>${esc(paper.title)}</h1>
      ${paper.subtitle ? `<div class="p-sub">${esc(paper.subtitle)}</div>` : ''}
      <div class="p-meta"><span>满分 ${paper.total} 分</span><span>建议用时 ${paper.time} 分钟</span><span>共 ${paper.count} 题</span><span>生成 ${fmtDate(paper.createdAt)}</span><span>种子 ${esc(paper.seed)}</span></div>
    </div>
    <div class="p-notice">${paperNotice(paper)}</div>
    ${secs}${ans}`;
}
function paperToMarkdown(paper, withAnswers = true) {
  const lines = [];
  lines.push(`# ${paper.title}`, '');
  if (paper.subtitle) lines.push(`> ${paper.subtitle}`, '');
  lines.push(`- 满分：${paper.total} 分　建议用时：${paper.time} 分钟　共 ${paper.count} 题`);
  lines.push(`- 生成时间：${new Date(paper.createdAt).toLocaleString('zh-CN')}　种子：${paper.seed}　模式：${paper.mode === 'kaoyan' ? '考研拓展' : '期末范围'}`);
  lines.push(`- ${paperNotice(paper)}`, '');
  let no = 0;
  const map = [];
  paper.sections.forEach((sec, si) => {
    const qs = sec.ids.map(id => QMAP.get(id)).filter(Boolean);
    lines.push(`## ${CN_NUM[si]}、${KIND_LABEL[sec.kind]}（共 ${qs.length} 小题，每小题 ${sec.scoreEach} 分，共 ${qs.length * sec.scoreEach} 分）`, '');
    qs.forEach(q => {
      no++;
      map.push({ no, q, sec });
      lines.push(`**${no}.** ${q.stem}`, '');
      if (q.options) {
        Object.entries(q.options).forEach(([k, v]) => lines.push(`${k}. ${v}`));
        lines.push('');
      }
    });
  });
  if (withAnswers) {
    lines.push('---', '', '# 参考答案与解析', '');
    map.forEach(({ no, q }) => {
      lines.push(`**${no}.** ${KIND_LABEL[q.kind]} · ${q.kp} ${kpOf(q).name}`, '');
      if (q.kind !== 'proof') lines.push(`- **答案**：${q.answer}`);
      lines.push(`- **${q.kind === 'proof' ? '证明' : '解析'}**：${q.analysis}`);
      if (q.why) lines.push(`- **考法**：${q.why}`);
      if (q.note) lines.push(`- **${q.corr ? '【修正】' : q.duplicateOf ? '【原卷重复】' : '【说明】'}**：${q.note}`);
      lines.push('');
    });
  }
  return lines.join('\n');
}

/* ---------------- 组卷器：页面 ---------------- */
let GEN_PAPER_SCROLL = 0;
function markCustom() {
  GEN.presetId = 'custom';
  $$('.preset-pill').forEach(el => el.classList.toggle('active', el.dataset.id === GEN.presetId));
}
function genTotalPreview() {
  const count = sum(KINDS.map(k => Math.max(0, +GEN.counts[k] || 0)));
  const total = sum(KINDS.map(k => Math.max(0, +GEN.counts[k] || 0) * Math.max(0, +GEN.scores[k] || 0)));
  return { count, total };
}
function genSummaryHtml(paper) {
  const kpIds = Object.keys(paper.stats.byKp).sort((a, b) => String(a).localeCompare(String(b)));
  const maxKp = Math.max(1, ...Object.values(paper.stats.byKp));
  const kpRows = kpIds.map(id => {
    const k = KPMAP[id] || { short: id, name: id };
    const n = paper.stats.byKp[id];
    return `<div class="kp-dist-row"><div class="kl"><b>${esc(id)}</b> ${esc(k.short || k.name)}</div><div class="bar"><i style="width:${Math.round(n / maxKp * 100)}%"></i></div><span>${n} 题</span></div>`;
  }).join('');
  const d = paper.stats.byDiff; const ds = d[1] + d[2] + d[3] || 1;
  const srcChips = Object.entries(paper.stats.bySource).map(([k, v]) => `<span class="chip ${k === 'classic' ? 'gold' : k === 'variant' ? 'green' : k === 'kaoyan' ? 'red' : ''}">${SRC_NAMES[k] || k} ${v}</span>`).join('');
  const chChips = Object.entries(paper.stats.byChapter).map(([k, v]) => `<span class="chip blue">${esc(k)} ${v}</span>`).join('');
  return `<div class="stat-tiles">
      <div class="stat-tile"><b>${paper.total}</b><span>满分</span><small>${paper.sections.map(s => KIND_LABEL[s.kind].slice(0, 2) + s.ids.length).join(' · ')}</small></div>
      <div class="stat-tile"><b>${paper.count}</b><span>题目数</span><small>${Object.keys(paper.stats.byKp).length} 个知识点</small></div>
      <div class="stat-tile"><b>${paper.time}<small style="display:inline;font-size:.68rem;font-weight:600"> 分钟</small></b><span>建议用时</span><small>${paper.mode === 'kaoyan' ? '考研拓展' : '期末范围'}</small></div>
      <div class="stat-tile"><b style="font-size:1rem;letter-spacing:.02em">${esc(paper.seed)}</b><span>随机种子</span><small>同种子可复现</small></div>
    </div>
    <div class="card" style="margin-bottom:12px;padding:13px 14px">
      <div class="row between wrap" style="margin-bottom:8px"><b style="font-size:.88rem">覆盖与配比</b><span class="muted tiny">目标难度 ${paper.diffTarget.join(' / ')}</span></div>
      <div class="chip-row" style="margin-bottom:8px">${chChips}${srcChips}</div>
      <div class="diff-bars"><i class="d1" style="width:${d[1] / ds * 100}%"></i><i class="d2" style="width:${d[2] / ds * 100}%"></i><i class="d3" style="width:${d[3] / ds * 100}%"></i></div>
      <div class="row between muted tiny" style="margin-bottom:10px"><span>基础 ${d[1]} 题</span><span>中档 ${d[2]} 题</span><span>较难 ${d[3]} 题</span></div>
      <div class="kp-dist">${kpRows}</div>
    </div>`;
}
function genFormHtml() {
  const pool = genPool(GEN.mode);
  const counts = KINDS.map(kind => {
    const avail = pool.filter(q => q.kind === kind && (GEN.kpWeights[q.kp] === undefined ? 1 : GEN.kpWeights[q.kp]) > 0).length;
    const n = Math.max(0, +GEN.counts[kind] || 0);
    return `<div class="gen-row">
      <div class="gl">${KIND_LABEL[kind]}<small>可用 ${avail}</small></div>
      <div class="stepper">
        <button type="button" data-action="gen-count" data-kind="${kind}" data-delta="-1" aria-label="减少">−</button>
        <b>${n}</b>
        <button type="button" data-action="gen-count" data-kind="${kind}" data-delta="1" aria-label="增加">+</button>
      </div>
      <span class="muted tiny">×</span>
      <input class="score-input" type="number" data-gen-score="${kind}" min="1" max="20" step="1" value="${GEN.scores[kind]}" aria-label="${KIND_LABEL[kind]}每题分值">
      <span class="muted tiny">分</span>
    </div>`;
  }).join('');
  const d = GEN.diff, dn = normDiff(d).map(x => Math.round(x * 100));
  const diffRows = [1, 2, 3].map((dv, i) => `<div class="range-row">
      <label>${DIFF_LABEL[dv]}题占比</label>
      <input type="range" min="0" max="100" step="5" value="${d[i]}" data-gen-range="diff${dv}" aria-label="${DIFF_LABEL[dv]}题占比">
      <output id="out-diff${dv}">${dn[i]}%</output>
    </div>`).join('');
  const kpList = KP.filter(k => GEN.mode === 'final' ? k.ch <= 4 : true);
  const kpRows = kpList.map(k => {
    const v = GEN.kpWeights[k.id] === undefined ? 1 : GEN.kpWeights[k.id];
    return `<div class="kp-weight-row ${v === 0 ? 'zero' : ''}" id="kprow-${k.id}">
      <div class="kl"><em>${esc(k.id)}</em>${esc(k.short || k.name)}${k.ch === 5 ? ' <span class="badge red">考研</span>' : ''}</div>
      <input type="range" min="0" max="3" step="0.5" value="${v}" data-gen-range="kp" data-kp="${k.id}" aria-label="${esc(k.short || k.name)}权重" style="width:84px;accent-color:var(--primary);flex:none">
      <output style="width:28px;text-align:right;font-size:.74rem;font-variant-numeric:tabular-nums;flex:none">${v === 0 ? '排除' : '×' + v}</output>
    </div>`;
  }).join('');
  const orderBtns = Object.entries(ORDER_LABEL).map(([v, l]) =>
    `<button type="button" class="${GEN.order === v ? 'active' : ''}" data-action="gen-order" data-value="${v}">${l}</button>`).join('');
  const t = genTotalPreview();
  return `
  <div class="preset-scroll">
    ${PRESETS.map(p => `<button type="button" class="preset-pill ${GEN.presetId === p.id ? 'active' : ''}" data-action="gen-preset" data-id="${p.id}"><b>${esc(p.name)}</b><span>${esc(p.subtitle)}</span></button>`).join('')}
  </div>

  <div class="gen-card">
    <h3>${icon('sliders')} 模式与信息 <small>${GEN.mode === 'kaoyan' ? '考研独立模式' : '期末四章范围'}</small></h3>
    <div class="seg" style="margin-bottom:10px">
      <button type="button" class="${GEN.mode === 'final' ? 'active' : ''}" data-action="gen-mode" data-value="final">期末模式（四章）</button>
      <button type="button" class="${GEN.mode === 'kaoyan' ? 'active' : ''}" data-action="gen-mode" data-value="kaoyan">考研拓展模式</button>
    </div>
    <div class="gen-row" style="border-bottom:0;padding-bottom:2px">
      <div class="gl" style="flex:none;width:44px">标题</div>
      <input id="gen-title" type="text" value="${esc(GEN.title)}" maxlength="40" placeholder="试卷标题">
    </div>
    <div class="gen-row" style="border-bottom:0;padding-top:4px">
      <div class="gl" style="flex:none;width:96px">建议用时（分钟）</div>
      <input id="gen-time" type="number" min="10" max="240" step="5" value="${GEN.time}" style="width:90px">
    </div>
  </div>

  <div class="gen-card">
    <h3>${icon('layers')} 题型配比与分值 <small>共 ${t.count} 题 · ${t.total} 分</small></h3>
    ${counts}
    <div class="gen-total"><span>当前合计</span><span><b id="gen-total-preview">${t.total}</b> 分 · <span id="gen-count-preview">${t.count}</span> 题</span></div>
  </div>

  <div class="gen-card">
    <h3>${icon('target')} 难度与权重 <small>加权无放回抽样</small></h3>
    ${diffRows}
    <div class="diff-bars" style="margin:8px 0 12px"><i class="d1" id="dbar1" style="width:${dn[0]}%"></i><i class="d2" id="dbar2" style="width:${dn[1]}%"></i><i class="d3" id="dbar3" style="width:${dn[2]}%"></i></div>
    <div class="range-row"><label>考频权重</label><input type="range" min="0" max="100" step="5" value="${GEN.freq}" data-gen-range="freq" aria-label="考频权重"><output id="out-freq">${GEN.freq}%</output></div>
    <div class="range-row"><label>变式/名校偏好</label><input type="range" min="0" max="100" step="5" value="${GEN.preferVariants}" data-gen-range="preferVariants" aria-label="变式与名校偏好"><output id="out-preferVariants">${GEN.preferVariants}%</output></div>
    <div class="range-row ${GEN.mode === 'kaoyan' ? '' : 'hidden'}" id="row-kyboost"><label>考研题优先</label><input type="range" min="0" max="100" step="5" value="${GEN.kyBoost}" data-gen-range="kyBoost" aria-label="考研题优先"><output id="out-kyBoost">${GEN.kyBoost}%</output></div>
    <p class="muted tiny" style="margin:6px 0 0;line-height:1.6">抽样权重 = 知识点权重 × 考频系数 × 来源偏好 × 考点分散系数；难度先按占比分配名额，不足时从其他难度补足。</p>
  </div>

  <div class="gen-card">
    <h3>${icon('book')} 知识点权重 <small>0 = 不考，最高 ×3</small></h3>
    <div class="kp-weight-grid">${kpRows}</div>
    <div class="btn-row" style="margin-top:9px"><button type="button" class="btn btn-sm btn-ghost" data-action="gen-reset-kp">${icon('refresh')} 恢复默认权重</button></div>
  </div>

  <div class="gen-card">
    <h3>${icon('wand')} 排布与种子 <small>${ORDER_LABEL[GEN.order] || ''}</small></h3>
    <div class="seg" style="flex-wrap:wrap;margin-bottom:10px">${orderBtns}</div>
    <div class="seed-row" style="margin-bottom:9px">
      <input id="gen-seed" type="text" value="${esc(GEN.seed)}" maxlength="24" placeholder="随机种子" aria-label="随机种子">
      <button type="button" class="btn btn-sm" data-action="gen-random-seed" title="换一个随机种子">${icon('shuffle')} 换种子</button>
    </div>
    <div class="setting-row" style="padding-top:2px">
      <div class="sl">试卷显示答案页<small>关闭后只看题，适合直接打印测验</small></div>
      <div class="seg" style="flex:none"><button type="button" class="${GEN.includeAnswers ? 'active' : ''}" data-action="gen-answers" data-value="1">含答案</button><button type="button" class="${!GEN.includeAnswers ? 'active' : ''}" data-action="gen-answers" data-value="0">仅试题</button></div>
    </div>
    <div class="gen-actions">
      <button type="button" class="btn btn-primary btn-lg" data-action="gen-generate">${icon('spark')} 生成试卷</button>
      <button type="button" class="btn btn-lg" data-action="gen-random-go" title="换种子并立即生成">${icon('dice')} 随机一套</button>
    </div>
  </div>`;
}
function savedPapersHtml() {
  if (!store.savedPapers || !store.savedPapers.length) return '';
  return `<div class="sec-head" style="margin-top:20px"><h2>已保存试卷</h2><span class="muted small">${store.savedPapers.length} 套</span></div>
    <div class="saved-list">${store.savedPapers.map(s => `<div class="saved-item">
      <div class="si"><b>${esc(s.title)}</b><span>${s.total} 分 · ${s.count} 题 · ${s.mode === 'kaoyan' ? '考研' : '期末'} · ${fmtDate(s.createdAt)}</span></div>
      <button class="btn btn-sm btn-soft" data-action="gen-open-saved" data-id="${s.id}">打开</button>
      <button class="btn btn-sm" data-action="gen-exam-saved" data-id="${s.id}">${icon('clock')} 模拟考</button>
      <button class="icon-btn plain" data-action="gen-del-saved" data-id="${s.id}" aria-label="删除试卷" style="width:30px;height:30px">${icon('trash')}</button>
    </div>`).join('')}</div>`;
}
function genResultHtml() {
  const p = GEN.paper;
  if (!p) {
    return `<div class="paper-empty" id="gen-result">
      <div class="big">🎲</div><h3>左边调好参数，点“生成试卷”</h3>
      <p>也可以先选一个预设：期末标准 100 分、基础夯实 100 分、名校拔高 100 分、50 分自测或考研 34 分。</p>
      <div class="btn-row" style="justify-content:center;margin-top:14px"><button class="btn btn-primary" data-action="gen-preset" data-id="final100">生成期末标准卷</button><button class="btn" data-action="gen-random-go">随机一套</button></div>
    </div>${savedPapersHtml()}`;
  }
  const shortageHtml = p.shortages && p.shortages.length
    ? `<div class="note-box corr" style="margin-bottom:10px"><b>题量已自动调整：</b>${p.shortages.map(s => `${KIND_LABEL[s.kind]}想要 ${s.want} 题，符合条件的只有 ${s.got} 题（可用 ${s.avail} 题）`).join('；')}。可降低部分知识点权重到非零，或换其他题型补足。</div>` : '';
  return `<div id="gen-result">
    <div class="result-top">
      <h2>${esc(p.title)}</h2>
      <span class="badge ${p.mode === 'kaoyan' ? 'red' : 'navy'}">${p.mode === 'kaoyan' ? '考研拓展' : '期末范围'}</span>
      ${p.presetId && p.presetId !== 'custom' ? `<span class="badge orange">${esc((PRESETS.find(x => x.id === p.presetId) || {}).name || '预设')}</span>` : '<span class="badge gray">自定义</span>'}
    </div>
    ${shortageHtml}
    ${genSummaryHtml(p)}
    <div class="paper-wrap">
      <div class="paper-toolbar">
        <button class="btn btn-primary btn-sm" data-action="gen-exam">${icon('clock')} 加入模拟考试</button>
        <button class="btn btn-sm" data-action="gen-print">${icon('printer')} 打印</button>
        <button class="btn btn-sm" data-action="gen-export-md">${icon('download')} 导出 MD</button>
        <button class="btn btn-sm" data-action="gen-export-json">导出 JSON</button>
        <span class="spacer"></span>
        <button class="btn btn-sm btn-soft" data-action="gen-save">${icon('bookmark')} 保存试卷</button>
      </div>
      <div class="paper-scroll ${p.includeAnswers ? '' : 'answers-off'}" id="paper-scroll">
        <div class="paper">${paperHtml(p, { withAnswers: p.includeAnswers })}</div>
      </div>
    </div>
    <p class="muted tiny" style="margin:9px 2px 0">提示：手机上可左右/上下滑动查看整卷；打印时自动只打印试卷区（含答案页时答案单独起页）。</p>
  </div>${savedPapersHtml()}`;
}
function generatorHtml() {
  return `
  <div class="page-head">
    <div class="kicker">SMART PAPER GENERATOR</div>
    <h1>智能组卷</h1>
    <p>按题型配比、知识点权重、难度、考频与种子组卷；同一套卷不重复，同种子可复现，带答案页、打印与导出。</p>
  </div>
  <div class="gen-layout">
    <div class="gen-form-col" id="gen-form-col">${genFormHtml()}</div>
    <div class="gen-result" id="gen-result-col">${genResultHtml()}</div>
  </div>`;
}

/* ---------------- 组卷器：动作 ---------------- */
function genSwitchPreset(id) {
  const p = PRESETS.find(x => x.id === id); if (!p) return;
  GEN = defaultGenConfig(id);
  saveGen(); regen(true);
  toast('已按「' + p.name + '」生成');
}
function genSwitchMode(mode) {
  if (GEN.mode === mode) return;
  const base = defaultGenConfig(mode === 'kaoyan' ? 'kaoyan34' : 'final100');
  base.presetId = 'custom';
  base.title = mode === 'kaoyan' ? '考研线代模拟卷' : '期末线代模拟卷';
  base.subtitle = mode === 'kaoyan' ? '独立拓展 · 含特征值/二次型' : '期末四章 · 自定义组卷';
  base.seed = GEN.seed; base.time = GEN.time;
  GEN = base; saveGen(); regen(true);
  toast(mode === 'kaoyan' ? '已切到考研拓展模式' : '已切回期末四章模式');
}
function genCount(kind, delta) {
  const pool = genPool(GEN.mode);
  const availKp = q => GEN.kpWeights[q.kp] === undefined ? 1 : GEN.kpWeights[q.kp];
  const avail = pool.filter(q => q.kind === kind && availKp(q) > 0).length;
  const cur = Math.max(0, +GEN.counts[kind] || 0);
  const max = Math.min(GEN_MAX_COUNT, Math.max(cur, avail));
  GEN.counts[kind] = Math.max(0, Math.min(max, cur + delta));
  markCustom(); saveGen(); regen(true);
}
function genOrder(order) {
  GEN.order = order; saveGen(); regen(true);
}
function genResetKp() {
  const final = GEN.mode !== 'kaoyan';
  ALL_KP_IDS.forEach(id => { GEN.kpWeights[id] = final ? 1 : (id.startsWith('K') ? 2.5 : 1); });
  markCustom(); saveGen(); regen(true); toast('知识点权重已恢复默认');
}
function genSavePaper() {
  const p = GEN.paper; if (!p) return;
  if (p.savedId && store.savedPapers.some(s => s.id === p.savedId)) { toast('这套卷已经保存过了'); return; }
  const id = 'sp-' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
  const entry = {
    id, title: p.title, total: p.total, count: p.count, mode: p.mode, createdAt: Date.now(),
    config: currentGenConfig(), paper: clone(p)
  };
  entry.paper.savedId = id;
  p.savedId = id;
  store.savedPapers = [entry, ...(store.savedPapers || [])].slice(0, 30);
  saveGen();
  render(); toast('已保存试卷（共 ' + store.savedPapers.length + ' 套）');
}
function genOpenSaved(id) {
  const e = (store.savedPapers || []).find(s => s.id === id); if (!e) return;
  const base = defaultGenConfig(e.config.presetId && PRESETS.some(p => p.id === e.config.presetId) ? e.config.presetId : 'final100');
  GEN = Object.assign(base, clone(e.config));
  GEN.paper = clone(e.paper);
  GEN.paper.includeAnswers = true;
  GEN.presetId = e.config.presetId || 'custom';
  saveGen(); render(); window.scrollTo(0, 0);
  toast('已打开「' + e.title + '」');
}
function genDeleteSaved(id) {
  const e = (store.savedPapers || []).find(s => s.id === id); if (!e) return;
  confirmModal('删除保存的试卷？', `「${esc(e.title)}」删除后无法恢复。`, '删除', 'gen-del-saved-ok', { id }, true);
}
function genPrint() {
  const p = GEN.paper; if (!p) return;
  const pv = $('#print-view');
  pv.innerHTML = `<div class="paper">${paperHtml(p, { withAnswers: p.includeAnswers })}</div>`;
  setTimeout(() => { window.print(); }, 80);
}
function genExportMD() {
  const p = GEN.paper; if (!p) return;
  const name = (p.title || '线性代数模拟卷').replace(/[\\/:*?"<>|]/g, '_');
  download(name + '_' + p.seed + '.md', paperToMarkdown(p, p.includeAnswers), 'text/markdown;charset=utf-8');
  toast('已导出 Markdown');
}
function genExportJSON() {
  const p = GEN.paper; if (!p) return;
  const data = {
    app: 'linalg-sprint', version: 1, exportedAt: new Date().toISOString(),
    config: currentGenConfig(), paper: p,
    questions: p.ids.map(id => QMAP.get(id)).filter(Boolean)
  };
  const name = (p.title || '线性代数模拟卷').replace(/[\\/:*?"<>|]/g, '_');
  download(name + '_' + p.seed + '.json', JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
  toast('已导出 JSON');
}
