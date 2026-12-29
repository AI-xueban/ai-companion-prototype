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
assert.notEqual(trackFor(primary), trackFor(junior));
assert.equal(trackFor(defaultStage('一年级')), trackFor(defaultStage('六年级')));
assert.equal(trackFor(defaultStage('六年级', '五四制')), trackFor(defaultStage('九年级')));
for (const level of [0, 1, 2, 3, 4]) {
  assert.deepEqual(resumeDifficulty(level), { ...initialDifficulty, level });
}
for (const bad of [-1, 5, 1.5, NaN, null, {}, { level: 7 }]) assert.deepEqual(resumeDifficulty(bad), initialDifficulty);
assert.deepEqual(resumeDifficulty({ level: 0, promotionPending: true }), initialDifficulty);
for (const [level, threshold] of [5, 5, 6, 6].entries()) {
  const promoted = nextDifficulty({ ...initialDifficulty, level, rightRun: threshold - 1 }, true);
  assert.deepEqual(promoted, { ...initialDifficulty, level: level + 1, promotionPending: true });
  // 即使未作答连续重开，第一次判错仍应退一档。
  const pending = resumeDifficulty(JSON.parse(JSON.stringify(resumeDifficulty(promoted))));
  const back = nextDifficulty(pending, false);
  assert.deepEqual(back, resumeDifficulty(level));
  assert.equal(nextDifficulty(back, false).level, level);
  const passed = nextDifficulty(pending, true);
  assert.equal(passed.promotionPending, false);
  assert.equal(passed.rightRun, level === 3 ? 0 : 1);
  const restarted = resumeDifficulty(passed);
  assert.deepEqual(restarted, resumeDifficulty(level + 1));
  const firstMiss = nextDifficulty(restarted, false);
  assert.equal(firstMiss.level, level + 1);
  assert.deepEqual(nextDifficulty(firstMiss, false), resumeDifficulty(level));
}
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
const afterTwoErrors = checkProgress('+'.repeat(22) + '--', [...climb, 4,4]);
assert.deepEqual(afterTwoErrors, { total: 24, correct: 22, streak: 0, longest: 22, score: 310 });
assert.deepEqual(nextDifficulty({ ...initialDifficulty, level: 2, rightRun: 5 }, false),
  { ...initialDifficulty, level: 2, wrongRun: 1 });
checkProgress('++++-+++++', [1,1,1,1,1, 1,1,1,1,2]);
checkProgress('+++++-+++++', [1,1,1,1,2, 1, 1,1,1,1,2]);
checkProgress('++++++-+--', [1,1,1,1,2,2,2,2,2,1]);
checkProgress('+'.repeat(22) + '++++++', [...climb, 5,5,5,5,5,5]);
const decline = checkProgress('+'.repeat(22) + '-'.repeat(10), [...climb, 4,4, 3,3, 2,2, 1,1, 1,1]);
assert.deepEqual(decline, { total: 32, correct: 22, streak: 0, longest: 22, score: 310 });
assert.equal(questionKey('7 × 8'), questionKey('8 × 7'));
assert.equal(questionKey('6 + 9'), questionKey('9 + 6'));
assert.notEqual(questionKey('9 − 6'), questionKey('6 − 9'));

function leaves(nodes) {
  return nodes.flatMap(n => n.children.length ? leaves(n.children) : [[n.id, n.name]]);
}
const pointTrees = { math3: new Map(leaves(primaryMath)), math: new Map(leaves(juniorMath)) };
const openingIds = {
  primary: [['121211f','121211k','121211l'], ['1212131'], ['121215d'], ['121218d'], ['121241']],
  junior: [['2211a'], ['2211c'], ['22122'], ['2211g'], ['2212c']],
};
function checkOpening(stage, level, item) {
  assert(item.opener && openingIds[stage.id][level].includes(item.pointId), item.prompt);
  if (stage === primary && level === 4) assert(/ × (20|30|50)%$/.test(item.prompt));
  if (stage === junior && level === 2) assert(/^√\d+ × \d$/.test(item.prompt));
  if (stage === junior && level === 3) assert(/^\|.*\| × \d$/.test(item.prompt));
  if (stage === junior && level === 4) assert(/^\(√\d+ \+ \d\)²$/.test(item.prompt));
}
const covered = new Set();
let count = 0;
const cases = [...'一二三四五六七八九'].flatMap(n => ['六三制', '五四制'].map(system => [n + '年级', system]));
for (const [grade, system] of cases) {
  const stage = defaultStage(grade, system);
  const track = trackFor(stage);
  assert.equal(track.tiers.length, 5);
  assert.equal(calculate(track.example[0]), +track.example[1]);
  for (const level of track.tiers.keys()) {
    const deck = createDeck(stage);
    const unique = new Set();
    let last = '';
    for (let i = 0; i < 300; i++) {
      const item = deck.draw(level);
      if (!i) checkOpening(stage, level, item);
      const { prompt, answer, pointId, pointName, subjectCode } = item;
      assert.equal(subjectCode, stage.id === 'junior' ? 'math' : 'math3');
      assert(pointName && pointTrees[subjectCode].get(pointId) === pointName);
      assert.match(pointId, subjectCode === 'math' ? /^221/ : /^1212/);
      covered.add(pointId);
      if (stage === junior && level === 0) assert.equal(pointId, prompt.includes(' + ') ? '22119' : '2211a');
      if (stage === junior && level === 1) assert(['2211c', '2211d', '22115'].includes(pointId));
      const key = questionKey(prompt);
      assert.notEqual(key, last);
      last = key;
      unique.add(key);
      assert.match(answer, /^(0|[1-9]\d{0,2})$/);
      assert(Math.abs(calculate(prompt) - Number(answer)) < 1e-8, prompt + ' = ' + answer);
      assert(!/(^| )1 [×÷]|[×÷] 1( |$)/.test(prompt), prompt);
      if (stage === primary) {
        if (level < 2) {
          assert(!/[×÷]/.test(prompt));
          assert(+answer <= (level === 0 ? 20 : 100));
        }
        if (level === 0) assert(/^\d+ [−+] \d+$/.test(prompt));
        if (level === 2) assert(/[×÷]/.test(prompt) || pointId === '1212143');
        if (level === 3) assert(!/[%/]/.test(prompt));
        if (level === 4) assert(/[.%/]/.test(prompt));
      }
      if (level === 4 && stage.id === 'junior') assert(/[√²×]/.test(prompt));
      count++;
    }
    assert(unique.size >= 20, [grade, system, level, unique.size].join(' '));
  }
  const first = createDeck(stage);
  // 在各档往返，降档后仍优先抽取未出现的题。
  const path = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
  const sample = deck => Array.from({length: 45}, (_, i) => {
    const level = path[i % path.length];
    const item = deck.draw(level);
    if (!i || level !== path[(i - 1) % path.length]) checkOpening(stage, level, item);
    return questionKey(item.prompt);
  });
  const previous = sample(first);
  assert.equal(new Set(previous).size, previous.length, grade + system);
  const replay = createDeck(stage, first.history());
  const next = sample(replay);
  assert.equal(new Set([...previous, ...next]).size, 90, grade + system);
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
const deck = createDeck(primary);
const previous = [...new Set(Array.from({ length: 300 }, () => deck.draw(0).prompt))];
assert.notEqual(createDeck(primary, previous).draw(0).prompt, previous[0]);
assert.equal(createDeck(defaultStage('六年级', '五四制')).draw(0).subjectCode, 'math');
console.log('已验证菁优网数学叶节点数', covered.size);
console.log('通过基础首题、跨局升档首错回退、连对升档、连错降档、积分连击、9 个年级两种学制、学段共用五档、' + count + ' 次抽题、算式验算、加时及跨局避重校验。');
