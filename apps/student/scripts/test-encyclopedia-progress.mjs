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
  const { prepareQuestion } = await vite.ssrLoadModule('/data/encyclopedia.ts');
  const { readProgress, saveProgress, applyAnswer } = await vite.ssrLoadModule('/services/encyclopediaProgress.ts');
  const player = 'test';
  const scores = p => [p.total, p.streak, p.bestStreak];
  const resume = p => {
    saveProgress(player, p);
    const loaded = readProgress(player);
    assert.deepEqual(loaded, p);
    return loaded;
  };

  // 前两道答错，保证首次答完全部题目后仍有连对可供验证。
  const seen = new Set();
  let p = readProgress(player);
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
  p = resume(p);
  // 连续补对两题可延续并刷新最高连对，补答后退出仍然保留。
  const recovered = resume(applyAnswer(p, true));
  assert.deepEqual(scores(recovered), [n - 1, n - 1, n - 1]);
  assert.deepEqual(scores(applyAnswer(recovered, true)), [n, n, n]);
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
  p = resume(applyAnswer(p, false));
  assert.notEqual(p.pending[0], retry);
  p = applyAnswer(p, true);
  assert.equal(p.pending[0], retry);
  assert.deepEqual(scores(p), [n - 1, 0, n - 2]);
  p = resume(applyAnswer(p, true));
  assert.equal(p.missed.length, 0);
  assert.equal(new Set(p.pending).size, n);
  assert.notEqual(p.pending[0], retry);
  assert.deepEqual(scores(p), [n, 1, n - 2]);
  for (const correct of [false, true]) {
    p = applyAnswer(p, correct);
    assert.deepEqual(scores(p), [n, 1, n - 2]);
  }

  // 模拟题库新增了一道从未提交过的题，恢复时应优先出这道题。
  const fresh = [...seen][0];
  saveProgress(player, { ...p, answered: p.answered.filter(id => id !== fresh), total: n - 1 });
  p = readProgress(player);
  assert.equal(p.pending[0], fresh);
  assert.deepEqual(scores(applyAnswer(p, true)), [n, 2, n - 2]);
  assert.deepEqual(scores(applyAnswer(p, false)), [n - 1, 0, n - 2]);
  assert.equal(readProgress('other').total, 0);
  console.log('通过：' + n + ' 道新题、错题补答、自由练习、退出续答与新题恢复。');
} finally {
  await vite.close();
}
