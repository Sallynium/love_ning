// 線索計算：瀏覽器用來挑章節小回饋，伺服器用來產生示範報告
(root => {
  // 這題的作答帶有哪個線索；沒有就回傳 null
  function tagOf(q, a) {
    if (!a) return null;
    if (q.options) return q.options.find(o => o.key === a.choice)?.tag || null;
    if (q.stops) return q.stops[a.value]?.tag || null;
    return null;
  }

  // 某個面向（heart 心動／need 需求）出現最多次的線索，並列時會有多個
  function topTags(questions, answers, axis, chapter) {
    const n = {};
    questions.forEach((q, i) => {
      if (q.axis !== axis || (chapter !== undefined && q.chapter !== chapter)) return;
      const tag = tagOf(q, answers[i]);
      if (tag) n[tag] = (n[tag] || 0) + 1;
    });
    const max = Math.max(0, ...Object.values(n));
    return Object.keys(n).filter(t => n[t] === max);
  }

  function dominant(questions, answers, axis, chapter) {
    const top = topTags(questions, answers, axis, chapter);
    return top.length === 1 ? top[0] : 'tie';
  }

  function feedbackFor(quiz, chapter, answers) {
    const { axis, rank, lines } = quiz.chapters[chapter].feedback;
    if (rank) return lines[answers[quiz.questions.findIndex(q => q.type === 'rank')].ranking[0]];
    return lines[dominant(quiz.questions, answers, axis, chapter)];
  }

  const api = { tagOf, topTags, dominant, feedbackFor };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Scoring = api;
})(globalThis);
