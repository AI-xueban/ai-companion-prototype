import assert from 'node:assert/strict';
import primaryMath from '../data/learning-books/point-trees/math3.json' with { type: 'json' };
import juniorMath from '../data/learning-books/point-trees/math.json' with { type: 'json' };
import { defaultStage, stages, createDeck, initialDifficulty, resumeDifficulty, nextDifficulty, questionKey, trackFor, deadlineAfterAnswer, phaseIndex, scoreAnswer, initialScore, multiplier, points } from '../data/speedMath.ts';
import { getSpeedMathBoard, readStageRecord, updateRecord } from '../data/speedMathLeaderboard.ts';

const empty = { score: 0, bestStreak: 0 };
const prior = { score: 460, bestStreak: 0 };
const broken = [...'+++++-'].reduce((round, item) => scoreAnswer(round, item === '+'), initialScore);
assert.equal(broken.score, 52);
assert.equal(scoreAnswer(broken, true).score, 62);
for (const [count, factor, gain] of [
  [1, 1, 10], [4, 1, 10], [5, 1.2, 12], [9, 1.2, 12],
  [10, 1.5, 15], [19, 1.5, 15], [20, 2, 20], [21, 2, 20],
]) {
  assert.equal(multiplier(count), factor);
  assert.equal(points(count), gain);
}
const saved = updateRecord(prior, broken);
assert.deepEqual(saved, { score: 460, bestStreak: 5 });
assert.deepEqual(updateRecord(saved, { ...initialScore, score: 480, longest: 4 }), { score: 480, bestStreak: 5 });
for (const stage of stages) {
  const board = (record, metric) => getSpeedMathBoard(stage, '林小雨', record, metric);
  assert.equal(board(prior, 'bestStreak').mine, undefined);
  assert.equal(board(prior, 'score').mine.value, 460);
  for (const metric of ['bestStreak', 'score']) {
    const { rows, mine } = board(empty, metric);
    assert.equal(mine, undefined);
    assert.equal(rows.length, 50);
    assert.ok(rows.every((row, i) => row.rank === i + 1 && (!i || rows[i - 1].value >= row.value)));
    const atCutoff = board({ ...empty, [metric]: rows[49].value }, metric);
    assert.ok(atCutoff.mine.rank > 50);
    assert.ok(!atCutoff.rows.some(row => row.me));
    const top = board({ ...empty, [metric]: rows[0].value + 1 }, metric);
    assert.equal(top.mine.rank, 1);
    assert.equal(top.rows.filter(row => row.me).length, 1);
    assert.equal(top.rows.length, 50);
  }
}
console.log('速算小学和初中积分榜、独立纪录、零分、同分边界、本人名次通过。');

const [primary, junior] = stages;
assert.deepEqual(stages.map(item => item.name), ['小学', '初中']);
for (const [i, grade] of [...'一二三四五六七八九'].entries()) {
  assert.equal(defaultStage(grade + '年级'), i < 6 ? primary : junior);
  assert.equal(defaultStage(grade + '年级', '五四制'), i < 5 ? primary : junior);
}
assert.equal(defaultStage('初二'), junior);
assert.equal(defaultStage(''), primary);
assert.equal(trackFor(primary, '八年级'), trackFor(primary, '六年级'));
assert.equal(trackFor(primary, '八年级', '上册', '五四制'), trackFor(primary, '五年级'));
assert.equal(trackFor(junior, '四年级'), trackFor(junior, '七年级'));
assert.equal(trackFor(junior, '四年级', '下册', '五四制'), trackFor(primary, '六年级'));
for (const level of [0, 1, 2, 3, 4]) {
  assert.deepEqual(resumeDifficulty(level), { level, rightRun: 0, wrongRun: 0 });
}
for (const bad of [-1, 5, 1.5, NaN]) assert.deepEqual(resumeDifficulty(bad), initialDifficulty);
const promoted = nextDifficulty({ level: 1, rightRun: 4, wrongRun: 0 }, true);
const demoted = nextDifficulty({ level: 3, rightRun: 0, wrongRun: 1 }, false);
for (const end of [promoted, demoted]) assert.deepEqual(resumeDifficulty(end.level), { level: 2, rightRun: 0, wrongRun: 0 });
const oldRecords = new Map([
  ['points:primary:甲', 70], ['points:lower:甲', 90], ['middle:甲', 1300],
  ['streak:upper:甲', 7], ['points:junior:甲', 160], ['points:primary:乙', 200],
]);
const read = key => oldRecords.get(key) ?? 0;
assert.deepEqual(readStageRecord(primary, '甲', read), { score: 130, bestStreak: 7 });
assert.deepEqual(readStageRecord(junior, '甲', read), { score: 160, bestStreak: 0 });
assert.deepEqual(readStageRecord(primary, '乙', read), { score: 200, bestStreak: 0 });

// 同一学生通过修改年级往返跨学段，首次使用空记录，返回时恢复各自成绩。
const byGrade = grade => readStageRecord(defaultStage(grade), '乙', read);
assert.deepEqual(byGrade('六年级'), { score: 200, bestStreak: 0 });
assert.deepEqual(byGrade('七年级'), empty);
oldRecords.set('points:junior:乙', 52);
oldRecords.set('streak:junior:乙', 5);
assert.deepEqual(byGrade('六年级'), { score: 200, bestStreak: 0 });
assert.deepEqual(byGrade('七年级'), { score: 52, bestStreak: 5 });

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
const climb = [1,1,1,1,2, 2,2,2,2,3, 3,3,3,3,3,4, 4,4,4,4,4,5];
const perfect = checkProgress('+'.repeat(22), climb);
assert.equal(perfect.streak, 22);
assert.equal(perfect.score, 310);
const afterTwoErrors = checkProgress('+'.repeat(22) + '--', [...climb, 5,4]);
assert.deepEqual(afterTwoErrors, { total: 24, correct: 22, streak: 0, longest: 22, score: 310 });
assert.deepEqual(nextDifficulty({ level: 2, rightRun: 5, wrongRun: 0 }, false),
  { level: 2, rightRun: 0, wrongRun: 1 });
checkProgress('++++-+++++', [1,1,1,1,1, 1,1,1,1,2]);
checkProgress('+++++-+-+--+++++', [1,1,1,1,2, 2,2,2,2,2,1, 1,1,1,1,2]);
checkProgress('+'.repeat(22) + '++++++', [...climb, 5,5,5,5,5,5]);
const decline = checkProgress('+'.repeat(22) + '-'.repeat(10), [...climb, 5,4, 4,3, 3,2, 2,1, 1,1]);
assert.deepEqual(decline, { total: 32, correct: 22, streak: 0, longest: 22, score: 310 });
assert.equal(questionKey('7 × 8'), questionKey('8 × 7'));
assert.equal(questionKey('6 + 9'), questionKey('9 + 6'));
assert.notEqual(questionKey('9 − 6'), questionKey('6 − 9'));
assert.equal(trackFor(junior, '六年级', '上册', '五四制').range, trackFor(primary, '六年级').range);

function leaves(nodes) {
  return nodes.flatMap(n => n.children.length ? leaves(n.children) : [[n.id, n.name]]);
}
const pointTrees = { math3: new Map(leaves(primaryMath)), math: new Map(leaves(juniorMath)) };
const covered = new Set();
let count = 0;
const cases = [...'一二三四五六七八九'].flatMap(n => ['上册', '下册'].map(t => [n + '年级', t]));
for (const [grade, term] of cases) {
  const stage = defaultStage(grade);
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
assert.equal(deadlineAfterAnswer(60000, 18000, true), 62000); // 余 42 秒，答对后余 44 秒
assert.equal(deadlineAfterAnswer(60000, 1000, true), 61000); // 余 59 秒，回满后不累积
assert.equal(deadlineAfterAnswer(65100, 20123, true), 67100);
assert.equal(deadlineAfterAnswer(67100, 20456, false), 67100);
assert.equal(deadlineAfterAnswer(67100, 67099, true), 69100);
assert.equal(deadlineAfterAnswer(69100, 69100, true), null);
assert.equal(deadlineAfterAnswer(69100, 69101, false), null);
assert.equal(phaseIndex(9), 3);
assert.equal(phaseIndex(14), 2);
const scored = scoreAnswer(initialScore, true);
assert.deepEqual(scoreAnswer(scored, false), { total: 2, correct: 1, streak: 0, longest: 1, score: 10 });

// 上局覆盖整个首档后仍能开局；同局题库耗尽后相邻两题不同。
const track = trackFor(stages[0], '一年级', '上册');
const deck = createDeck(stages[0], [], track);
const previous = [...new Set(Array.from({ length: 100 }, () => deck.draw(0).prompt))];
assert.notEqual(createDeck(stages[0], previous, track).draw(0).prompt, previous[0]);
// 五四制六年级使用小学数学知识点，仍归入初中榜。
const transition = createDeck(junior, [], trackFor(junior, '六年级', '上册', '五四制'));
assert.equal(transition.draw(1).subjectCode, 'math3');
console.log('已验证菁优网数学叶节点数', covered.size);
console.log('通过连对升档、连错降档、积分连击、9 个年级上下册、5 档难度、' + count + ' 次抽题、算式验算、加时及跨局避重校验。');
