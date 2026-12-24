/* ============================================================
   04 · 错题本 / 更多 / 原序卷 / 搜索
   ============================================================ */
let WRONG_FILTER = 'all';
function wrongItems() {
  return Object.keys(store.wrong).map(id => QMAP.get(id)).filter(Boolean)
    .sort((a, b) => (store.wrong[b.id]?.last || 0) - (store.wrong[a.id]?.last || 0));
}
function wrongAnswerHtml(q) {
  return `<div class="ana-text"><p><b style="color:var(--primary)">答案：</b>${q.kind === 'proof' ? '证明见解析' : rich(q.answer)}</p>
    ${q.analysis ? `<p><b style="color:var(--primary)">解析：</b>${rich(q.analysis)}</p>` : ''}
    ${q.why ? `<div class="why-box"><b>为什么这样考：</b>${rich(q.why)}</div>` : ''}
    ${q.note ? `<div class="note-box ${q.corr ? 'corr' : ''}"><b>${q.corr ? '【修正】' : '【说明】'}</b>${rich(q.note)}</div>` : ''}</div>`;
}
function wrongHtml() {
  const all = wrongItems();
  const chaptersIn = unique(all.map(q => q.chapter)).sort();
  const list = WRONG_FILTER === 'all' ? all : all.filter(q => q.chapter === +WRONG_FILTER);
  const tabs = `<button class="chip ${WRONG_FILTER === 'all' ? 'active' : ''}" data-action="wrong-filter" data-ch="all">全部 ${all.length}</button>` +
    chaptersIn.map(ch => `<button class="chip ${WRONG_FILTER === String(ch) ? 'active' : ''}" data-action="wrong-filter" data-ch="${ch}">${ch === 5 ? '考研' : '第' + ch + '章'} ${all.filter(q => q.chapter === ch).length}</button>`).join('');
  const cards = list.map(q => {
    const w = store.wrong[q.id] || {};
    return `<div class="wrong-card">
      <div class="wc-head">${sourceBadge(q)}${kindChip(q)}${kpChip(q)}<span class="spacer"></span><span class="muted tiny">错 ${w.count || 1} 次 · ${w.last ? fmtDate(w.last) : ''}</span></div>
      <div class="wc-stem">${rich(q.stem)}</div>
      <div class="btn-row" style="margin-top:9px">
        <button class="btn btn-primary btn-sm" data-action="practice-one" data-id="${q.id}">${icon('refresh')} 重做</button>
        <button class="btn btn-sm" data-action="toggle-wrong-detail" data-id="${q.id}">看解析</button>
        <button class="btn btn-sm btn-ghost btn-danger" data-action="remove-wrong" data-id="${q.id}">移出</button>
      </div>
      <div class="wc-detail hidden" id="wd-${q.id}">${wrongAnswerHtml(q)}</div>
    </div>`;
  }).join('');
  if (!all.length) {
    return `<div class="page-head"><div class="kicker">MISTAKE BOOK</div><h1>错题本</h1><p>做错的题自动进来；在刷题中答对，或手动移出，就会离开。</p></div>
      <div class="empty"><div class="big">✓</div><h3>错题本是空的</h3><p>去刷一组题吧，答错的题会自动收进来。</p><button class="btn btn-primary mt12" data-nav="#/library">去题库刷题</button></div>`;
  }
  const ids = list.map(q => q.id);
  return `<div class="page-head"><div class="kicker">MISTAKE BOOK</div><h1>错题本 <span class="badge red" style="vertical-align:middle">${all.length}</span></h1><p>答对一次自动移出；点“看解析”展开答案与“为什么这样考”。</p></div>
  <div class="btn-row" style="margin-bottom:10px">
    <button class="btn btn-primary" data-action="retry-ids" data-ids="${esc(ids.join(','))}">${icon('refresh')} 重练当前 ${list.length} 题</button>
    <button class="btn" data-action="clear-wrong">清空错题本</button>
  </div>
  <div class="chip-row" style="margin-bottom:12px">${tabs}</div>
  ${cards}`;
}

/* ---------------- 更多 ---------------- */
function moreHtml() {
  const st = getStats();
  const theme = store.settings.theme, font = store.settings.font;
  const code = store.syncCode;
  const syncBox = API_OK ? `
      <p class="muted small" style="margin:0 0 6px">云同步已连接。第一台设备生成同步码并“上传”；另一台设备输入同一同步码后“下载云端进度”。不注册、不收集账号。</p>
      <div class="sync-code">
        <input id="sync-code-input" type="text" value="${esc(code)}" placeholder="输入或生成同步码，如 ABCD-2345" maxlength="24" autocomplete="off" spellcheck="false" aria-label="同步码" style="font-family:ui-monospace,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;font-weight:700">
        <button class="btn btn-sm" data-action="sync-gen">${code ? '随机生成' : '生成'}</button>
        ${code ? `<button class="btn btn-sm" data-action="sync-copy">复制</button>` : ''}
      </div>
      <div class="btn-row" style="margin-top:9px">
        <button class="btn btn-primary btn-sm" data-action="sync-push" ${code ? '' : 'disabled'}>${icon('cloud')} 上传本机进度</button>
        <button class="btn btn-sm" data-action="sync-pull" ${code ? '' : 'disabled'}>下载云端进度</button>
      </div>
      <div class="muted tiny" id="sync-status" style="margin-top:7px">同步码至少 4 位（字母/数字/连字符）；输入后按回车或点空白处生效。只同步进度、错题、收藏与设置。</div>`
    : `<p class="muted small" style="margin:0 0 8px">当前是静态部署，没有检测到同步接口：进度只保存在本机浏览器。可导出 JSON 迁移；用 Node 服务或 Docker 部署（见 README）会自动开启跨设备云同步。</p>
      <div class="btn-row"><button class="btn btn-sm" data-action="api-recheck">${icon('refresh')} 重新检测同步服务</button><button class="btn btn-sm" data-action="export-data">导出学习数据 JSON</button></div>`;
  return `<div class="page-head"><div class="kicker">MORE</div><h1>更多 · 设置</h1><p>数据都在你自己的浏览器里；可迁移、可回退。</p></div>
  <div class="card" style="margin-bottom:12px">
    <div class="row between"><b>${icon('target')} 学习数据</b><span class="badge orange">已刷 ${st.done} 题</span></div>
    <div class="score-grid" style="margin-bottom:0">
      <div><b>${st.acc}%</b><span>正确率</span></div>
      <div><b>${st.wrong}</b><span>错题待清</span></div>
      <div><b>${st.bookmarks}</b><span>收藏</span></div>
    </div>
  </div>
  <div class="menu-list" style="margin-bottom:12px">
    <button class="menu-item" data-nav="#/formulas"><span class="mi quick-ic orange">${icon('table')}</span><span class="mc"><b>公式速查 · 易错点</b><span>四章公式 + 考研结论 + 8 条考场检查</span></span>${icon('arrow', 'arr')}</button>
    <button class="menu-item" data-nav="#/research"><span class="mi quick-ic gold">${icon('flag')}</span><span class="mc"><b>985 命题风向</b><span>名校公开卷观察 + 教辅/考研好题模型</span></span>${icon('arrow', 'arr')}</button>
    <button class="menu-item" data-nav="#/original"><span class="mi quick-ic navy">${icon('book')}</span><span class="mc"><b>原卷原序 · 140 题</b><span>保持原题序，【修正】【说明】逐题标注</span></span>${icon('arrow', 'arr')}</button>
    <button class="menu-item" data-nav="#/search"><span class="mi quick-ic green">${icon('search')}</span><span class="mc"><b>搜索题目与公式</b><span>支持题干、知识点、答案、解析</span></span>${icon('arrow', 'arr')}</button>
  </div>

  <div class="card" style="margin-bottom:12px">
    <b style="display:block;margin-bottom:6px">${icon('sun')} 外观与字号</b>
    <div class="setting-row"><div class="sl">主题<small>跟随系统、浅色、深色</small></div>
      <div class="seg" style="flex:none">${[['auto', '自动'], ['light', '浅色'], ['dark', '深色']].map(([v, l]) => `<button class="${theme === v ? 'active' : ''}" data-action="theme-set" data-value="${v}">${l}</button>`).join('')}</div></div>
    <div class="setting-row"><div class="sl">字号<small>适合手机长时间刷题</small></div>
      <div class="seg" style="flex:none">${[['s', '小'], ['m', '标准'], ['l', '大']].map(([v, l]) => `<button class="${font === v ? 'active' : ''}" data-action="font-set" data-value="${v}">${l}</button>`).join('')}</div></div>
  </div>

  <div class="card" style="margin-bottom:12px">
    <b style="display:block;margin-bottom:6px">${icon('cloud')} 跨设备云同步 <span class="badge ${API_OK ? 'green' : 'gray'}" style="margin-left:4px">${API_OK ? '可用' : '仅本机'}</span></b>
    ${syncBox}
  </div>

  <div class="card" style="margin-bottom:12px">
    <b style="display:block;margin-bottom:6px">${icon('download')} 数据备份</b>
    <p class="muted small" style="margin:0 0 9px">换浏览器、换设备时，用 JSON 导出/导入；导入会覆盖本机进度。</p>
    <div class="btn-row">
      <button class="btn btn-sm" data-action="export-data">导出学习数据 JSON</button>
      <label class="btn btn-sm" style="margin:0">导入 JSON<input type="file" id="import-file" accept="application/json,.json" class="hidden"></label>
      <button class="btn btn-sm btn-ghost btn-danger" data-action="reset-data">重置全部进度</button>
    </div>
  </div>
  ${(!window.__OFFLINE_SINGLE__ && /^https?:$/.test(location.protocol)) ? `
  <div class="card" style="margin-bottom:12px">
    <b style="display:block;margin-bottom:6px">${icon('download')} 离线单文件 · 没网也能用</b>
    <p class="muted small" style="margin:0 0 9px">把整个站点打包成 <b>一个 HTML 文件</b>（约 400 KB）：保存到手机或电脑后，不联网、不开服务、不用登录也能刷题、组卷、看解析；进度保存在本机浏览器。</p>
    <div class="btn-row">
      <a class="btn btn-primary btn-sm" href="offline.html" download="线性代数刷题_离线版.html" style="text-decoration:none">${icon('download')} 下载离线单文件 HTML</a>
    </div>
    <details style="margin-top:8px"><summary class="small" style="cursor:pointer;color:var(--primary);font-weight:700">手机上怎么打开？</summary>
      <div class="muted small" style="margin-top:6px;line-height:1.7">
        <b>Android：</b>下载后从通知栏或“文件管理 → Download”点开，选 Chrome / Edge / 系统浏览器即可；可再“添加到主屏幕”。<br>
        <b>iPhone：</b>用 Safari 下载后，在“文件 → 下载”里点文件（若只显示预览，点分享 → 用其他 App 打开 → 选 Chrome 或“Documents”之类支持本地网页的 App）；也可以在电脑上把这个 HTML 发到手机微信/QQ，用“其他应用打开”。<br>
        <b>电脑：</b>双击即用，页面进度与在线版相互独立（可在“数据备份”用 JSON 互导）。
      </div>
    </details>
  </div>` : ''}
  <div class="footnote">线代速刷 · 期末版 v1.0　|　题库 183 题 + 原序卷 140 题<br>题目与解析基于用户提供的复习资料整理；数值题经 sympy 复核。</div>`;
}

/* ---------------- 原序卷 ---------------- */
let ORIG_FILTER = 'all';
let ORIG_OPEN = { 1: true };
function origBadge(q) {
  if (q.corr) return '<span class="badge orange">修正</span>';
  if (q.duplicateOf && (q.note || '').includes('重复')) return '<span class="badge gray">原卷重复</span>';
  if (q.note) return '<span class="badge navy">说明</span>';
  return '';
}
function originalHtml() {
  const mods = PAPER.modules.filter(m => ORIG_FILTER === 'all' || m.no === +ORIG_FILTER);
  const tabs = `<button class="chip ${ORIG_FILTER === 'all' ? 'active' : ''}" data-action="orig-filter" data-m="all">全部 140</button>` +
    PAPER.modules.map(m => `<button class="chip ${ORIG_FILTER === String(m.no) ? 'active' : ''}" data-action="orig-filter" data-m="${m.no}">${['一', '二', '三', '四'][m.no - 1]} · ${esc(m.title.split('　')[1]?.replace('复习题', '') || MODULE_TITLE[m.no])}</button>`).join('');
  const modHtml = mods.map(m => {
    const n = m.sections.reduce((s, sec) => s + sec.questions.length, 0);
    const secs = m.sections.map(sec => `<div class="orig-sec">${esc(sec.title)} <span class="muted tiny" style="font-weight:500">（${sec.questions.length} 题）</span></div>` +
      sec.questions.map(q => {
        const opts = q.options ? `<div class="oq-opts">${Object.entries(q.options).map(([k, v]) => `<div><b style="color:var(--ink-3);font-size:.78rem">${k}.</b> ${rich(v)}</div>`).join('')}</div>` : '';
        const body = q.kind === 'proof' ? `<div class="oq-ans"><b>证明</b>${rich(q.analysis)}</div>` : `<div class="oq-ans"><b>答案</b>${rich(q.answer)}${q.analysis ? `<br><b>解析</b>${rich(q.analysis)}` : ''}</div>`;
        return `<div class="orig-q">
          <div class="oq-head"><span class="oq-no">${q.origNo}.</span><span class="badge gray">${esc(q.displayTag)}</span>${origBadge(q)}</div>
          <div class="oq-stem">${rich(q.stem)}</div>${opts}
          <details><summary>答案与解析</summary>${body}${q.note ? `<div class="note-box ${q.corr ? 'corr' : ''}"><b>${q.corr ? '【修正】' : q.duplicateOf ? '【原卷重复】' : '【说明】'}</b>${rich(q.note)}</div>` : ''}</details>
        </div>`;
      }).join('')).join('');
    return `<div class="orig-module ${ORIG_OPEN[m.no] ? 'open' : ''}">
      <button class="orig-module-head" data-action="orig-toggle" data-m="${m.no}">
        <span class="om">${['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][m.no - 1]}</span>
        <span class="ot"><b>${esc(m.title)}</b><span>${m.sections.map(s => s.title + ' ' + s.questions.length).join(' · ')}</span></span>
        <span class="badge gray">${n} 题</span>${icon('chevron')}
      </button>
      <div class="orig-module-body">${secs}</div>
    </div>`;
  }).join('');
  return `<div class="page-head"><div class="kicker">ORIGINAL ORDER</div><h1>原卷原序 · 纠错版</h1><p>四个模块原顺序、原题号；只改确认错误并标【修正】，原卷重复题保留原位。</p></div>
  <div class="card" style="margin-bottom:12px;background:var(--card-2)">
    <div class="row wrap between"><div><b style="font-size:.9rem">140 题 = 原卷全部题目</b><div class="muted small">填空 33 · 选择 53 · 计算 40 · 证明 14；其中 7 处修正、3 处说明、1 处原卷重复。</div></div>
    <button class="btn btn-primary btn-sm" data-action="start-src" data-src="original">${icon('pen')} 按原序开始刷题</button></div>
  </div>
  <div class="chip-row" style="margin-bottom:10px">${tabs}</div>
  ${modHtml}
  <div class="footnote">原卷中“方·计 7”原为重复编号“第 6 题”，此处按原位置重编为 7 并标【修正】；“矩·证 6”与“矩·证 2”重复，保留并标注。</div>`;
}

/* ---------------- 搜索 ---------------- */
let SEARCH_Q = '';
function searchResultsHtml(q) {
  const query = q.trim().toLowerCase();
  if (!query) {
    const hot = ['伴随', '秩', '通解', '同解', '基础解系', '极大无关组', '线性相关', '特征值', '二次型', '正定', '三对角', '含参'];
    return `<div class="card"><b style="font-size:.9rem">热门搜索</b><div class="chip-row" style="margin-top:9px">${hot.map(h => `<button class="chip" data-action="search-hot" data-q="${h}">${h}</button>`).join('')}</div></div>
      <div class="empty"><div class="big">⌕</div><h3>搜题目、知识点、公式</h3><p>例如搜“伴随”会找到伴随矩阵相关的原卷题、变式题、名校题和考研题。</p></div>`;
  }
  const qs = QS.filter(x => [x.stem, x.kpName, x.kp, x.tag, x.style, x.answer, x.analysis, x.why].join(' ').toLowerCase().includes(query));
  const fs = [];
  FORMULAS.forEach(g => g.items.forEach(it => { if ((it.name + it.tag + it.body + it.note).toLowerCase().includes(query)) fs.push({ ...it, ch: g.ch }); }));
  let html = '';
  if (qs.length) {
    html += `<div class="result-group-title">题目 · ${qs.length} 道</div>` + qs.slice(0, 40).map(x => `<button class="search-item" data-action="practice-one" data-id="${x.id}">
      <div class="si-meta">${sourceBadge(x)}${kindChip(x)}${kpChip(x)}<span class="muted tiny" style="margin-left:auto">难度 ${stars(x.difficulty)}</span></div>
      <div class="si-stem">${rich(x.stem)}</div>
      <div class="si-ans">答案：${x.kind === 'proof' ? '证明见解析' : rich(x.answer)}</div></button>`).join('');
    if (qs.length > 40) html += `<div class="muted small center">只显示前 40 道，请加关键词缩小范围</div>`;
  }
  if (fs.length) {
    html += `<div class="result-group-title">公式与方法 · ${fs.length} 条</div>` + fs.map(it => formulaItemHtml(it)).join('');
  }
  if (!qs.length && !fs.length) html += `<div class="empty"><div class="big">∅</div><h3>没有找到“${esc(q)}”</h3><p>换个关键词试试，比如“伴随”“基础解系”“同解”。</p></div>`;
  return html;
}
function searchHtml() {
  if (route.query.q !== undefined) SEARCH_Q = route.query.q;
  return `<div class="page-head"><div class="kicker">SEARCH</div><h1>搜索</h1><p>题干、知识点、答案、解析、公式都可以搜。</p></div>
  <div class="search-hero"><div class="input-wrap">${icon('search')}<input id="search-input" type="search" placeholder="输入关键词，如：伴随、通解、同解、正定…" value="${esc(SEARCH_Q)}" autocomplete="off"></div></div>
  <div id="search-results">${searchResultsHtml(SEARCH_Q)}</div>`;
}
