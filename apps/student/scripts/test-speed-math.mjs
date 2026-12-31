import assert from 'node:assert/strict';
import primaryMath from '../data/learning-books/point-trees/math3.json' with { type: 'json' };
import { createDeck, levels, levelFor, makePointPools, questionKey, canAnswer, seconds, phaseIndex, scoreAnswer, initialScore } from '../data/speedMath.ts';
import { getSpeedMathBoard, bestKey, mathPrefix, selectionKey, levelScope, updateRecord } from '../data/speedMathLeaderboard.ts';

const broken = [...'+++++-'].reduce((round, item) => scoreAnswer(round, item === '+'), initialScore);
assert.deepEqual(broken, { correct: 5, total: 6, streak: 0, longest: 5 });
assert.equal(scoreAnswer(broken, true).correct, 6);
const perfect = Array(21).fill(true).reduce(scoreAnswer, initialScore);
assert.equal(perfect.correct, 21);
const personalBest = updateRecord(updateRecord(0, broken), perfect);
assert.equal(personalBest, 21);
assert.equal(updateRecord(personalBest, broken), 21);
for (const { number } of levels) {
  const board = best => getSpeedMathBoard(number, '林小雨', best);
  const { rows, mine } = board(0);
  assert.equal(mine, undefined);
  assert.equal(rows.length, 50);
  assert.ok(rows.every((row, i) => row.rank === i + 1 && row.value > 0 && (!i || rows[i - 1].value >= row.value)));
  const atCutoff = board(rows[49].value);
  assert.ok(atCutoff.mine.rank > 50);
  assert.ok(!atCutoff.rows.some(row => row.me));
  const top = board(rows[0].value + 1);
  assert.equal(top.mine.rank, 1);
  assert.equal(top.rows.filter(row => row.me).length, 1);
  assert.equal(top.rows.length, 50);
}
assert.notEqual(selectionKey('甲'), selectionKey('乙'));
const records = new Map([[mathPrefix + 'points:' + levelScope(1, '甲'), 460]]);
const recordFor = (n, player='甲') => records.get(bestKey(levelScope(n, player))) ?? 0;
assert.equal(recordFor(1), 0);
for (const [n, correct] of [[1, 32], [2, 20], [12, 10]]) {
  records.set(bestKey(levelScope(n, '甲')), correct);
}
for (const [n, correct] of [[1, 32], [2, 20], [12, 10]]) {
  assert.equal(getSpeedMathBoard(n, '甲', recordFor(n)).mine.value, correct);
}
assert.equal(recordFor(2, '乙'), 0);
assert.equal(recordFor(3), 0);

function calculate(prompt) {
  assert.match(prompt, /^[\d. +−×÷()∶%/]+$/);
  const js = prompt.replaceAll('−', '-').replaceAll('×', '*').replaceAll('÷', '/').replaceAll('∶', '/')
    .replace(/(\d+)\/(\d+)/g, '($1/$2)').replace(/(\d+)%/g, '($1/100)');
  return Function('"use strict"; return ' + js)();
}
assert.equal(questionKey('7 × 8'), questionKey('8 × 7'));
assert.equal(questionKey('6 + 9'), questionKey('9 + 6'));
assert.notEqual(questionKey('9 − 6'), questionKey('6 − 9'));

function leaves(nodes) {
  return nodes.flatMap(n => n.children.length ? leaves(n.children) : [[n.id, n.name]]);
}
const pointsById = new Map(leaves(primaryMath));
const expected = [
  '1212115 1212116 1212117 1212118 1212119 121211a 121211b 121211c 121211d 121211e 121211f 121211g 121211h 121211i 121211j 121211k 121211l',
  '1212121 1212122 1212123 1212124 1212125 1212128 1212129 121212a 121212b 121212c 121212f 121212g 121212h',
  '1212131 1212132 1212133 1212134 1212135 1212136 1212137 1212139 121213c 121213d 121213e 121213f 121213g 121213h 121213i 124111',
  '1212154 1212155 1212156 1212157 1212158 1212159 121215a 121215b',
  '1212173 1212174 1212191 1212193 1212195 1212198 1212199',
  '1212141 1212142 1212143 1212144 1212145 1212146 1212147 1212161 1212181 121218l',
  '1212162 1212163 1212166 1212168 1212169 121216b 1212182 1212185 1212186 1212188 121218b 121218d 121218e 121218f 121218h',
  '121218a 121218m 1212192 1212194 1212196 1212197 121219a 121219b 121219c 12121a1 12121a2 12121a3 12121a4 12121a5 12121a6 12121a8 12121a9 124112 124115',
  '1212211 1212212 1212213 1212214 1212215 124113',
  '121133 1212221 1212222 1212223 1212225 1212226 1212229 121222a',
  '1212311 1212312 1212313 124114',
  '121142 1212321 1212322 1212323 1212325 1212326 1212328 1212329 121232a 121241 121262 121515',
];
let count = 0;
assert.equal(levels.length, 12);
assert.deepEqual(levels.map(l=>l.grade), ["一年级","一年级","一至二年级","二年级","二至三年级","二至三年级","三至四年级","四年级","四至五年级","四至五年级","五年级","六年级"]);
for (const bad of [0, levels.length + 1, 1.5, NaN, null]) assert.equal(levelFor(bad), levels[0]);
for (const { number, example } of levels) {
  const pool = makePointPools(number).flat();
  count += pool.length;
  const keys = new Set(pool.map(q => questionKey(q.prompt)));
  assert.equal(keys.size, pool.length);
  assert.ok(pool.some(q => q.opener && questionKey(q.prompt) === questionKey(example)), example);
  assert.ok(pool.filter(q => q.opener).length >= 2);
  assert.equal([...new Set(pool.map(q => q.pointId))].sort().join(' '), expected[number - 1]);
  for (const q of pool) {
    assert.equal(q.subjectCode, 'math3');
    assert.equal(pointsById.get(q.pointId), q.pointName);
    assert.match(q.answer, /^(0|[1-9]\d{0,2})$/);
    assert.ok(Math.abs(calculate(q.prompt) - calculate(q.blank.replace('?', q.answer))) < 1e-8, q.prompt);
    if (number <= 8) assert.equal(q.blank, '?');
    if (number <= 3) assert.ok(+q.answer <= [0,10,20,100][number]);
    if (number === 4) assert.match(q.prompt, /^[2-9] × [2-9]$/);
    if (number === 11) assert.ok([...q.prompt.matchAll(/\/(\d+)/g)].every(m=>+m[1]<=12));
  }
  if (number === 4) assert.equal(pool.length, 36);
  const deck = createDeck(number);
  const seen = new Set();
  let last;
  for (let j = 0; j < pool.length + 20; j++) {
    const q = deck.draw();
    if (!j) assert.ok(q.opener);
    const k = questionKey(q.prompt);
    assert.ok(keys.has(k));
    if (j < pool.length) assert.ok(!seen.has(k));
    seen.add(k);
    assert.notEqual(k, last);
    last = k;
  }
  const next = createDeck(number, deck.history()).draw();
  assert.ok(next.opener);
  assert.notEqual(questionKey(next.prompt), last);
}
console.log('小学 12 阶通过，已逐题验证', count, '道候选算式及知识点、去重和分榜。');
// 固定一分钟，预备倒数及截止时刻均不接收答案。
assert.equal(seconds, 60);
const deadline = 63000;
assert.equal(canAnswer(deadline, 2999), false);
assert.equal(canAnswer(deadline, 3000), true);
assert.equal(canAnswer(deadline, 62999), true);
assert.equal(canAnswer(deadline, 63000), false);
assert.equal(canAnswer(deadline, 63001), false);
assert.equal(phaseIndex(9), 3);
assert.equal(phaseIndex(14), 2);
console.log('固定 60 秒、连击按题计数、单局最佳、旧积分隔离、同题数排序和榜单边界通过。');
