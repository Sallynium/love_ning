(() => {
  const $ = id => document.getElementById(id);
  const state = { mode: null, idx: 0, answers: [], tipTopic: null, status: '', report: null };
  let QUIZ = null;
  let QUESTIONS = [];
  const CHAPTER_NO = ['第一章', '第二章', '第三章'];

  const LOADING_LINES = [
    '正在為你整理情感需求清單...', '正在讀懂你沒說出口的在乎...',
    '正在幫你把小錦囊縫好...', '快好了，正在裝訂你的說明書...',
  ];

  // ---------- 畫面切換 ----------
  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $('screen-' + name).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1800);
  }
  const counter = (input, out) => input.addEventListener('input', () => { $(out).textContent = input.value.length; });

  // ---------- 首頁 ----------
  document.querySelectorAll('.mode-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.mode-card').forEach(c => c.setAttribute('aria-checked', 'false'));
      card.setAttribute('aria-checked', 'true');
      state.mode = card.dataset.mode;
      $('btn-start').disabled = !QUIZ;
    });
  });
  $('btn-start').addEventListener('click', () => {
    state.idx = 0;
    state.answers = QUESTIONS.map(emptyAnswer);
    renderQuestion(); show('quiz');
  });

  // ---------- 題目 ----------
  const el = (tag, className, text) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function emptyAnswer(q) {
    if (q.type === 'slider') return { value: null };
    if (q.type === 'rank') return { ranking: [] };
    return { choice: null, note: '' };
  }
  function isAnswered(q, a) {
    if (q.type === 'slider') return a.value !== null;
    if (q.type === 'rank') return a.ranking.length === 3;
    return Boolean(a.choice);
  }
  const isChapterEnd = i => i === QUESTIONS.length - 1 || QUESTIONS[i + 1].chapter !== QUESTIONS[i].chapter;

  function renderQuestion() {
    const q = QUESTIONS[state.idx];
    const a = state.answers[state.idx];
    const ch = QUIZ.chapters[q.chapter];
    $('q-count').textContent = `${state.idx + 1} / ${QUESTIONS.length}`;
    $('q-chapter').textContent = `${CHAPTER_NO[q.chapter]} ${ch.emoji} ${ch.title}`;
    $('progress-bar').style.width = `${(state.idx / QUESTIONS.length) * 100}%`;
    $('q-emoji').textContent = q.emoji;
    $('q-dim').textContent = q.dimension;
    $('q-text').textContent = q.text[state.mode];

    const body = $('q-body'); body.innerHTML = '';
    const update = () => { $('btn-next').disabled = !isAnswered(q, a); };
    ({ choice: renderChoice, chat: renderChat, slider: renderSlider, rank: renderRank })[q.type](body, q, a, update);
    update();

    $('note-wrap').hidden = !q.options;
    if (q.options) {
      $('q-note').value = a.note; $('note-count').textContent = a.note.length;
      $('note-wrap').open = Boolean(a.note);
    }
    $('btn-next').textContent = isChapterEnd(state.idx) ? '完成這一章 →' : '下一題 →';
    const card = $('quiz-card'); card.style.animation = 'none'; card.offsetHeight; card.style.animation = 'fadeUp .35s ease';
    window.scrollTo(0, 0); // 手機題目較長，換題後要回到最上面
  }

  // 三選一
  function renderChoice(body, q, a, update) {
    const box = el('div', 'options');
    q.options.forEach(o => {
      const b = el('button', 'option');
      b.append(el('span', 'dot'));
      const t = el('span', '', o.text);
      if (o.aside) t.append(el('span', 'aside', `（${o.aside}）`));
      b.append(t);
      b.dataset.key = o.key;
      b.addEventListener('click', () => { a.choice = o.key; paint(); update(); });
      box.append(b);
    });
    const paint = () => box.querySelectorAll('.option').forEach(b => {
      const on = b.dataset.key === a.choice;
      b.classList.toggle('selected', on); b.setAttribute('aria-pressed', on);
    });
    paint();
    body.append(box);
  }

  // 模擬聊天：上面是對話，選了回覆後變成自己的泡泡
  function renderChat(body, q, a, update) {
    const win = el('div', 'chat');
    q.chat.forEach(m => win.append(el('div', `bubble ${m.from}`, m.text)));
    const mine = el('div', 'bubble me');
    win.append(mine);
    const paint = () => {
      const o = q.options.find(x => x.key === a.choice);
      mine.classList.toggle('empty', !o);
      mine.textContent = o ? o.text : '你會怎麼回？';
    };
    paint();
    body.append(win);
    renderChoice(body, q, a, () => { paint(); update(); });
  }

  // 滑桿：要動過或點過才算作答
  function renderSlider(body, q, a, update) {
    const last = q.stops.length - 1;
    const box = el('div', 'slider');
    const now = el('div', 'slider-now');
    const input = el('input');
    input.type = 'range'; input.min = 0; input.max = last; input.step = 1;
    input.value = a.value ?? Math.floor(last / 2);
    input.setAttribute('aria-label', q.text[state.mode]);
    const ends = el('div', 'slider-ends');
    ends.append(el('span', '', q.stops[0].text), el('span', '', q.stops[last].text));
    const paint = () => {
      now.textContent = a.value === null ? '拉動下面的滑桿' : q.stops[a.value].text;
      now.classList.toggle('empty', a.value === null);
      input.setAttribute('aria-valuetext', a.value === null ? '尚未選擇' : q.stops[a.value].text);
    };
    const commit = () => { a.value = Number(input.value); paint(); update(); };
    input.addEventListener('input', commit);
    input.addEventListener('click', commit); // 想選中間那格的人，點一下就好
    paint();
    box.append(now, input, ends);
    body.append(box);
  }

  // 排序：依序點三張，再點一次取消，後面的名次自動往前補
  function renderRank(body, q, a, update) {
    const box = el('div', 'rank');
    q.cards.forEach(c => {
      const b = el('button', 'rank-card');
      b.dataset.key = c.key;
      b.append(el('span', 'rank-no'), el('span', 'rank-emoji', c.emoji), el('span', '', c.text));
      b.addEventListener('click', () => {
        const i = a.ranking.indexOf(c.key);
        if (i >= 0) a.ranking.splice(i, 1);
        else if (a.ranking.length < 3) a.ranking.push(c.key);
        else return toast('已經選滿三個，先點掉一個再換');
        paint(); update();
      });
      box.append(b);
    });
    const paint = () => box.querySelectorAll('.rank-card').forEach(b => {
      const i = a.ranking.indexOf(b.dataset.key);
      b.classList.toggle('selected', i >= 0);
      b.setAttribute('aria-pressed', i >= 0);
      b.querySelector('.rank-no').textContent = i >= 0 ? i + 1 : '';
    });
    paint();
    body.append(box);
  }

  $('q-note').addEventListener('input', e => {
    state.answers[state.idx].note = e.target.value; $('note-count').textContent = e.target.value.length;
  });
  $('btn-prev').addEventListener('click', () => {
    if (state.idx === 0) return show('home');
    state.idx--; renderQuestion();
  });
  $('btn-next').addEventListener('click', () => {
    if (isChapterEnd(state.idx)) return showChapterEnd(QUESTIONS[state.idx].chapter);
    state.idx++; renderQuestion();
  });

  // ---------- 章節小回饋 ----------
  function showChapterEnd(c) {
    const ch = QUIZ.chapters[c];
    const next = QUIZ.chapters[c + 1];
    $('ch-emoji').textContent = ch.emoji;
    $('ch-kicker').textContent = `${CHAPTER_NO[c]}「${ch.title}」完成`;
    $('ch-line').textContent = Scoring.feedbackFor(QUIZ, c, state.answers);
    $('btn-continue').textContent = next ? `繼續：${next.emoji} ${next.title} →` : '挑一個戀愛小錦囊 →';
    show('chapter');
  }
  $('btn-continue').addEventListener('click', () => {
    if (state.idx === QUESTIONS.length - 1) { renderTopics(); return show('tips'); }
    state.idx++; renderQuestion(); show('quiz');
  });

  // ---------- 戀愛小錦囊 ----------
  function renderTopics() {
    const box = $('topics'); box.innerHTML = '';
    QUIZ.tipTopics.forEach(t => {
      const on = t.key === state.tipTopic;
      const b = el('button', 'rank-card' + (on ? ' selected' : ''));
      b.setAttribute('aria-pressed', on);
      b.append(el('span', 'rank-emoji', t.emoji), el('span', '', t.text));
      b.addEventListener('click', () => { state.tipTopic = t.key; renderTopics(); });
      box.append(b);
    });
    $('btn-submit').disabled = !state.tipTopic;
  }
  counter($('status'), 'status-count');
  $('btn-tips-back').addEventListener('click', () => { state.idx = QUESTIONS.length - 1; renderQuestion(); show('quiz'); });
  $('btn-submit').addEventListener('click', submit);
  $('btn-retry').addEventListener('click', submit);

  // ---------- 送出 ----------
  async function submit() {
    state.status = $('status').value.trim();
    show('loading');
    let i = 0;
    const lt = $('loading-text'); lt.textContent = LOADING_LINES[0];
    const timer = setInterval(() => { i = (i + 1) % LOADING_LINES.length; lt.textContent = LOADING_LINES[i]; }, 1800);
    const minWait = new Promise(r => setTimeout(r, 2200)); // 讓動畫至少跑一下
    try {
      const [res] = await Promise.all([
        fetch('/api/analyze', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: state.mode, answers: state.answers, tipTopic: state.tipTopic, status: state.status }),
        }),
        minWait,
      ]);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '未知錯誤');
      state.report = data; renderResult(data); show('result');
    } catch (e) {
      $('error-text').textContent = e.message || '網路好像不太穩定';
      show('error');
    } finally { clearInterval(timer); }
  }

  // ---------- 結果 ----------
  function renderResult(r) {
    $('r-title').textContent = r.personaTitle;
    $('s-title').textContent = r.personaTitle;
    const tags = $('r-needs'); tags.innerHTML = '';
    (r.coreNeeds || []).forEach(n => { const s = document.createElement('span'); s.className = 'tag'; s.textContent = '# ' + n; tags.appendChild(s); });
    $('r-attraction').textContent = r.attractionInsight;
    $('r-analysis').textContent = r.analysis;
    $('r-formula').textContent = r.communicationFormula;
    $('r-topic').textContent = QUIZ.tipTopics.find(t => t.key === state.tipTopic).text;
    $('r-tips').replaceChildren(...r.tips.map(t => el('li', '', t)));
    $('demo-flag').hidden = !r.demo;
  }

  $('btn-save-img').addEventListener('click', async () => {
    if (typeof html2canvas !== 'function') return toast('截圖工具載入失敗，請直接用手機截圖 🙏');
    const canvas = await html2canvas($('share-card'), { backgroundColor: '#fff8f3', scale: 2 });
    // 手機（尤其是 LINE 內建瀏覽器）常常不能直接下載，改成顯示圖片讓人長按儲存
    if (matchMedia('(pointer: coarse)').matches) {
      $('img-view-pic').src = canvas.toDataURL('image/png');
      $('img-view').hidden = false;
      return $('btn-img-close').focus();
    }
    const a = document.createElement('a');
    a.download = '我的關係使用說明書.png'; a.href = canvas.toDataURL('image/png'); a.click();
    toast('圖卡已下載 📸');
  });

  $('btn-img-close').addEventListener('click', () => { $('img-view').hidden = true; });

  $('btn-copy-text').addEventListener('click', () => {
    const r = state.report;
    const text = `📖 我的關係使用說明書\n` +
      `【${r.personaTitle}】 ${r.coreNeeds.map(n => '#' + n).join(' ')}\n\n` +
      `🌿 我怎麼消化情緒、喜歡怎麼被陪伴\n${r.analysis}\n\n` +
      `💬 跟我溝通最有效的方式\n${r.communicationFormula}\n\n` +
      `也來測測你的：${location.origin}/`;
    copy(text, '說明書文字已複製 💌');
  });
  $('btn-copy-link').addEventListener('click', () => copy(`${location.origin}/`, '分享連結已複製（不含你的作答）🔗'));
  $('btn-restart').addEventListener('click', () => {
    state.mode = null; state.report = null; state.tipTopic = null;
    document.querySelectorAll('.mode-card').forEach(c => c.setAttribute('aria-checked', 'false'));
    $('btn-start').disabled = true;
    $('status').value = ''; $('status').dispatchEvent(new Event('input'));
    show('home');
  });

  async function copy(text, ok) {
    try { await navigator.clipboard.writeText(text); toast(ok); }
    catch {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t);
      t.select(); document.execCommand('copy'); t.remove(); toast(ok);
    }
  }

  // ---------- 初始化 ----------
  fetch('questions.json').then(r => r.json()).then(q => {
    QUIZ = q; QUESTIONS = q.questions;
    $('btn-start').disabled = !state.mode;
  }).catch(() => toast('題目載入失敗，請重新整理頁面'));
})();
