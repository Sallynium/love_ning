const test = require('node:test');
const assert = require('node:assert/strict');
const quiz = require('../public/questions.json');
const { tagOf, dominant, feedbackFor } = require('../public/scoring.js');

const Q = quiz.questions;
// 依線索名稱挑選項，測試比較好讀
const pick = (i, tag) => ({ choice: Q[i].options.find(o => o.tag === tag).key, note: '' });

test('題庫：12 題、三章各 4 題、題型數量正確', () => {
  assert.equal(Q.length, 12);
  [0, 1, 2].forEach(c => assert.equal(Q.filter(q => q.chapter === c).length, 4));
  const count = t => Q.filter(q => q.type === t).length;
  assert.deepEqual(['choice', 'chat', 'slider', 'rank'].map(count), [7, 2, 2, 1]);
});

test('題庫：每題都有兩種模式的題目，代號不重複', () => {
  for (const q of Q) {
    assert.ok(q.text.A && q.text.B, q.dimension);
    const keys = (q.options || q.cards || []).map(o => o.key);
    assert.equal(new Set(keys).size, keys.length, q.dimension);
  }
});

test('滑桿：兩端有線索，中間兩格不計', () => {
  const tags = [0, 1, 2, 3, 4, 5].map(value => tagOf(Q[1], { value }));
  assert.deepEqual(tags, ['reassure', 'reassure', null, null, 'observe', 'observe']);
  assert.equal(tagOf(Q[9], { value: 0 }), null);
});

test('第一章回饋：取最多的線索', () => {
  const a = []; a[0] = pick(0, 'joy'); a[1] = { value: 0 }; a[2] = pick(2, 'joy'); a[3] = pick(3, 'observe');
  assert.equal(feedbackFor(quiz, 0, a), quiz.chapters[0].feedback.lines.joy);
});

test('第一章回饋：平手用 tie', () => {
  const a = []; a[0] = pick(0, 'joy'); a[1] = { value: 0 }; a[2] = pick(2, 'joy'); a[3] = pick(3, 'reassure');
  assert.equal(feedbackFor(quiz, 0, a), quiz.chapters[0].feedback.lines.tie);
});

test('第二章回饋：只看需求題，第 7 題不影響', () => {
  const a = []; a[4] = pick(4, 'pace'); a[5] = pick(5, 'pace'); a[7] = pick(7, 'quiet');
  for (const t of ['joy', 'reassure', 'observe']) {
    a[6] = pick(6, t);
    assert.equal(feedbackFor(quiz, 1, a), quiz.chapters[1].feedback.lines.pace);
  }
});

test('第三章回饋：看排第一的卡片，六張都有文字', () => {
  for (const c of Q[11].cards) {
    const others = Q[11].cards.filter(x => x !== c).slice(0, 2).map(x => x.key);
    const a = []; a[11] = { ranking: [c.key, ...others] };
    const line = feedbackFor(quiz, 2, a);
    assert.ok(line && line.length > 10, c.key);
  }
});

test('dominant 不傳 chapter 時計算整份測驗', () => {
  const a = Q.map((q, i) => (q.options ? { choice: q.options[0].key } : q.stops ? { value: 2 } : { ranking: ['self', 'fun', 'space'] }));
  a[0] = pick(0, 'joy'); a[2] = pick(2, 'reassure'); a[3] = pick(3, 'reassure'); a[6] = pick(6, 'joy');
  assert.equal(dominant(Q, a, 'heart'), 'tie');
  a[6] = pick(6, 'reassure');
  assert.equal(dominant(Q, a, 'heart'), 'reassure');
});
