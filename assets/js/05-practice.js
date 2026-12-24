/* ============================================================
   05 · 刷题引擎：章节 / 随机 / 变式 / 错题 / 模拟考试
   ============================================================ */
let PENDING_SCROLL = false;
let timerHandle = null;

function newSession(opts) {
  const ids = (opts.ids || []).filter(id => QMAP.has(id));
  if (!ids.length) { toast('没有可用的题目'); return false; }
  const sess = {
    ids, idx: 0, mode: opts.mode || 'practice', title: opts.title || '刷题',
    exam: !!opts.exam, scores: opts.scores ? Object.assign({}, opts.scores) : null,
    durationMin: opts.durationMin || null,
    endAt: opts.exam ? Date.now() + (opts.durationMin || 120) * 60000 : null,
    startedAt: Date.now(), state: {}, draft: {}, notes: {}, self: {},
    submitted: false, finished: false
  };
  store.session = sess; save(); go('#/practice');
  return true;
}
function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;
}
function startSrc(src) {
  if (src === 'random10') return newSession({ ids: shuffle(finalPool().map(q => q.id)).slice(0, 10), title: '随机 10 题', mode: 'random' });
  if (src === 'variant') return newSession({ ids: QS.filter(q => q.source === 'variant').map(q => q.id), title: '同考点变式 · 20 题', mode: 'variant' });
  if (src === 'classic') return newSession({ ids: QS.filter(q => q.source === 'classic').map(q => q.id), title: '名校·教辅 · 14 题', mode: 'classic' });
  if (src === 'kaoyan') return newSession({ ids: QS.filter(q => q.origin === 'kaoyan').map(q => q.id), title: '考研拓展 · 22 题', mode: 'kaoyan' });
  if (src === 'all') return newSession({ ids: shuffle(finalPool().map(q => q.id)), title: '全部期末题', mode: 'all' });
  if (src === 'original') return newSession({ ids: PAPER_QS.map(q => q.id), title: '原卷原序 · 140 题', mode: 'original' });
  if (src === 'bookmarks') {
    const ids = store.bookmarks.filter(id => QMAP.has(id));
    if (!ids.length) { toast('还没有收藏题目，刷题时点右上角书签'); return false; }
    return newSession({ ids, title: '我的收藏', mode: 'bookmarks' });
  }
  if (src === 'wrong') {
    const ids = Object.keys(store.wrong).filter(id => QMAP.has(id));
    if (!ids.length) { toast('错题本是空的'); return false; }
    return newSession({ ids, title: '错题重练', mode: 'wrong' });
  }
  return false;
}
function startChapter(ch, kp) {
  let pool = finalPool().filter(q => q.chapter === +ch);
  if (kp) pool = pool.filter(q => q.kp === kp);
  if (!pool.length) { toast('这个章节暂时没有题目'); return false; }
  const title = kp ? `${kp} · ${kpOf(pool[0]).short || kpOf(pool[0]).name}` : `第 ${ch} 章 · ${MODULE_TITLE[+ch]}`;
  return newSession({ ids: pool.map(q => q.id), title, mode: kp ? 'kp' : 'chapter' });
}
function variantsFor(kp, excludeId) {
  return QS.filter(q => q.kp === kp && q.id !== excludeId && ['variant', 'classic', 'kaoyan'].includes(q.source));
}
function startVariant(kp, excludeId) {
  let cands = variantsFor(kp, excludeId);
  if (!cands.length) { toast('这个考点暂时没有同类变式'); return false; }
  cands = shuffle(cands).slice(0, 3);
  return newSession({ ids: cands.map(q => q.id), title: '同考点变式 · ' + (KPMAP[kp]?.short || kp), mode: 'variant' });
}
function startExamPaper(paper) {
  if (!paper || !paper.ids || !paper.ids.length) { toast('试卷为空'); return false; }
  return newSession({ ids: paper.ids, exam: true, mode: 'exam', title: paper.title, scores: paper.scores, durationMin: paper.durationMin || 120 });
}
function retryWrongIds(ids) {
  if (!ids.length) { toast('没有错题'); return false; }
  return newSession({ ids, title: '错题重练', mode: 'wrong' });
}
function practiceOne(id) {
  const q = QMAP.get(id); if (!q) return;
  newSession({ ids: [id], title: '单题练习 · ' + (KPMAP[q.kp]?.short || q.kp), mode: 'single' });
}

/* ---------------- 答题动作 ---------------- */
function pickOption(id, k) {
  const s = store.session; if (!s || !s.ids.includes(id)) return;
  if (s.exam) {
    if (s.submitted) return;
    s.draft[id] = k; save(); render();
    return;
  }
  const st = s.state[id]; if (st && st.revealed) return;
  const q = QMAP.get(id); const correct = (k === q.answer);
  s.state[id] = { picked: k, revealed: true, correct };
  recordAnswer(id, correct, k); save(); PENDING_SCROLL = true; render();
}
function revealCurrent() {
  const s = store.session; if (!s || s.exam) return;
  const id = s.ids[s.idx]; const q = QMAP.get(id); if (!q || q.kind === 'choice') return;
  s.state[id] = Object.assign({}, s.state[id], { revealed: true });
  save(); PENDING_SCROLL = true; render();
}
function selfAssess(id, ok) {
  const s = store.session; if (!s) return;
  const st = s.state[id] || {}; if (st.correct !== undefined) return;
  s.state[id] = Object.assign({}, st, { revealed: true, picked: 'self', correct: !!ok });
  recordAnswer(id, !!ok, 'self'); save(); PENDING_SCROLL = true; render();
}
function nextQ() {
  const s = store.session; if (!s) return;
  if (s.idx < s.ids.length - 1) { s.idx++; save(); render(); window.scrollTo(0, 0); }
  else if (!s.exam) finishSession();
}
function prevQ() {
  const s = store.session; if (!s || s.idx <= 0) return;
  s.idx--; save(); render(); window.scrollTo(0, 0);
}
function jumpQ(i) {
  const s = store.session; if (!s) return;
  const n = Math.max(0, Math.min(s.ids.length - 1, i));
  s.idx = n; save(); render(); window.scrollTo(0, 0);
}
function finishSession() {
  const s = store.session; if (!s || s.exam) return;
  s.finished = true; save(); render(); window.scrollTo(0, 0);
}
function toggleBookmark(id) {
  const i = store.bookmarks.indexOf(id);
  if (i >= 0) store.bookmarks.splice(i, 1); else store.bookmarks.unshift(id);
  save(); toast(i >= 0 ? '已取消收藏' : '已收藏'); render();
}

/* ---------------- 提交与判分 ---------------- */
function submitExamAsk() {
  const s = store.session; if (!s || !s.exam || s.submitted) return;
  const un = s.ids.filter(id => {
    const q = QMAP.get(id); if (!q) return false;
    return q.kind === 'choice' ? !s.draft[id] : !(s.notes && s.notes[id]);
  }).length;
  confirmModal('确认交卷？', `还有 <b>${un}</b> 题未作答或未写草稿。交卷后选择题自动判分，填空/计算/综合/证明题对照答案自评。`, '确认交卷', 'confirm-submit');
}
function doSubmitExam(auto) {
  const s = store.session; if (!s || s.submitted) return;
  s.ids.forEach(id => {
    const q = QMAP.get(id); if (!q || q.kind !== 'choice') return;
    const picked = s.draft[id] || null;
    const correct = picked === q.answer;
    s.state[id] = { picked, revealed: true, correct };
    recordAnswer(id, correct, picked);
  });
  s.submitted = true; s.submittedAt = Date.now(); s.finished = false; s.autoSubmitted = !!auto;
  save(); closeModal();
  if (auto) toast('时间到，已自动交卷');
  render(); window.scrollTo(0, 0);
}
function examSelf(id, ok) {
  const s = store.session; if (!s || !s.submitted) return;
  if (s.self[id] !== undefined) return;
  const q = QMAP.get(id); if (!q || q.kind === 'choice') return;
  s.self[id] = !!ok;
  s.state[id] = Object.assign({}, s.state[id], { revealed: true, picked: 'self', correct: !!ok });
  recordAnswer(id, !!ok, 'self'); save(); render();
}

/* ---------------- 渲染：刷题 ---------------- */
function questionCardHtml(q, s) {
  const st = s.state[q.id];
  const isChoice = q.kind === 'choice';
  const revealed = !!(st && st.revealed);
  const picked = s.exam ? s.draft[q.id] : (st && st.picked);
  let html = `<div class="qmeta">${sourceBadge(q)}${kindChip(q)}${kpChip(q)}<span class="badge gray" title="难度">${stars(q.difficulty)}</span><span class="spacer"></span><span class="muted tiny">考频 ${'▮'.repeat(Math.min(5, q.freq || 3))}</span></div>`;
  html += `<div class="stem">${rich(q.stem)}</div>`;
  if (isChoice) {
    html += `<div class="opts">` + Object.entries(q.options).map(([k, v]) => {
      let cls = 'opt', mark = '';
      if (s.exam) { if (picked === k) cls += ' selected'; }
      else if (revealed) {
        if (k === q.answer) { cls += ' correct'; mark = '<span class="mark">正确答案</span>'; }
        if (picked === k && picked !== q.answer) { cls += ' wrong'; mark = '<span class="mark">你的选择</span>'; }
      }
      return `<button class="${cls}" data-action="pick-option" data-k="${k}" data-id="${q.id}" ${revealed && !s.exam ? 'disabled' : ''}>
        <span class="ol">${k}</span><span class="ot">${rich(v)}</span>${mark}</button>`;
    }).join('') + `</div>`;
  } else if (s.exam) {
    html += `<div class="textarea-label">草稿 / 思路（只保存在本机，不参与自动判分）</div><textarea id="exam-note" placeholder="写下关键步骤或答案要点，交卷后对照解析自评…">${esc((s.notes || {})[q.id] || '')}</textarea>`;
  } else if (!revealed) {
    html += `<button class="btn btn-primary btn-block mt16" data-action="reveal">${icon('pen')} 查看答案与解析</button>`;
  }
  if (!s.exam && revealed) {
    html += answerPanelHtml(q, s, st);
  }
  return html;
}
function answerPanelHtml(q, s, st) {
  const isChoice = q.kind === 'choice';
  const verdict = st && st.correct === true ? '<span class="verdict ok">✓ 答对了</span>' : st && st.correct === false ? '<span class="verdict no">✗ 答错了</span>' : '';
  const alt = variantsFor(q.kp, q.id);
  const selfRow = (!isChoice && st && st.correct === undefined) ? `<div class="self-row"><span class="hint">对照答案自评（用于错题本与进度统计）：</span>
      <button class="btn btn-sm" data-action="self" data-id="${q.id}" data-ok="1">${icon('check')} 我答对了</button>
      <button class="btn btn-sm btn-danger" data-action="self" data-id="${q.id}" data-ok="0">没答对</button></div>` : '';
  return `<div class="answer-panel" id="answer-panel">
    <div class="a-head"><b>${isChoice ? '答案与解析' : (q.kind === 'proof' ? '证明解析' : '参考答案与解析')}</b>${verdict}</div>
    ${q.kind === 'proof' ? `<div class="ana-text">${rich(q.analysis)}</div>` : `<div class="a-line"><span class="lab">答案</span>${rich(q.answer)}</div>${q.analysis ? `<div class="ana-text">${rich(q.analysis)}</div>` : ''}`}
    ${q.note ? `<div class="note-box ${q.corr ? 'corr' : ''}"><b>${q.corr ? '【修正】' : '【说明】'}</b>${rich(q.note)}</div>` : ''}
    ${q.why ? `<div class="why-box"><b>为什么这样考 / 更优考法：</b>${rich(q.why)}</div>` : ''}
    ${selfRow}
    ${alt.length ? `<div class="btn-row" style="margin-top:11px"><button class="btn btn-soft btn-sm" data-action="start-variant" data-kp="${q.kp}" data-exclude="${q.id}">${icon('shuffle')} 练同考点变式（${alt.length} 道）</button></div>` : ''}
  </div>`;
}
function practiceSummaryHtml(s) {
  const answered = s.ids.filter(id => { const q = QMAP.get(id), st = s.state[id]; return st && st.revealed && (q.kind === 'choice' || st.correct !== undefined); });
  const correct = answered.filter(id => s.state[id].correct === true).length;
  const wrong = answered.filter(id => s.state[id].correct === false).length;
  const wrongIds = answered.filter(id => s.state[id].correct === false);
  const mins = Math.max(1, Math.round((Date.now() - s.startedAt) / 60000));
  return `<div class="session-result">
    <div class="big-emoji">${wrong === 0 && answered.length ? '🎉' : '📘'}</div>
    <h2>${wrong === 0 && answered.length ? '这一轮全对！' : '本轮完成'}</h2>
    <p>${esc(s.title)} · 用时约 ${mins} 分钟</p>
    <div class="score-grid">
      <div><b>${answered.length}</b><span>已作答</span></div>
      <div><b style="color:var(--green)">${correct}</b><span>答对</span></div>
      <div><b style="color:var(--red)">${wrong}</b><span>答错</span></div>
    </div>
    <div class="btn-row" style="justify-content:center">
      ${wrongIds.length ? `<button class="btn btn-primary" data-action="retry-ids" data-ids="${esc(wrongIds.join(','))}">${icon('refresh')} 重练本轮错题 ${wrongIds.length} 道</button>` : ''}
      <button class="btn" data-nav="#/home">回首页</button>
      <button class="btn" data-nav="#/library">继续选题</button>
    </div>
    ${answered.length < s.ids.length ? `<p class="muted small" style="margin:12px 0 0">还有 ${s.ids.length - answered.length} 题未作答，已保留在本轮记录里。</p>` : ''}
  </div>`;
}
function examResultHtml(s) {
  const total = sum(s.ids.map(id => s.scores?.[QMAP.get(id)?.kind] || 0));
  let score = 0;
  s.ids.forEach(id => {
    const q = QMAP.get(id); if (!q) return;
    const sc = s.scores?.[q.kind] || 0;
    if (q.kind === 'choice') { if (s.state[id]?.correct) score += sc; }
    else if (s.self?.[id]) score += sc;
  });
  const pct = total ? Math.round(score / total * 100) : 0;
  const used = Math.max(1, Math.round(((s.submittedAt || Date.now()) - s.startedAt) / 60000));
  const cards = s.ids.map((id, i) => {
    const q = QMAP.get(id); if (!q) return '';
    const sc = s.scores?.[q.kind] || 0;
    const st = s.state[id] || {};
    let cls = 'skip', badge = '<span class="badge gray">未作答</span>';
    if (q.kind === 'choice') {
      if (st.correct) { cls = 'ok'; badge = `<span class="badge green">✓ +${sc} 分</span>`; }
      else if (st.picked) { cls = 'no'; badge = `<span class="badge red">✗ 0 分</span>`; }
      else { cls = 'skip'; badge = '<span class="badge gray">未作答 · 0 分</span>'; }
    } else {
      if (s.self?.[id] === true) { cls = 'ok'; badge = `<span class="badge green">自评答对 +${sc} 分</span>`; }
      else if (s.self?.[id] === false) { cls = 'no'; badge = `<span class="badge red">自评答错 0 分</span>`; }
      else { cls = 'skip'; badge = `<span class="badge gold">主观题 · 待自评</span>`; }
    }
    let body = '';
    if (q.kind === 'choice') {
      body = `<div class="rv-ans"><b>你的答案：</b>${st.picked || '未作答'}　<b>正确答案：</b>${q.answer}</div>`;
    } else {
      body = `<div class="rv-ans">${q.kind === 'proof' ? '' : `<div><b>答案：</b>${rich(q.answer)}</div>`}<div style="margin-top:4px"><b>解析：</b>${rich(q.analysis)}</div></div>`;
      if (s.self?.[id] === undefined) {
        body += `<div class="self-row"><span class="hint">对照答案自评，计入总分（+${sc} 分）：</span>
          <button class="btn btn-sm" data-action="exam-self" data-id="${id}" data-ok="1">${icon('check')} 我答对了</button>
          <button class="btn btn-sm btn-danger" data-action="exam-self" data-id="${id}" data-ok="0">没答对</button></div>`;
      }
    }
    if (q.kind === 'choice' || s.self?.[id] !== undefined) {
      body += `<details style="margin-top:7px"><summary style="cursor:pointer;font-size:.76rem;font-weight:700;color:var(--primary)">看解析${q.note ? ' / 说明' : ''}</summary><div class="ana-text" style="margin-top:6px">${rich(q.analysis)}${q.note ? `<div class="note-box ${q.corr ? 'corr' : ''}"><b>${q.corr ? '【修正】' : '【说明】'}</b>${rich(q.note)}</div>` : ''}</div></details>`;
    }
    return `<div class="review-card ${cls}">
      <div class="rv-head"><span class="oq-no">${i + 1}.</span>${kindChip(q)}${kpChip(q)}<span class="spacer" style="flex:1"></span>${badge}</div>
      <div class="stem" style="font-size:.92rem">${rich(q.stem)}</div>${q.options ? `<div class="orig-q" style="border:0;padding:6px 0 0;margin:0;background:transparent"><div class="oq-opts">${Object.entries(q.options).map(([k, v]) => `<div><b style="color:${k === q.answer ? 'var(--green)' : 'var(--ink-3)'};font-size:.78rem">${k}.</b> ${rich(v)}</div>`).join('')}</div></div>` : ''}
      ${body}</div>`;
  }).join('');
  return `<div class="exam-score-card">
      <div class="ring" style="--p:${pct}%"><div><b>${score}</b><span>/ ${total} 分</span></div></div>
      <div><h2>${s.autoSubmitted ? '时间到，已自动交卷' : '模拟考试结束'}</h2><p>${esc(s.title || '')}<br>用时约 ${used} 分钟 · 选择题自动判分，主观题按自评计分</p></div>
    </div>
    <div class="muted small" style="margin:0 2px 10px">点主观题下方的“我答对了 / 没答对”可修改自评，总分实时更新。错题已进入错题本（选择题未作答也会记入）。</div>
    <div class="btn-row" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" data-nav="#/wrong">去错题本</button><button class="btn btn-sm" data-nav="#/generator">再组一套卷</button><button class="btn btn-sm" data-nav="#/home">回首页</button></div>
    ${cards}`;
}
function practiceHtml() {
  const s = store.session;
  if (!s || !s.ids || !s.ids.length) {
    return `<div class="empty"><div class="big">📖</div><h3>还没有开始刷题</h3><p>去题库选一个章节，或先做随机 10 题。</p><button class="btn btn-primary mt12" data-nav="#/library">去题库</button></div>`;
  }
  if (s.submitted) return examResultHtml(s);
  if (s.finished) return practiceSummaryHtml(s);
  const q = QMAP.get(s.ids[s.idx]);
  if (!q) { return `<div class="empty"><h3>题目已失效</h3><button class="btn btn-primary mt12" data-nav="#/library">返回题库</button></div>`; }
  const total = s.ids.length;
  const dots = total <= 60 ? `<div class="dots">${s.ids.map((id, i) => {
    const qq = QMAP.get(id), st = s.state[id];
    let cls = i === s.idx ? 'cur' : '';
    if (s.exam) { if (s.draft[id]) cls += ' done'; }
    else if (st && st.revealed) cls += st.correct === true ? ' ok' : st.correct === false ? ' no' : ' done';
    return `<button class="${cls}" data-action="jump-q" data-i="${i}" aria-label="第 ${i + 1} 题">${i + 1}</button>`;
  }).join('')}</div>` : '';
  const bm = isBookmarked(q.id);
  return `<div class="session-bar">
      <div class="s-title">${esc(s.title)}</div>
      ${s.exam ? `<span class="timer" id="timer">${formatTime(Math.max(0, s.endAt - Date.now()))}</span>` : ''}
      <button class="icon-btn plain" data-action="toggle-bookmark" data-id="${q.id}" aria-label="收藏" style="color:${bm ? 'var(--primary)' : 'var(--ink-3)'}">${icon('bookmark')}</button>
      <span class="s-count"><b>${s.idx + 1}</b>/${total}</span>
    </div>
    <div class="progress-line"><i style="width:${(s.idx + 1) / total * 100}%"></i></div>
    ${dots}
    <div class="qcard">${questionCardHtml(q, s)}
      <div class="practice-nav">
        <button class="btn" data-action="prev-q" ${s.idx === 0 ? 'disabled' : ''}>上一题</button>
        ${s.idx === total - 1
      ? (s.exam ? `<button class="btn btn-primary" data-action="submit-exam">${icon('check')} 检查并交卷</button>` : `<button class="btn btn-primary" data-action="finish-session">完成本轮 ${icon('check')}</button>`)
      : `<button class="btn btn-primary" data-action="next-q">下一题 ${icon('arrow')}</button>`}
      </div>
    </div>
    ${s.exam ? `<div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn btn-sm btn-soft" data-action="submit-exam">提前交卷</button></div>` : ''}`;
}
function startTimer(s) {
  const el = $('#timer'); if (!el) return;
  const tick = () => {
    if (store.session !== s || s.submitted) { clearInterval(timerHandle); timerHandle = null; return; }
    const left = Math.max(0, s.endAt - Date.now());
    el.textContent = formatTime(left);
    el.classList.toggle('warn', left < 5 * 60000);
    if (left <= 0) {
      clearInterval(timerHandle); timerHandle = null;
      doSubmitExam(true);
    }
  };
  tick();
  timerHandle = setInterval(tick, 1000);
}
function afterPractice() {
  const s = store.session; if (!s) return;
  s.notes = s.notes || {};
  const ta = $('#exam-note');
  if (ta) {
    const id = s.ids[s.idx];
    ta.addEventListener('input', () => { s.notes[id] = ta.value; save(); });
  }
  if (s.exam && !s.submitted) startTimer(s);
  if (PENDING_SCROLL) {
    PENDING_SCROLL = false;
    setTimeout(() => { const p = $('#answer-panel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 80);
  }
}
