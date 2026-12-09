(() => {
  const $ = id => document.getElementById(id);
  const state = { mode: null, idx: 0, answers: [], secretCode: '', secretMeaning: '', report: null };
  let QUESTIONS = [];

  const SECRET_IDEAS = [
    '🐧 傳一張企鵝貼圖', '🪨 說「丟一顆小石頭」', '🐱 喵一聲', '🌙 「月亮出來了」',
    '🍵 「我去泡杯茶」', '🫧 一個泡泡表情',
  ];
  const LOADING_LINES = [
    '正在為你整理情感需求清單...', '正在讀懂你沒說出口的在乎...',
    '正在幫你的安全暗號加上說明...', '快好了，正在裝訂你的說明書...',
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
      $('btn-start').disabled = false;
    });
  });
  $('btn-start').addEventListener('click', () => {
    state.idx = 0;
    state.answers = QUESTIONS.map(() => ({ choice: null, note: '' }));
    renderQuestion(); show('quiz');
  });

  // ---------- 題目 ----------
  function renderQuestion() {
    const q = QUESTIONS[state.idx];
    const a = state.answers[state.idx];
    $('q-count').textContent = `${state.idx + 1} / ${QUESTIONS.length}`;
    $('q-dim').textContent = q.dimension;
    $('progress-bar').style.width = `${(state.idx / QUESTIONS.length) * 100}%`;
    $('q-emoji').textContent = q.emoji;
    $('q-text').textContent = q.text;
    $('mode-hint').textContent = state.mode === 'B'
      ? '💭 試著帶入你和「那個人」的相處情境'
      : '💭 題目中的「他」，可以想像成你理想中的對象，或過去印象深刻的人';

    const box = $('q-options'); box.innerHTML = '';
    q.options.forEach(o => {
      const b = document.createElement('button');
      b.className = 'option' + (a.choice === o.key ? ' selected' : '');
      b.innerHTML = `<span class="key">${o.key}</span><span></span>`;
      b.lastChild.textContent = o.text;
      b.addEventListener('click', () => {
        a.choice = o.key;
        box.querySelectorAll('.option').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
        $('btn-next').disabled = false;
      });
      box.appendChild(b);
    });

    $('q-note').value = a.note; $('note-count').textContent = a.note.length;
    $('note-wrap').open = Boolean(a.note);
    $('btn-next').disabled = !a.choice;
    $('btn-next').textContent = state.idx === QUESTIONS.length - 1 ? '設計安全暗號 →' : '下一題 →';
    $('btn-prev').style.visibility = 'visible';
    const card = $('quiz-card'); card.style.animation = 'none'; card.offsetHeight; card.style.animation = 'fadeUp .35s ease';
  }
  $('q-note').addEventListener('input', e => {
    state.answers[state.idx].note = e.target.value; $('note-count').textContent = e.target.value.length;
  });
  $('btn-prev').addEventListener('click', () => {
    if (state.idx === 0) return show('home');
    state.idx--; renderQuestion();
  });
  $('btn-next').addEventListener('click', () => {
    if (state.idx < QUESTIONS.length - 1) { state.idx++; renderQuestion(); }
    else { $('progress-bar').style.width = '100%'; show('secret'); }
  });

  // ---------- 安全暗號 ----------
  const chips = $('chips');
  SECRET_IDEAS.forEach(idea => {
    const c = document.createElement('button');
    c.className = 'chip'; c.textContent = idea;
    c.addEventListener('click', () => {
      chips.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
      c.classList.add('on');
      $('secret-code').value = idea; $('secret-code').dispatchEvent(new Event('input'));
    });
    chips.appendChild(c);
  });
  $('secret-code').addEventListener('input', e => {
    $('code-count').textContent = e.target.value.length;
    $('btn-submit').disabled = !e.target.value.trim();
  });
  counter($('secret-meaning'), 'meaning-count');
  $('btn-secret-back').addEventListener('click', () => { state.idx = QUESTIONS.length - 1; renderQuestion(); show('quiz'); });
  $('btn-submit').addEventListener('click', submit);
  $('btn-retry').addEventListener('click', submit);

  // ---------- 送出 ----------
  async function submit() {
    state.secretCode = $('secret-code').value.trim();
    state.secretMeaning = $('secret-meaning').value.trim();
    show('loading');
    let i = 0;
    const lt = $('loading-text'); lt.textContent = LOADING_LINES[0];
    const timer = setInterval(() => { i = (i + 1) % LOADING_LINES.length; lt.textContent = LOADING_LINES[i]; }, 1800);
    const minWait = new Promise(r => setTimeout(r, 2200)); // 讓動畫至少跑一下
    try {
      const [res] = await Promise.all([
        fetch('/api/analyze', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: state.mode, answers: state.answers, secretCode: state.secretCode, secretMeaning: state.secretMeaning }),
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
    $('r-code').textContent = state.secretCode;
    $('r-guide').textContent = r.secretCodeGuide;
    $('demo-flag').hidden = !r.demo;
  }

  $('btn-save-img').addEventListener('click', async () => {
    if (typeof html2canvas !== 'function') return toast('截圖工具載入失敗，請直接用手機截圖 🙏');
    const canvas = await html2canvas($('share-card'), { backgroundColor: '#fff8f3', scale: 2 });
    const a = document.createElement('a');
    a.download = '我的關係使用說明書.png'; a.href = canvas.toDataURL('image/png'); a.click();
    toast('圖卡已下載 📸');
  });

  $('btn-copy-text').addEventListener('click', () => {
    const r = state.report;
    const text = `📖 我的關係使用說明書\n` +
      `【${r.personaTitle}】 ${r.coreNeeds.map(n => '#' + n).join(' ')}\n\n` +
      `🌿 我怎麼消化情緒、喜歡怎麼被陪伴\n${r.analysis}\n\n` +
      `💬 跟我溝通最有效的方式\n${r.communicationFormula}\n\n` +
      `🔐 我們的安全暗號：${state.secretCode}\n${r.secretCodeGuide}\n\n` +
      `也來測測你的：${location.origin}/`;
    copy(text, '說明書文字已複製 💌');
  });
  $('btn-copy-link').addEventListener('click', () => copy(`${location.origin}/`, '分享連結已複製（不含你的作答）🔗'));
  $('btn-restart').addEventListener('click', () => {
    state.mode = null; state.report = null;
    document.querySelectorAll('.mode-card').forEach(c => c.setAttribute('aria-checked', 'false'));
    $('btn-start').disabled = true;
    ['secret-code', 'secret-meaning'].forEach(id => { $(id).value = ''; $(id).dispatchEvent(new Event('input')); });
    chips.querySelectorAll('.chip').forEach(x => x.classList.remove('on'));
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
  fetch('questions.json').then(r => r.json()).then(q => { QUESTIONS = q; });
})();
