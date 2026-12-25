import assert from 'node:assert/strict';
import primaryMath from '../data/learning-books/point-trees/math3.json' with { type: 'json' };
import juniorMath from '../data/learning-books/point-trees/math.json' with { type: 'json' };
import { defaultStage, stages, createDeck, initialDifficulty, nextDifficulty, questionKey, trackFor, deadlineAfterAnswer, phaseIndex, scoreAnswer, initialScore } from '../data/speedMath.ts';

for (const [i, grade] of [...'一二三四五六七八九'].entries()) {
  assert.equal(defaultStage(grade + '年级', i >= 6), stages[Math.min(3, Math.floor(i / 2))]);
}
assert.equal(defaultStage('六年级', true).id, 'junior');
assert.equal(defaultStage('初二', false).id, 'junior');
assert.equal(defaultStage('', false).id, 'middle');

// 用独立的算式求值复核每一档。只解析本地生成器输出的数字和运算符。
function calculate(prompt) {
  assert.match(prompt, /^[\d. +−×÷()²√|%/]+$/);
  const js = prompt.replaceAll('−', '-').replaceAll('×', '*').replaceAll('÷', '/')
    .replace(/(\d+)\/(\d+)/g, '($1/$2)').replace(/(\d+)%/g, '($1/100)')
    .replace(/√(\d+)/g, 'Math.sqrt($1)').replaceAll('²', '**2')
    .replace(/\|([^|]+)\|/g, 'Math.abs($1)');
  return Function('"use strict"; return ' + js)();
}

// 用学生视角的 1～5 档核对每次判题后的下一题，积分连击独立延续。
function checkProgress(sequence, expected) {
  let difficulty = initialDifficulty;
  let score = initialScore;
  const levels = [];
  for (const answer of sequence) {
    difficulty = nextDifficulty(difficulty, answer === '+');
    score = scoreAnswer(score, answer === '+');
    levels.push(difficulty.level + 1);
  }
  assert.deepEqual(levels, expected);
  return score;
}
const perfect = checkProgress('+'.repeat(15), [1,1,2, 2,2,3, 3,3,3,4, 4,4,4,5, 5]);
assert.equal(perfect.streak, 15);
assert.equal(perfect.score, 4 * 100 + 5 * 120 + 6 * 150);
checkProgress('++-++-+++--+---', [1,1,1, 1,1,1, 1,1,2, 2,2,2, 2,2,1]);
checkProgress('---+++---+++', [1,1,1, 1,1,2, 2,2,1, 1,1,2]);
const decline = checkProgress('+'.repeat(14) + '-'.repeat(13),
  [1,1,2, 2,2,3, 3,3,3,4, 4,4,4,5, 5,5,4, 4,4,3, 3,3,2, 2,2,1, 1]);
assert.equal(decline.longest, 14);
assert.equal(decline.streak, 0);
assert.equal(decline.correct, 14);
assert.equal(questionKey('7 × 8'), questionKey('8 × 7'));
assert.equal(questionKey('6 + 9'), questionKey('9 + 6'));
assert.notEqual(questionKey('9 − 6'), questionKey('6 − 9'));
assert.equal(trackFor(stages[3], '六年级', '上册', true).range, trackFor(stages[2], '六年级').range);

function leaves(nodes) {
  return nodes.flatMap(n => n.children.length ? leaves(n.children) : [[n.id, n.name]]);
}
const pointTrees = { math3: new Map(leaves(primaryMath)), math: new Map(leaves(juniorMath)) };
const covered = new Set();
let count = 0;
const cases = [...'一二三四五六七八九'].flatMap(n => ['上册', '下册'].map(t => [n + '年级', t]));
for (const [grade, term] of cases) {
  const stage = defaultStage(grade, false);
  const track = trackFor(stage, grade, term);
  assert.equal(calculate(track.example[0]), +track.example[1]);
  for (const level of track.tiers.keys()) {
    const deck = createDeck(stage, [], track);
    const unique = new Set();
    let last = '';
    for (let i = 0; i < 300; i++) {
      const { prompt, answer, pointId, pointName, subjectCode } = deck.draw(level);
      assert.equal(subjectCode, stage.id === 'junior' ? 'math' : 'math3');
      assert(pointName && pointTrees[subjectCode].get(pointId) === pointName);
      assert.match(pointId, subjectCode === 'math' ? /^221/ : /^1212/);
      covered.add(pointId);
      if (grade === '二年级' && term === '下册' && level === 1) {
        const [, op, right] = prompt.split(' ');
        assert.equal(pointId, op === '×' ? '121215d' : +right <= 6 ? '1212173' : '1212174');
      }
      if (grade === '七年级' && level === 0) {
        assert.equal(pointId, prompt.includes(' + ') ? '22119' : '2211a');
      }
      const key = questionKey(prompt);
      assert.notEqual(key, last);
      last = key;
      unique.add(key);
      assert.match(answer, /^(0|[1-9]\d{0,2})$/);
      assert(Math.abs(calculate(prompt) - Number(answer)) < 1e-8, prompt + ' = ' + answer);
      assert(!/(^| )1 [×÷]|[×÷] 1( |$)/.test(prompt), prompt);
      if (grade === '一年级') {
        assert(!/[×÷]/.test(prompt));
        assert(+answer <= (term === '上册' ? 20 : 100));
      }
      if (grade === '二年级' && term === '上册') assert(!prompt.includes('÷'));
      if (grade === '六年级' && level === 0 && prompt.includes('÷')) assert(prompt.endsWith('÷ 0.5'));
      if (grade === '五年级') assert(!/[%/]/.test(prompt));
      if (grade === '七年级') assert(!prompt.includes('√'));
      if (level === 4 && stage.id === 'junior') assert(/[√²×]/.test(prompt));
      count++;
    }
    assert(unique.size >= 20, [grade, term, level, unique.size].join(' '));
  }
  const first = createDeck(stage, [], track);
  // 在各档往返，降档后仍优先抽取未出现的题。
  const path = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
  const sample = deck => Array.from({length: 45}, (_, i) => questionKey(deck.draw(path[i % path.length]).prompt));
  const previous = sample(first);
  assert.equal(new Set(previous).size, previous.length, grade + term);
  const replay = createDeck(stage, first.history(), track);
  const next = sample(replay);
  assert.equal(new Set([...previous, ...next]).size, 90, grade + term);
}
// 预备倒数、正常恢复、封顶、答错、临界时刻与超时不可复活。
assert.equal(deadlineAfterAnswer(63000, 2999, true), null);
assert.equal(deadlineAfterAnswer(63000, 3000, true), 63000);
assert.equal(deadlineAfterAnswer(63000, 5000, true), 65000);
assert.equal(deadlineAfterAnswer(65000, 5100, true), 65100);
assert.equal(deadlineAfterAnswer(65100, 20123, true), 70100);
assert.equal(deadlineAfterAnswer(70100, 20456, false), 70100);
assert.equal(deadlineAfterAnswer(70100, 70099, true), 75100);
assert.equal(deadlineAfterAnswer(75100, 75100, true), null);
assert.equal(deadlineAfterAnswer(75100, 75101, false), null);
assert.equal(phaseIndex(9), 3);
assert.equal(phaseIndex(14), 2);
const scored = scoreAnswer(initialScore, true);
assert.deepEqual(scoreAnswer(scored, false), { total: 2, correct: 1, streak: 0, longest: 1, score: 100 });

// 上局覆盖整个首档后仍能开局；同局题库耗尽后相邻两题不同。
const track = trackFor(stages[0], '一年级', '上册');
const deck = createDeck(stages[0], [], track);
const previous = [...new Set(Array.from({ length: 100 }, () => deck.draw(0).prompt))];
assert.notEqual(createDeck(stages[0], previous, track).draw(0).prompt, previous[0]);
// 五四制六年级使用小学数学知识点，仍归入初中榜。
const transition = createDeck(stages[3], [], trackFor(stages[3], '六年级', '上册', true));
assert.equal(transition.draw(1).subjectCode, 'math3');
console.log('已验证菁优网数学叶节点数', covered.size);
console.log('通过连对升档、连错降档、积分连击、9 个年级上下册、5 档难度、' + count + ' 次抽题、算式验算、加时及跨局避重校验。');
