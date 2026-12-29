// 在 apps/student 运行 node scripts/test-encyclopedia-progress.mjs。
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
}, configurable: true });

try {
  const { newMedals, medals, streakMedals, nextTotalMedal, prepareQuestion, routeDistance, getLeaderboard, rankLeaderboard } = await vite.ssrLoadModule('/data/encyclopedia.ts');
  const { finishRound, markKnowledgeRead, emptyRound, recordRoundAnswer, readProgress, saveProgress, applyAnswer, clearDemoMedals } = await vite.ssrLoadModule('/services/encyclopediaProgress.ts');
  assert.deepEqual([0, 1, 9, 10, 11, 19, 20, 21].map(routeDistance), [0, 1, 9, 10, 1, 9, 10, 1]);
  // 首次越过门槛才发奖，历史成绩、重复连对和已掌握题不会补发。
  assert.equal(nextTotalMedal(82).target, 100);
  assert.equal(nextTotalMedal(5999).target, 6000);
  assert.equal(nextTotalMedal(6000), undefined);
  assert.deepEqual(newMedals({ total: 6000, bestStreak: 100 }, { total: 10000, bestStreak: 1000 }), []);
  assert.deepEqual(medals.map(m => m.target), [10, 50, 100, 300, 600, 1000, 2000, 3000, 4500, 6000]);
  assert.deepEqual(streakMedals.map(m => m.target), [10, 30, 60, 100]);
  assert.equal(nextTotalMedal(9).target, 10);
  assert.equal(nextTotalMedal(10).target, 50);
  const nine = { total: 9, bestStreak: 9 };
  assert.deepEqual(newMedals({ total: 0, bestStreak: 0 }, nine), []);
  assert.deepEqual(newMedals(nine, { total: 10, bestStreak: 10 }).map(m => m.name),
    ['好奇新星', '十连高手']);
  for (const { target } of medals) {
    const before = { total: target - 1, bestStreak: 1 };
    const after = { ...before, total: target };
    assert.equal(newMedals(before, after).length, 1);
    assert.deepEqual(newMedals(after, after), []);
    assert.ok(!nextTotalMedal(target) || nextTotalMedal(target).target > target);
  }
  for (const { target } of streakMedals) {
    const after = { total: 1201, bestStreak: target };
    assert.equal(newMedals({ total: 1200, bestStreak: target - 1 }, after).length, 1);
    assert.deepEqual(newMedals({ total: 1200, bestStreak: target }, after), []);
  }
  const awardsAt = (total, bestStreak) => newMedals(
    { total: 49, bestStreak }, { total, bestStreak: Math.max(10, bestStreak) }
  ).map(m => m.name);
  assert.deepEqual(awardsAt(50, 9), ['知识飞行员', '十连高手']);
  assert.deepEqual(awardsAt(50, 16), ['知识飞行员']);
  assert.deepEqual(awardsAt(49, 16), []);
  // 知识集只认首次提交，答错也解锁，保留待答题的锁定状态。
  const { knowledgeCollection } = await vite.ssrLoadModule('/data/encyclopedia.ts');
  const unopened = readProgress('book');
  const emptyBook = knowledgeCollection(unopened.answered);
  assert.equal(emptyBook.total, 10000);
  assert.equal(emptyBook.cards.length, 0);
  assert.equal([...emptyBook.totals.values()].reduce((a, b) => a + b, 0), emptyBook.total);
  const bookWrong = applyAnswer(unopened, false);
  const both = applyAnswer(bookWrong, true);
  const entries = knowledgeCollection(both.answered).cards;
  assert.deepEqual(entries.map(card => card.id), [bookWrong.pending[0], unopened.pending[0]]);
  assert.equal(entries[1].fact, prepareQuestion(unopened.pending[0]).fact);
  const retried = applyAnswer({ ...both, pending: [unopened.pending[0], ...both.pending] }, true);
  saveProgress('book', clearDemoMedals(retried));
  assert.deepEqual(knowledgeCollection(readProgress('book').answered).cards, entries);

  const player = 'test';
  for (const metric of ['score', 'bestStreak']) {
    const empty = getLeaderboard(player, 0, 0, metric);
    assert.equal(empty.mine, undefined);
    const cutoff = empty.rows[49].value;
    const tied = getLeaderboard(player, cutoff, cutoff, metric);
    // 累计榜第 50 名为 57 题；连对榜第 50、51 名同为 13 题，均已先达成。
    assert.equal(cutoff, metric === 'score' ? 57 : 13);
    assert.equal(tied.mine.rank, metric === 'score' ? 51 : 52);
    assert.equal(tied.rows.some(row => row.me), false);
    assert.deepEqual(tied.rows.map(row => row.rank), Array.from({ length: 50 }, (_, i) => i + 1));
    assert.ok(getLeaderboard(player, 1, 1, metric).mine);
  }
  const sameName = rankLeaderboard([
    { name: '小满', order: 3, value: 20, me: false },
    { name: '小满', order: 1, value: 20, me: true },
    { name: '小雨', order: 2, value: 21, me: false },
  ]);
  assert.equal(sameName.mine.rank, 2);
  assert.equal(sameName.rows[2].rank, 3);
  const scores = p => [p.total, p.streak, p.bestStreak];
  const restart = p => {
    saveProgress(player, p);
    const loaded = readProgress(player);
    assert.deepEqual(loaded, { ...p, streak: 0 });
    return loaded;
  };

  // 已有存档、主动结束、刷新、新局：仅当局连对归零。
  const seen = new Set();
  const firstVisit = readProgress(player);
  const initial = firstVisit.pending[0];
  let p = restart(firstVisit);
  let session = applyAnswer(p, true);
  session = applyAnswer(session, true);
  const unsubmitted = session.pending[0];
  assert.deepEqual(scores(session), [2, 2, 2]);
  assert.deepEqual(scores(restart(session)), [2, 0, 2]);
  const finished = finishRound(session, false);
  assert.deepEqual(scores(finished), [2, 0, 2]);
  assert.notEqual(finished.pending[0], unsubmitted);
  assert.ok(finished.pending.includes(unsubmitted));
  assert.deepEqual(finishRound(session, true).pending, session.pending);
  assert.deepEqual(scores(applyAnswer(finished, true)), [3, 1, 2]);
  const legacy = { ...session, unread: undefined };
  storage.set('ai-companion:encyclopedia:v1:legacy-round', JSON.stringify(legacy));
  const loaded = readProgress('legacy-round');
  assert.deepEqual(scores(loaded), [2, 0, 2]);
  assert.deepEqual(loaded.unread, []);
  assert.deepEqual(session.unread, session.answered);
  const partial = restart(markKnowledgeRead(session, [initial]));
  assert.deepEqual(partial.unread, session.answered.slice(1));
  assert.ok(!applyAnswer({ ...partial, pending: [initial, ...partial.pending] }, true).unread.includes(initial));
  const incorrect = applyAnswer(partial, false);
  assert.ok(incorrect.unread.includes(unsubmitted));
  assert.equal(applyAnswer({ ...incorrect, pending: [unsubmitted, ...incorrect.pending] }, true).unread.length, incorrect.unread.length);
  assert.deepEqual(readProgress('other').unread, []);
  const round = [true, true, false, true].reduce((prev, ok, i) =>
    recordRoundAnswer(prev, ok, [1, 2, 0, 1][i], i !== 3), emptyRound);
  assert.deepEqual(round, { attempts: 4, correct: 3, best: 2, unlocked: 3 });
  assert.deepEqual(emptyRound, { attempts: 0, correct: 0, best: 0, unlocked: 0 });

  let level = 1;
  const count = p.pending.length;
  assert.ok(count > 2);
  while (!seen.has(p.pending[0])) {
    const id = p.pending[0];
    const q = prepareQuestion(id);
    assert.ok(q.level >= level);
    level = q.level;
    seen.add(id);
    p = applyAnswer(p, seen.size > 2);
  }
  const n = seen.size;
  assert.ok(n >= 10000);
  assert.equal(p.pending.length, 2);
  assert.deepEqual(new Set(p.pending), new Set([...seen].slice(0, 2)));
  // 同一局内可延续连对，跨局只保留历史峰值。
  const recovered = applyAnswer(p, true);
  assert.deepEqual(scores(recovered), [n - 1, n - 1, n - 1]);
  assert.deepEqual(scores(applyAnswer(recovered, true)), [n, n, n]);
  p = restart(p);
  assert.deepEqual(scores(applyAnswer(p, true)), [n - 1, 1, n - 2]);
  const atNine = { ...p, streak: 9, bestStreak: 12 };
  assert.deepEqual(scores(applyAnswer(atNine, true)), [n - 1, 10, 12]);

  // 从同一批错题走另一条路径，答错只中断当前连对。
  const retry = p.pending[0];
  p = applyAnswer(p, false);
  assert.deepEqual(scores(p), [n - 2, 0, n - 2]);
  assert.notEqual(p.pending[0], retry);
  p = applyAnswer(p, true);
  assert.equal(p.pending[0], retry);
  assert.deepEqual(scores(p), [n - 1, 1, n - 2]);

  // 最后一题再错，穿插的已掌握题不得加分。
  p = restart(applyAnswer(p, false));
  assert.notEqual(p.pending[0], retry);
  p = applyAnswer(p, true);
  assert.equal(p.pending[0], retry);
  assert.deepEqual(scores(p), [n - 1, 0, n - 2]);
  p = applyAnswer(p, true);
  assert.equal(p.missed.length, 0);
  assert.equal(new Set(p.pending).size, n);
  assert.notEqual(p.pending[0], retry);
  assert.deepEqual(scores(p), [n, 1, n - 2]);
  for (const correct of [false, true]) {
    p = applyAnswer(p, correct);
    assert.deepEqual(scores(p), [n, 1, n - 2]);
  }

  const atFlag = { ...p, streak: 10, bestStreak: 20 };
  for (const correct of [false, true]) {
    assert.equal(routeDistance(applyAnswer(atFlag, correct).streak), 10);
  }

  // 模拟题库新增了一道从未提交过的题，恢复时应优先出这道题。
  const fresh = [...seen][0];
  saveProgress(player, { ...p, answered: p.answered.filter(id => id !== fresh), total: n - 1 });
  p = readProgress(player);
  assert.equal(p.pending[0], fresh);
  assert.deepEqual(scores(applyAnswer(p, true)), [n, 1, n - 2]);
  assert.deepEqual(scores(applyAnswer(p, false)), [n - 1, 0, n - 2]);
  const newAtFlag = { ...p, streak: 10, bestStreak: 20 };
  assert.equal(routeDistance(applyAnswer(newAtFlag, true).streak), 1);
  assert.equal(routeDistance(applyAnswer(newAtFlag, false).streak), 0);
  // 清空演示奖牌时统一重置成绩，保留题序和已答记录。
  const original = readProgress('demo');
  original.answered = original.pending.splice(0, 89);
  Object.assign(original, { total: 89, streak: 6, bestStreak: 25 });
  // 已经在旧版清空过的学生无需重复操作，清空之后获得的分数也要保留。
  for (const n of [0, 3]) {
    saveProgress('legacy-demo', { ...original, demoMedals: { total: n, streak: n, bestStreak: n } });
    const migrated = readProgress('legacy-demo');
    assert.deepEqual(scores(migrated), [n, 0, n]);
    assert.equal(migrated.demoMedals, undefined);
  }
  let demo = clearDemoMedals(original);
  assert.deepEqual(demo, { ...original, total: 0, streak: 0, bestStreak: 0 });
  saveProgress('demo', demo);
  demo = readProgress('demo');
  assert.deepEqual(scores(demo), [0, 0, 0]);
  assert.deepEqual(demo.unread, original.unread);
  for (const metric of ['score', 'bestStreak']) {
    assert.equal(getLeaderboard('demo', demo.total, demo.bestStreak, metric).mine, undefined);
  }
  assert.equal(demo.pending[0], original.pending[0]);
  for (let i = 1; i <= 10; i++) {
    const before = demo;
    demo = applyAnswer(demo, true);
    assert.equal(newMedals(before, demo).length, i === 10 ? 2 : 0);
  }
  saveProgress('demo', demo);
  demo = readProgress('demo');
  assert.deepEqual(scores(demo), [10, 0, 10]);
  const repeat = { ...demo, pending: [demo.answered[0], ...demo.pending] };
  for (const correct of [true, false]) {
    assert.deepEqual(scores(applyAnswer(repeat, correct)), [10, 0, 10]);
  }
  assert.deepEqual(scores(applyAnswer(demo, false)), [10, 0, 10]);
  assert.equal(readProgress('other').total, 0);
  console.log('通过：' + n + ' 道新题、错题补答、自由练习、新局结算、知识卡已读与新题恢复。');
} finally {
  await vite.close();
}
