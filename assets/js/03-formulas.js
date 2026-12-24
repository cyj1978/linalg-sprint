/* ============================================================
   03 · 公式速查 + 命题风向
   ============================================================ */
const FORMULAS = [
  { ch: 1, title: '第 1 章 · 行列式', items: [
    { name: '逆序数与项符号', tag: '定义', body: '`τ(j₁j₂…jₙ)` 为列标排列的逆序数；行标按自然顺序时，项 `a₁ⱼ₁a₂ⱼ₂…aₙⱼₙ` 的符号为 `(−1)^τ`。', note: '逆序数 = 每个数前面比它大的数的个数之和；只数“前大后小”。' },
    { name: '余子式与代数余子式', tag: '展开', body: '`Aᵢⱼ=(−1)^(i+j)Mᵢⱼ`；按行展开 `D=aᵢ₁Aᵢ₁+…+aᵢₙAᵢₙ`；异行组合 `aᵢ₁Aⱼ₁+…+aᵢₙAⱼₙ=0 (i≠j)`。', note: 'M 与 A 差一个符号；题干写“余子式”时不要再乘 (−1)^(i+j)。' },
    { name: '行列式性质', tag: '必背', body: '`det(kA)=kⁿdet(A)`；`det(AB)=det(A)det(B)`；`det(Aᵀ)=det(A)`；`det(A⁻¹)=1/det(A)`；`det(A*)=det(A)^(n−1)`。', note: '数乘矩阵是每一行都乘 k，所以提出 kⁿ，不是 k。' },
    { name: '行和相等 / 范德蒙德', tag: '计算', body: '行和均为 s：各列加到第 1 列提出 s；范德蒙德 `|1 1 … 1; a₁ a₂ … aₙ; …; a₁^(n−1) a₂^(n−1) … aₙ^(n−1)|=∏_{i<j}(aⱼ−aᵢ)`。', note: '范德蒙德按“列”定 aᵢ 的顺序，调换两列会变号。' },
    { name: '分块与递推', tag: '结构', body: '`|[[A,B],[O,C]]|=|A||C|`；三对角按第一行展开得 `Dₙ=pDₙ₋₁−qDₙ₋₂`。', note: '只有上/下三角分块可直接乘；其他分块不能写成行列式乘积。' },
  ]},
  { ch: 2, title: '第 2 章 · 矩阵', items: [
    { name: '转置与逆的穿脱律', tag: '运算', body: '`(AB)ᵀ=BᵀAᵀ`；`(AB)⁻¹=B⁻¹A⁻¹`；`(Aᵀ)⁻¹=(A⁻¹)ᵀ`；`(kA)⁻¹=(1/k)A⁻¹`。', note: '顺序要反过来；矩阵乘法一般没有交换律。' },
    { name: '伴随矩阵', tag: '高频', body: '`AA*=A*A=det(A)E`；`A⁻¹=A*/det(A)`；`det(A*)=det(A)^(n−1)`；`(A*)*=det(A)^(n−2)A`。', note: '可逆时 `A*=det(A)A⁻¹`；伴随的秩：`r(A)=n→n`，`n−1→1`，`≤n−2→0`。' },
    { name: '矩阵方程', tag: '计算', body: '`AX=B ⇒ X=A⁻¹B`；`XA=B ⇒ X=BA⁻¹`；`AX+B=X ⇒ (E−A)X=B`；`AXA=B ⇒ X=A⁻¹BA⁻¹`。', note: '用 `(A,E)→(E,A⁻¹)`、`(A,B)→(E,A⁻¹B)` 只做行变换；左乘右乘不要混。' },
    { name: '秩的不等式', tag: '证明', body: '`r(A+B)≤r(A)+r(B)`；`r(AB)≤min{r(A),r(B)}`；`AB=O ⇒ r(A)+r(B)≤n`；Sylvester：`r(A)+r(B)−n≤r(AB)`。', note: '`AB=O` 时把 B 的列看成 `Ax=0` 的解；Sylvester 中 n 是 A 的列数（B 的行数）。' },
    { name: 'r(AᵀA)=r(A)', tag: '考研', body: '实矩阵满足 `r(AᵀA)=r(A)`；`AᵀA` 正定 ⇔ A 列满秩。', note: '证明：`Ax=0` 与 `AᵀAx=0` 同解（左乘 `xᵀ` 得 `‖Ax‖²=0`）。' },
    { name: '幂等 / 幂零凑逆', tag: '技巧', body: '`A²=O ⇒ (E−A)⁻¹=E+A`；`A²=A ⇒ (E+A)⁻¹=E−A/2`；`A²+2A−3E=O ⇒ (A+2E)⁻¹=A/3`。', note: '把条件整理成 `(A+kE)·B=E`，再按逆矩阵定义下结论。' },
  ]},
  { ch: 3, title: '第 3 章 · 向量组', items: [
    { name: '线性相关性的判定', tag: '核心', body: '`α₁,…,αₛ` 线性相关 ⇔ `r(α₁,…,αₛ)<s`；线性无关 ⇔ `r=s`；`m>n` 个 n 维向量必线性相关。', note: '部分相关 ⇒ 整体相关；整体无关 ⇒ 部分无关。' },
    { name: '极大无关组与秩', tag: '计算', body: '把向量按列排成矩阵 A，只做初等行变换化行最简形：主元列数 = 秩；主元列对应的**原向量**构成极大无关组。', note: '非主元列读出的系数用来写线性表示；不要把行最简形里的列直接当原向量。' },
    { name: '线性表示与等价', tag: '判定', body: '`β` 可由 A 组表示 ⇔ `r(A)=r(A,β)`；A、B 等价 ⇔ `r(A)=r(B)=r(A,B)`；A 可由 B 表示 ⇒ `r(A)≤r(B)`。', note: '唯一表示还需 `r(A)=向量个数`（列满秩）。' },
  ]},
  { ch: 4, title: '第 4 章 · 线性方程组', items: [
    { name: '解的判定', tag: '核心', body: '齐次 `Ax=0`：`r(A)=n` 只有零解，`r(A)<n` 有非零解。非齐次 `Ax=b`：`r(A)<r(A,b)` 无解；`r(A)=r(A,b)=n` 唯一解；`r(A)=r(A,b)<n` 无穷多解。', note: '含参方阵先算 `det(A)` 找临界值，再代回分别看两个秩。' },
    { name: '基础解系与通解', tag: '计算', body: '基础解系含 `n−r(A)` 个向量；非齐次通解 `x=η*+c₁ξ₁+…+cₛξₛ`（s=n−r(A)）。', note: '自由未知量依次取单位向量回代；非齐次通解不能漏掉特解 η*。' },
    { name: '解的结构', tag: '高频', body: '两解之差是齐次解；`k₁η₁+…+kₜηₜ`：`Σkᵢ=1` 是非齐次解，`Σkᵢ=0` 是齐次解；`AB=O ⇔ B` 的每一列都是 `Ax=0` 的解。', note: '同解：`Ax=0` 与 `Bx=0` 同解 ⇔ `r(A)=r(B)=r([[A],[B]])`。' },
  ]},
  { ch: 5, title: '第 5 章 · 考研拓展（非期末范围）', items: [
    { name: '特征值与特征向量', tag: '考研', body: '`Aα=λα (α≠0)`；`Σλᵢ=tr(A)`，`∏λᵢ=det(A)`；`f(λ)` 是 `f(A)` 的特征值；可逆时 `A⁻¹` 的特征值为 `1/λ`，`A*` 的特征值为 `det(A)/λ`。', note: '`A²=A` 的特征值只能是 0、1；`A²=E` 的特征值只能是 ±1。' },
    { name: '相似对角化', tag: '考研', body: '`P⁻¹AP=Λ`；A 可对角化 ⇔ 每个特征值的几何重数 = 代数重数；实对称矩阵必可正交对角化，不同特征值的特征向量正交。', note: '实对称矩阵的 k 重特征值必有 k 个线性无关的特征向量。' },
    { name: '二次型与正定', tag: '考研', body: '`f=xᵀAx`（A 为对称矩阵）；正定 ⇔ 各阶顺序主子式全 >0 ⇔ 特征值全 >0；正惯性指数 = 标准形中正平方项个数。', note: '正交变换法：`x=Qy`，标准形系数 = 特征值；配方法系数不唯一但惯性指数唯一。' },
  ]},
];

let FORMULA_Q = '';
function formulaItemHtml(it) {
  return `<div class="formula-card">
    <div class="fc-head"><b>${esc(it.name)}</b><span class="badge ${it.tag === '考研' ? 'red' : it.tag === '证明' || it.tag === '必背' ? 'gold' : 'orange'}">${esc(it.tag)}</span></div>
    <div class="fc-body">${rich(it.body)}</div>
    <div class="fc-note">${rich(it.note)}</div>
  </div>`;
}
function formulaGroupsHtml() {
  const q = FORMULA_Q.trim().toLowerCase();
  const groups = FORMULAS.map(g => {
    const items = q ? g.items.filter(it => (it.name + it.tag + it.body + it.note).toLowerCase().includes(q)) : g.items;
    if (!items.length) return '';
    return `<div class="formula-group" id="fch${g.ch}"><div class="sec-head"><h2>${esc(g.title)}</h2><span class="muted small">${items.length} 条</span></div>${items.map(formulaItemHtml).join('')}</div>`;
  }).join('');
  return groups || '<div class="empty"><div class="big">∅</div>没有匹配的公式</div>';
}
function refreshFormulaList() {
  const el = $('#formula-list'); if (el) el.innerHTML = formulaGroupsHtml();
}
function formulasHtml() {
  const groups = formulaGroupsHtml();
  const pitfalls = BANK.pitfalls.map((p, i) => `<div class="pitfall"><span class="pn">${i + 1}</span><div><b>${rich(p[1])}</b><span>自查：${rich(p[2])}</span></div></div>`).join('');
  const ky = BANK.kyMust.map(s => `<li style="margin-bottom:6px">${rich(s)}</li>`).join('');
  return `
  <div class="page-head"><div class="kicker">FORMULA SHEET</div><h1>公式速查 · 易错点</h1><p>考前 10 分钟扫一遍；所有公式都给出了适用条件。</p></div>
  <div class="input-wrap" style="margin-bottom:10px">${icon('search')}<input id="formula-search" type="search" placeholder="筛选公式，如：伴随、秩、通解、正定…" value="${esc(FORMULA_Q)}"></div>
  <div class="toc">${FORMULAS.map(g => `<a href="#/formulas" data-action="formula-jump" data-ch="${g.ch}">${esc(g.title.split(' · ')[1])}</a>`).join('')}<a href="#/formulas" data-action="formula-jump" data-ch="pit">易错点</a><a href="#/formulas" data-action="formula-jump" data-ch="ky">考研必补</a></div>
  <div id="formula-list">${groups || '<div class="empty"><div class="big">∅</div>没有匹配的公式</div>'}</div>
  <div class="formula-group" id="fchpit"><div class="sec-head"><h2>易错点与考场检查</h2></div><div class="card">${pitfalls}</div></div>
  <div class="formula-group" id="fchky"><div class="sec-head"><h2>考研必补结论</h2><span class="muted small">独立模块</span></div><div class="card"><ul style="margin:0;padding-left:18px">${ky}</ul></div></div>
  <div class="footnote">公式不用死背：先理解条件，再记“什么时候用”</div>`;
}

/* ---------------- 命题风向 ---------------- */
const RESEARCH = {
  xtuStats: [['秩', 29], ['线性无关', 26], ['证明', 22], ['线性相关', 18], ['伴随矩阵', 12], ['基础解系', 12], ['通解', 11], ['特征值', 30], ['二次型', 19]],
  models: [
    ['伴随三步转化', '`|A*|`、`det(kA*)`、`A*` 与 `A⁻¹` 混搭、给 `A*` 反求 `A`', '2.2', 'var-07 · var-08 · ky-21 · cls-01 · cls-14'],
    ['幂等 / 对合 / 幂零', '`A²=A` 求逆、秩等式、`(A+B)²=A+B` 的充要条件', '2.4 / 2.5', 'var-06 · var-11 · ky-02 · ky-03 · cls-04 · cls-08'],
    ['秩不等式', '`AB=O`、`AB=E`、Sylvester、`r(AᵀA)=r(A)`', '2.4', 'cls-05 · ky-03 · ky-11–17'],
    ['同解 / 公共解 / 解的结构', '两齐次组同解条件、特解的平均、基础解系判定', '4.2 / 4.3', 'cls-12 · cls-13 · ky-19 · ky-20 · var-19'],
    ['含参讨论', '先算 `det` 找临界值，再代回比 `r(A)`、`r(A,b)`', '4.1', '原卷 方·计5–7 · var-17 · ky-18'],
    ['结构行列式', '行和相等、三对角递推、爪形、分块', '1.3 / 1.4', 'var-03 · var-04 · cls-02 · cls-03'],
    ['相关性与维数', '组合向量组、`m>n` 必相关、β 替换 αₛ', '3.1', 'var-12 · var-13 · var-16 · cls-09 · cls-11'],
    ['线性表示与等价', '表示 ⇒ 秩 ≤、等价要两边互相表示', '3.3', 'var-15 · var-16'],
  ],
  sources: [
    ['西安交大线性代数期末试卷汇编（2005–2013）', 'https://xjtu-ai.github.io/static/course/algebra/problem/大一上期末线性代数试题.pdf', '观察 985 期末题型与高频考点'],
    ['中科大线性代数 A1 2023–2024 期末 B 卷', 'https://ustcmathexam.github.io/USTC/2024LAA1final.pdf', '研究型大学抽象证明风格参照'],
    ['2025 考研大纲解析：线性代数考试特点', 'http://sc.kaoyan365.cn/sckybk/sckysx/48334.html', '考研线代范围与选填/大题分布'],
    ['新东方在线：考研线代大题类型与高频考点', 'https://m.koolearn.com/kaoyan/20260707/1955986.html', '五类大题归纳（仅作线索）'],
    ['启航考研：矩阵秩、伴随矩阵高频考法', 'https://m-jixun.iqihang.com/info/sxzd/2026822430.html', '伴随秩、秩不等式、含参联动'],
    ['学信网：考研数学线性代数重点与典型题型', 'https://yz.chsi.com.cn/kyzx/math/201209/20120919/343840617.html', '相关性、表示、等价、秩证明'],
  ]
};
function researchHtml() {
  const max = Math.max(...RESEARCH.xtuStats.map(x => x[1]));
  return `
  <div class="page-head"><div class="kicker">EXAM INSIGHTS</div><h1>985 名校 · 教辅 · 考研命题风向</h1><p>只借“考法结构”，不搬原题；期末范围与考研拓展严格分开。</p></div>
  <div class="card" style="background:linear-gradient(135deg,var(--navy),var(--navy-2));color:#fff;border:0">
    <div class="badge gold" style="margin-bottom:8px">结论先行</div>
    <div style="font-family:var(--serif);font-size:1.12rem;line-height:1.65">基础题不考背诵，考“一步转化”；<br>大题稳定在含参方程组、相关性与秩、矩阵方程；<br>985 的区分度，在抽象证明。</div>
    <p style="margin:9px 0 0;font-size:.78rem;color:rgba(255,255,255,.7)">以下 14 道“名校·教辅”题均为原创改编，数值题已用 sympy 复核。</p>
  </div>

  <div class="sec-head"><h2>公开试卷观察</h2></div>
  <div class="card">
    <div class="row between" style="margin-bottom:8px"><b style="font-size:.9rem">西安交大线代期末（2005–2013，12 套）</b><span class="badge navy">关键词出现次数</span></div>
    <div class="table-scroll"><table class="data"><thead><tr><th>关键词</th><th>次数</th><th style="width:46%">相对热度</th></tr></thead><tbody>
    ${RESEARCH.xtuStats.map(([k, v]) => `<tr><td>${k}</td><td><b>${v}</b></td><td><div class="bar" style="margin:6px 0 0"><i style="width:${Math.round(v / max * 100)}%"></i></div></td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small" style="margin:9px 0 0">${rich('该卷同时考特征值、二次型（其大纲要求）；本课程黑板范围不含，所以只借结构、不混内容。它的经典考法：给 `A*` 和一行元素反求 `det(A)` 与 `A`；`A` 满秩时 `r(AB)=r(B)`；判断基础解系的组合是否仍为基础解系；含参无解求参数关系。')}</p>
  </div>
  <div class="card" style="margin-top:10px">
    <div class="row between" style="margin-bottom:6px"><b style="font-size:.9rem">中科大《线性代数 A1》2023–2024 B 卷</b><span class="badge red">研究型 / 数学类</span></div>
    <p class="muted small" style="margin:0">${rich('6 道大题全是抽象证明与结构：Smith 标准形、最小多项式与 Jordan 标准形、`A=PLU` 分解唯一性、奇异值不等式。可借鉴的只有“定义 → 结构 → 证明链条”的写法；内容远超本课程，不纳入题库。')}</p>
  </div>

  <div class="sec-head"><h2>教辅与考研的“好题模型”</h2></div>
  <div class="card" style="padding:8px 12px">
    <div class="table-scroll"><table class="data"><thead><tr><th>模型</th><th>典型问法</th><th>知识点</th><th>对应题</th></tr></thead><tbody>
    ${RESEARCH.models.map(m => `<tr><td style="white-space:nowrap"><b>${esc(m[0])}</b></td><td>${rich(m[1])}</td><td style="white-space:nowrap">${m[2]}</td><td class="muted">${esc(m[3])}</td></tr>`).join('')}
    </tbody></table></div>
  </div>
  <div class="card" style="margin-top:10px">
    <b style="font-size:.9rem">考研线代大数据</b>
    <p class="muted small" style="margin:5px 0 0">线代约占 30 分（随卷别略有差异）。近十几年大题高度集中在五类：含参方程组；矩阵方程 / 求逆；相关性与秩的证明；特征值与相似对角化；二次型标准化。前两类及第三类与本课程期末高度重合，后两类放在独立考研模式。</p>
  </div>

  <div class="sec-head"><h2>怎么练</h2></div>
  <div class="card" style="padding:8px 12px">
    <div class="table-scroll"><table class="data"><thead><tr><th>你的情况</th><th>推荐顺序</th><th>组卷预设</th></tr></thead><tbody>
    <tr><td>基础有漏洞</td><td>章节刷题 → 基础夯实卷 → 原序卷纠错</td><td>基础夯实 100</td></tr>
    <tr><td>目标期末 80+</td><td>原序卷 → 期末标准卷（限时）→ 错题重练</td><td>期末标准 100 / 50 分自测</td></tr>
    <tr><td>想冲 90+ / 985 拔高</td><td>变式 20 题 → 名校·教辅 14 题 → 名校拔高卷</td><td>名校拔高 100</td></tr>
    <tr><td>同时准备考研</td><td>期末四章打牢 → 考研拓展 22 题 → 考研模式</td><td>考研线代 34 分</td></tr>
    </tbody></table></div>
  </div>
  <div class="btn-row" style="margin-top:14px">
    <button class="btn btn-primary" data-action="start-src" data-src="classic">${icon('spark')} 刷名校·教辅 14 题</button>
    <button class="btn" data-action="gen-preset-go" data-id="elite100">组一套名校拔高卷</button>
  </div>

  <div class="sec-head"><h2>参考来源</h2><span class="muted small">2026-12 检索</span></div>
  <div class="menu-list">
    ${RESEARCH.sources.map(s => `<a class="menu-item" href="${s[1]}" target="_blank" rel="noopener noreferrer"><span class="mi quick-ic navy">${icon('arrow')}</span><span class="mc"><b>${esc(s[0])}</b><span>${esc(s[2])}</span></span></a>`).join('')}
  </div>
  <div class="footnote">资料只用于归纳命题规律；题面与数据均为原创或来自用户提供的原卷。<br>完整文字版见项目文件《985线性代数命题风向与教辅考法研究.md》。</div>`;
}
