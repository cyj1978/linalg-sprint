/* ============================================================
   02 · 外壳（顶栏 / 底部导航）+ 首页 + 题库
   ============================================================ */
const NAV_TABS = [
  { id: 'home', hash: '#/home', label: '首页', icon: 'home' },
  { id: 'library', hash: '#/library', label: '题库', icon: 'book' },
  { id: 'generator', hash: '#/generator', label: '组卷', icon: 'layers' },
  { id: 'wrong', hash: '#/wrong', label: '错题', icon: 'xcircle' },
  { id: 'more', hash: '#/more', label: '更多', icon: 'more' },
];
const PAGE_TITLE = {
  library: '题库', practice: '刷题', generator: '智能组卷', wrong: '错题本', more: '更多',
  formulas: '公式速查', research: '命题风向', original: '原卷原序', search: '搜索'
};
const TAB_ROUTES = ['home', 'library', 'generator', 'wrong', 'more'];

function renderTop() {
  const isRoot = TAB_ROUTES.includes(route.name);
  let left = '';
  if (route.name === 'home') {
    left = `<button class="brand" data-nav="#/home" aria-label="线代速刷首页">线代<span>速刷</span><small>期末版</small></button><div class="top-spacer"></div>`;
  } else if (isRoot) {
    left = `<div class="brand" style="font-size:1.06rem">线代<span>速刷</span></div><div class="top-spacer"></div>`;
  } else {
    left = `<button class="icon-btn plain" data-action="back" aria-label="返回">${icon('back')}</button><div class="top-title">${esc(PAGE_TITLE[route.name] || '线代速刷')}</div>`;
  }
  const right = `<button class="icon-btn" data-nav="#/search" aria-label="搜索">${icon('search')}</button>
    <button class="icon-btn" data-action="theme" aria-label="切换深浅色">${icon(isDarkNow() ? 'sun' : 'moon')}</button>`;
  const top = $('#topbar');
  top.innerHTML = `<div class="topbar-inner">${left}${right}</div>`;
  top.classList.toggle('scrolled', window.scrollY > 8);
}
function activeTab() {
  if (route.name === 'home') return 'home';
  if (['library', 'practice', 'search', 'original', 'kaoyan'].includes(route.name)) return 'library';
  if (['more', 'formulas', 'research'].includes(route.name)) return 'more';
  if (route.name === 'wrong') return 'wrong';
  if (route.name === 'generator') return 'generator';
  return '';
}
function renderNav() {
  const act = activeTab();
  const wrongN = Object.keys(store.wrong).length;
  $('#bottomnav').innerHTML = NAV_TABS.map(t => `
    <button class="bn-item ${act === t.id ? 'active' : ''}" data-nav="${t.hash}" aria-label="${t.label}">
      ${icon(t.icon)}<span>${t.label}</span>${t.id === 'wrong' && wrongN ? `<i class="dot">${wrongN > 99 ? '99+' : wrongN}</i>` : ''}
    </button>`).join('');
}

/* ---------------- 首页 ---------------- */
function homeHtml() {
  const st = getStats();
  const totalFinal = finalPool().length;
  const pct = Math.min(100, Math.round(st.done / totalFinal * 100));
  const streak = getStreak();
  const sess = store.session;
  const active = sess && sess.ids && sess.ids.length && !sess.finished && !sess.submitted;
  const chapters = CHAPTERS.filter(c => c.no <= 4).map(c => {
    const pool = chapterPool(c.no);
    const done = pool.filter(q => store.answers[q.id]).length;
    const p = pool.length ? Math.round(done / pool.length * 100) : 0;
    return `<div class="chapter-card" role="button" tabindex="0" data-action="start-chapter" data-ch="${c.no}">
      <div class="ch-no">${['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][c.no - 1]}</div>
      <div class="ch-info"><b>第 ${c.no} 章 · ${esc(c.title.split('、')[0].replace('向量组', '向量组'))}</b><span>${pool.length} 题 · ${KP.filter(k => k.ch === c.no).map(k => k.short).slice(0, 3).join(' / ')}…</span></div>
      <div class="ch-prog"><b>${done}/${pool.length}</b><div class="bar"><i style="width:${p}%"></i></div></div>
    </div>`;
  }).join('');
  const classicN = QS.filter(q => q.source === 'classic').length;
  const kyN = QS.filter(q => q.origin === 'kaoyan').length;
  return `
  <div class="hero">
    <div class="hero-main">
      <div>
        <div class="eyebrow">线性代数 · 期末冲刺</div>
        <h1>把会做的题，<br><em>一分不丢。</em></h1>
        <p>原卷原序 · 同考点变式 · 名校教辅 · 智能组卷，手机直接刷。</p>
      </div>
      <div class="ring" style="--p:${pct}%"><div><b>${pct}%</b><span>期末进度</span></div></div>
    </div>
    <div class="hero-stats">
      <div><b>${st.done}</b><span>已刷</span></div>
      <div><b>${st.acc}%</b><span>正确率</span></div>
      <div><b>${st.wrong}</b><span>错题</span></div>
      <div><b>${streak}</b><span>连续天数</span></div>
    </div>
  </div>

  <div class="quick-grid">
    <button class="quick-card" data-action="home-continue">
      <i class="quick-ic orange">${icon(active ? 'play' : 'pen')}</i>
      <div><b>${active ? '继续刷题' : '开始刷题'}</b><span>${active ? esc(sess.title || '上次进度') + ' · ' + (sess.idx + 1) + '/' + sess.ids.length : '随机 10 题热身'}</span></div>
    </button>
    <button class="quick-card" data-action="home-exam">
      <i class="quick-ic navy">${icon('clock')}</i>
      <div><b>模拟考试</b><span>期末标准 100 分</span></div>
    </button>
    <button class="quick-card" data-action="home-variant">
      <i class="quick-ic green">${icon('shuffle')}</i>
      <div><b>同考点变式</b><span>换一种考法</span></div>
    </button>
    <button class="quick-card" data-nav="#/generator">
      <i class="quick-ic gold">${icon('sliders')}</i>
      <div><b>智能组卷</b><span>配比 · 权重 · 种子</span></div>
    </button>
  </div>

  <div class="sec-head"><h2>章节刷题</h2><button class="more" data-nav="#/library">全部题库 ${icon('arrow')}</button></div>
  ${chapters}

  <div class="quick-grid" style="grid-template-columns:1fr">
    <button class="teaser" data-action="start-src" data-src="original" style="width:100%;text-align:left">
      <i class="t-ic">${icon('book')}</i>
      <div class="grow"><b>原卷 140 题 · 原序纠错版</b><p>保持四模块原顺序与原题号，仅标 7 处修正；可作为考前一刷。</p></div>
      ${icon('arrow')}
    </button>
  </div>

  <div class="sec-head"><h2>名校与考研</h2><button class="more" data-nav="#/research">命题风向</button></div>
  <div class="quick-grid">
    <button class="quick-card" data-action="start-src" data-src="classic">
      <i class="quick-ic gold">${icon('spark')}</i>
      <div><b>名校·教辅 ${classicN} 题</b><span>概念辨析 + 抽象证明</span></div>
    </button>
    <button class="quick-card" data-nav="#/research">
      <i class="quick-ic navy">${icon('flag')}</i>
      <div><b>985 命题风向</b><span>考法拆解与研究结论</span></div>
    </button>
  </div>
  <div class="lock-card">
    <div class="row"><b>${icon('layers')} 考研拓展 · 独立模块</b></div>
    <p>特征值、相似对角化、二次型不在本课程期末范围（黑板范围未覆盖）。想顺带准备考研，可单独进入考研模式，共 ${kyN} 题。</p>
    <div class="btn-row">
      <button class="btn btn-soft btn-sm" data-action="start-src" data-src="kaoyan">刷考研拓展 ${kyN} 题</button>
      <button class="btn btn-ghost btn-sm" style="color:#fff;border-color:rgba(255,255,255,.25)" data-action="gen-preset-go" data-id="kaoyan34">组一套考研 34 分卷</button>
    </div>
  </div>

  <div class="footnote">线代速刷 · 期末版　|　期末范围：行列式、矩阵、向量组、线性方程组　|　所有数值题经 sympy 复核<br>进度保存在本机浏览器；用 Node 服务部署后可开启跨设备云同步。</div>`;
}

/* ---------------- 题库 ---------------- */
function libraryHtml() {
  const finalQs = finalPool();
  const nVariant = QS.filter(q => q.source === 'variant').length;
  const nClassic = QS.filter(q => q.source === 'classic').length;
  const nKy = QS.filter(q => q.origin === 'kaoyan').length;
  const chapters = CHAPTERS.filter(c => c.no <= 4).map(c => {
    const pool = chapterPool(c.no);
    const done = pool.filter(q => store.answers[q.id]).length;
    const p = pool.length ? Math.round(done / pool.length * 100) : 0;
    const kps = KP.filter(k => k.ch === c.no).map(k => {
      const n = pool.filter(q => q.kp === k.id).length;
      const dn = pool.filter(q => q.kp === k.id && store.answers[q.id]).length;
      return `<button class="kp-chip" data-action="start-kp" data-kp="${k.id}">${esc(k.id)} ${esc(k.short)} <em>${dn}/${n}</em></button>`;
    }).join('');
    return `<div class="card" style="margin-bottom:11px">
      <div class="chapter-card" role="button" tabindex="0" data-action="start-chapter" data-ch="${c.no}" style="border:0;box-shadow:none;padding:0;margin:0;background:transparent">
        <div class="ch-no">${['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][c.no - 1]}</div>
        <div class="ch-info"><b>第 ${c.no} 章 · ${esc(c.title)}</b><span>${pool.length} 题 · 已刷 ${done} 题 · 正确率 ${done ? Math.round(pool.filter(q => store.answers[q.id]?.lastCorrect).length / done * 100) : 0}%</span></div>
        <div class="ch-prog"><b>${p}%</b><div class="bar"><i style="width:${p}%"></i></div></div>
      </div>
      <div class="kp-block">${kps}</div>
    </div>`;
  }).join('');
  return `
  <div class="page-head">
    <div class="kicker">QUESTION BANK</div>
    <h1>题库 · 按章节刷</h1>
    <p>共 ${QS.length} 题：原卷 ${finalQs.length - nVariant - nClassic} + 同考点变式 ${nVariant} + 名校·教辅 ${nClassic}，另有考研拓展 ${nKy} 题独立存放。</p>
  </div>
  <button class="search-hero row" data-nav="#/search" style="width:100%;text-align:left">
    <span class="quick-ic orange" style="width:34px;height:34px;border-radius:11px">${icon('search')}</span>
    <span class="grow muted small">搜索题目、知识点、公式，如“伴随”“通解”…</span>
  </button>

  <div class="sec-head" style="margin-top:16px"><h2>快速模式</h2></div>
  <div class="mode-grid">
    <button class="mode-card" data-action="start-src" data-src="random10"><i class="quick-ic orange">${icon('dice')}</i><div><b>随机 10 题</b><span>期末池热身</span></div></button>
    <button class="mode-card" data-action="start-src" data-src="variant"><i class="quick-ic green">${icon('shuffle')}</i><div><b>同考点变式 ${nVariant}</b><span>更优考法</span></div></button>
    <button class="mode-card" data-action="start-src" data-src="classic"><i class="quick-ic gold">${icon('spark')}</i><div><b>名校·教辅 ${nClassic}</b><span>证明 + 辨析</span></div></button>
    <button class="mode-card" data-action="start-src" data-src="all"><i class="quick-ic navy">${icon('layers')}</i><div><b>全部期末 ${finalQs.length}</b><span>打乱顺序</span></div></button>
    <button class="mode-card" data-action="start-src" data-src="bookmarks"><i class="quick-ic gold">${icon('bookmark')}</i><div><b>我的收藏</b><span>${store.bookmarks.length} 题</span></div></button>
    <button class="mode-card" data-nav="#/original"><i class="quick-ic navy">${icon('book')}</i><div><b>原序卷 140</b><span>按原卷顺序</span></div></button>
  </div>

  <div class="sec-head"><h2>四章知识点</h2><span class="muted small">点章节刷整章 · 点知识点刷专项</span></div>
  ${chapters}

  <div class="lock-card">
    <div class="row"><b>${icon('flag')} 考研拓展 · 独立模式</b><span class="badge red" style="margin-left:auto">非期末范围</span></div>
    <p>特征值与相似对角化、二次型与正定，共 ${nKy} 题，单独成池；期末标准卷不会抽到。</p>
    <div class="btn-row">
      <button class="btn btn-soft btn-sm" data-action="start-src" data-src="kaoyan">刷考研拓展</button>
      <button class="btn btn-ghost btn-sm" style="color:#fff;border-color:rgba(255,255,255,.25)" data-action="gen-preset-go" data-id="kaoyan34">考研 34 分卷</button>
      <button class="btn btn-ghost btn-sm" style="color:#fff;border-color:rgba(255,255,255,.25)" data-nav="#/research">看命题风向</button>
    </div>
  </div>`;
}
