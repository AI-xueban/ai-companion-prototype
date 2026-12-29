import assert from 'node:assert/strict';
import { getIdiomLeaderboard } from '../data/idiomLeaderboard.ts';
import { collectedRiddles, dailyPuzzle, dailyCards, matchesDailyCard, riddles } from '../data/idiomRiddles.ts';
import levels from '../data/idiomLevels.json' with { type: 'json' };
import { bank, modeAt, stageAt, wordsAt, levelCount, makeBoard, selectBlank, nextBlank, readProgress } from '../services/idiomPuzzles.ts';

import { chapterNames, mapsPerPage, mapPageCount, mapPageAt, unlockedChapter, demoPassedCount, chapterAt, chapterDestination, chapterSize, journeyLimit, journeyNext, unlockedWidth, mapWidth, stripWidth, cameraX, footX, postX, routeWindow } from '../services/idiomMap.ts';

for(let i=0;i<journeyLimit;i++){
  assert.equal(unlockedChapter(i,i),(i+1)%100===0 && i<1999?(i+1)/100:null);
  assert.equal(unlockedChapter(i,i+1),null);
  assert.equal(unlockedChapter(i,journeyLimit),null);
}
console.log('通过：全部 19 次跨章解锁，普通关、重玩和末关不触发。');
const words = Object.keys(bank);
assert.equal(words.length,6000);
for (const word of words) {
  assert.match(word,/^\p{Script=Han}{4}$/u);
  assert.ok(bank[word].trim().length>=4 && !bank[word].includes(word),word);
}
function verify(plan) {
  const [a,b,c] = plan.words;
  const [i,j,k,l] = plan.crosses;
  assert.ok(j<k && a[i]===b[j] && b[k]===c[l]);
  for (const mode of [0,1,2]) {
    const {coords,answer,paths,order} = makeBoard({...plan,blanks:[]},mode);
    assert.equal(new Set(coords.map(String)).size,mode===2?12:10);
    assert.equal(answer.length,coords.length);
    const across=mode!==2 && plan.axis==='horizontal';
    assert.ok(coords.every(([x,y])=>x>=1 && x<=(across?4:7) && y>=1 && y<=(across?7:4)));
    if (mode===2) assert.deepEqual(order,[0,1,2]);
    paths.forEach((path,row)=>{
      assert.equal(path.map(n=>answer[n]).join(''),plan.words[order[row]]);
      const vertical = mode!==2 && (row===1)!==across;
      for (let n=1;n<4;n++) {
        const [x,y]=coords[path[n-1]];
        assert.deepEqual(coords[path[n]],vertical?[x,y+1]:[x+1,y]);
      }
    });
    if (mode!==2) {
      assert.equal(paths[0][i],paths[1][j]);
      assert.equal(paths[2][l],paths[1][k]);
    }
  }
}

// 覆盖两种方向、六对主词字位和两个支词各四种字位。
for (const axis of ['horizontal','vertical']) for(let j=0;j<3;j++) for(let k=j+1;k<4;k++)
  for(let i=0;i<4;i++) for(let l=0;l<4;l++) {
    const spine='四面八方';
    const branch=(at,char,base)=>base.slice(0,at)+char+base.slice(at+1);
    verify({words:[branch(i,spine[j],'甲乙丙丁'),spine,branch(l,spine[k],'春夏秋冬')],crosses:[i,j,k,l],axis});
  }
const same={words:['九牛一毛','一心一意','百里挑一'],crosses:[2,0,2,3],axis:'horizontal'};
verify(same);
const adjacent={words:['乱七八糟','四面八方','方寸大乱'],crosses:[2,2,3,0],axis:'vertical'};
verify(adjacent);

assert.equal(levelCount,2000);
const all=Array.from({length:levelCount},(_,i)=>i);
assert.deepEqual(all.flatMap(wordsAt).sort(),words.sort());
const totals=[0,0,0];
let last=-1, run=0;
const history=new Map(), lastByMode=[[],[],[]];
let previousExtras=[];
const variants=new Set(words);
for(const i of all){
  const {plan,mode,cards}=stageAt(i);
  assert.deepEqual(stageAt(i),{plan,mode,cards});
  assert.equal(mode,modeAt(i));
  run=mode===last?run+1:1;
  assert.ok(run<=4,'连续同玩法超限，第 '+(i+1)+' 关');
  last=mode;
  const seen=totals[mode]++;
  const distractors=(mode===1?[200,400,600]:[120,240,360,480]).filter(n=>seen>=n).length;
  const {blanks,answer,paths}=makeBoard(plan,mode);
  assert.equal(blanks.length,[4,9,12][mode]);
  assert.deepEqual(blanks,[...new Set(blanks)].sort((a,b)=>a-b));
  assert.ok(blanks.every(id=>Number.isInteger(id)&&id>=0&&id<answer.length));
  assert.equal(answer.length,mode===2?12:10);
  if(mode!==2){
    const [u,v,w,x]=plan.crosses;
    assert.ok(v<w);
    assert.equal(paths[0][u],paths[1][v]);
    assert.equal(paths[1][w],paths[2][x]);
    assert.ok(blanks.includes(paths[1][v])&&blanks.includes(paths[1][w]));
    assert.deepEqual(paths.map(path=>path.filter(k=>blanks.includes(k)).length),mode===0?[2,2,2]:[3,4,4]);
  }
  paths.forEach((path,j)=>assert.equal(path.map(k=>answer[k]).join(''),plan.words[j]));
  // 从每条成语的任意一个空格开始，先按读字顺序补完本条，再按题序填其余成语。
  for(const [row,path] of paths.entries()){
    for(const cell of path.filter(id=>blanks.includes(id))){
      const from=path.indexOf(cell);
      const expected=[...new Set([...path.slice(from),...path.slice(0,from),...paths.flat()])]
        .filter(id=>blanks.includes(id));
      let selection=selectBlank(paths,cell,row);
      let remaining=blanks;
      for(const id of expected){
        assert.equal(selection.cell,id);
        assert.equal(selection.row,path.includes(id)?row:paths.findIndex(p=>p.includes(id)));
        remaining=remaining.filter(k=>k!==id);
        selection=nextBlank(paths,remaining,selection);
      }
      assert.equal(selection,null);
      assert.equal(remaining.length,0);
    }
  }
  const rest=cards.slice();
  for(const id of blanks){
    const at=rest.indexOf(answer[id]);
    assert.notEqual(at,-1);
    rest.splice(at,1);
  }
  assert.equal(rest.length,distractors);
  assert.equal(rest.length,new Set(rest).size);
  assert.deepEqual([...rest].sort(),[...levels[i].extras].sort());
  for(const char of rest){
    assert.ok(!answer.includes(char));
    assert.ok(i-(history.get(char)??-Infinity)>15);
    assert.ok(!previousExtras.includes(char)&&!lastByMode[mode].includes(char));
    for(const word of plan.words)for(let j=0;j<4;j++)
      assert.ok(!variants.has(word.slice(0,j)+char+word.slice(j+1)),word+' '+char);
    history.set(char,i);
  }
  if(rest.length)previousExtras=lastByMode[mode]=rest;
  assert.ok(cards.length<=16);
}
assert.deepEqual(totals,[652,784,564]);
assert.throws(()=>stageAt(2000),/第 2001 关/);
for(const [id,mode,order] of [[1,0,'上湖八四'],[2,0,'色口声十'],[3,0,'百千百万'],[5,1,'万无不云从能心力为'],[746,0,'双论可谷之古'],[2000,2,'持吉鬼哼蜉蚍蜮权俩撼哼伎观树唧唧']]){
  const stage=stageAt(id-1);
  assert.equal(stage.mode,mode);
  assert.equal(stage.cards.join(''),order);
  stage.cards.pop();
  assert.equal(stageAt(id-1).cards.join(''),order);
}
console.log('通过：固定关卡、字卡原序、分玩法递进、干扰字排除答案及跨关去重。',totals);
assert.equal(journeyLimit,levelCount);
const leaders=getIdiomLeaderboard('小满',0);
assert.equal(leaders.rows.length,50);
assert.equal(leaders.rows[0].score,journeyLimit);
assert.equal(leaders.mine.rank,0);
assert.ok(leaders.rows.every(row=>!row.me));
for(let passed=0;passed<=journeyLimit;passed++){
  const {rows,mine}=getIdiomLeaderboard('小满',passed);
  assert.equal(mine.score,passed);
  assert.equal(rows.length,50);
  assert.equal(rows.includes(mine),passed>leaders.rows[49].score);
  if(rows.includes(mine))assert.equal(mine.rank,1+rows.filter(row=>row.score>passed).length);
  for(const [i,row] of rows.entries()){
    if(i)assert.ok(row.score<=rows[i-1].score);
    assert.equal(row.rank,i&&row.score===rows[i-1].score?rows[i-1].rank:i+1);
  }
}
assert.deepEqual(getIdiomLeaderboard('小满',journeyLimit).rows.slice(0,3).map(row=>row.rank),[1,1,3]);
console.log('通过：闯关榜单最高 2000 关、前 50 条、同名、同分并列、榜外个人排名。');
assert.equal(new Set(chapterNames).size,20);
assert.equal(mapsPerPage,8);
assert.equal(mapPageCount,3);
const pages=Array.from({length:mapPageCount},(_,p)=>chapterNames.filter((_,i)=>mapPageAt(i)===p));
assert.deepEqual(pages.map(p=>p.length),[8,8,4]);
assert.deepEqual(pages.flat(),chapterNames);
assert.equal(chapterSize,100);
for(const input of ['', '0', '-1', '2001', '1e2', '3.5', '一百'])assert.equal(demoPassedCount(input),null);
for(let target=1;target<=journeyLimit;target++){
  const passed=demoPassedCount(String(target));
  assert.equal(passed,target-1);
  assert.equal(journeyNext(passed),target-1);
  assert.equal(chapterDestination(chapterAt(target-1),passed),target-1);
  assert.equal(chapterDestination(chapterAt(target-1)+1,passed),null);
}
console.log('通过：演示解锁 1–2000 关、跨图定位、越界及非整数输入。');
for(const [passed,targets] of [
  [0,[0,null,null]], [99,[99,null,null]], [100,[99,100,null]],
  [159,[99,159,null]], [199,[99,199,null]], [200,[99,199,200]],
  [300,[99,199,299,300,null]], [800,[99,199,299,399,499,599,699,799,800,null]]
]){
  assert.deepEqual(targets.map((_,chapter)=>chapterDestination(chapter,passed)),targets);
}
console.log('通过：锁定地图不可进入，100、200 关解锁，回看和切换定位正确。');
for(let i=0;i<journeyLimit;i++){
  assert.equal(journeyNext(i),i);
  assert.equal(chapterAt(i),Math.floor(i/100));
  if(i%chapterSize)assert.equal(postX(i)-postX(i-1),177);
  assert.equal(Math.floor(postX(i)/stripWidth),Math.floor(i%chapterSize/10));
  for(const width of [640,810,1024]){
    const left=cameraX(footX(i),width);
    assert.equal(unlockedWidth(chapterAt(i),i,width),width+left);
    if(i%chapterSize===0)assert.equal(left,0);
    if(chapterAt(i)>0)assert.equal(unlockedWidth(chapterAt(i)-1,i,width),mapWidth);
    if(i<journeyLimit-chapterSize)assert.equal(unlockedWidth(chapterAt(i)+1,i,width),width);
    const {first,end,away}=routeWindow(left,width,i);
    assert.ok(!away && first<=i%chapterSize && end>i%chapterSize);
    assert.ok(footX(i)>=left && postX(i)<=left+width);
  }
}
assert.equal(unlockedWidth(2,300,810),mapWidth);
assert.equal(unlockedWidth(0,12,810),810+cameraX(footX(12),810));
console.log('通过：滚动终点、已通关地图回看、未解锁章节不可滚动。');
assert.equal(journeyNext(300),300);
assert.equal(journeyNext(2000),1999);
for(const [passed,page] of [[799,0],[800,1],[1599,1],[1600,2],[2000,2]]){
  assert.equal(mapPageAt(chapterAt(journeyNext(passed))),page);
  for(let chapter=0;chapter<20;chapter++){
    const expected=chapter*100>passed?null:Math.min(passed,(chapter+1)*100-1);
    assert.equal(chapterDestination(chapter,passed),expected);
  }
}
for(let left=0;left<=mapWidth-810;left+=23){
  const {first,end,from,to}=routeWindow(left,810,0);
  assert.ok(first>=0 && end<=100 && end-first<=15);
  assert.ok(from*stripWidth<=left && (to+1)*stripWidth>=left+810);
  for(let i=0;i<100;i++)if(postX(i)>=left-40 && postX(i)<=left+850)assert.ok(first<=i&&i<end);
}
assert.ok(routeWindow(10000,810,0).away);
console.log('通过：20 章各 100 关连续滚动、可见路牌与拼接范围、跨章、末关及长存档上限。');
const key='idioms.v3.average';
const db=new Map();
const load=()=>readProgress(id=>db.get(id)??null,key,'李华');
assert.deepEqual(load(),{wins:[],daily:[],music:true,previousBest:0});
for (const year of '一二三四五六七八九') {
  db.set('idioms.v2.李华.'+year+'年级',JSON.stringify({wins:[0,1,2],daily:[1],music:false}));
}
db.set('idioms.v2.李华.七年级',JSON.stringify({wins:all.slice(0,15),daily:[2]}));
assert.deepEqual(load(),{wins:[],daily:[1,2],music:false,previousBest:15});
db.set(key,JSON.stringify({...load(),wins:[0,1,1,2,5,99]}));
db.set('idioms.v2.李华.一年级',JSON.stringify({wins:all}));
assert.deepEqual(load().wins,[0,1,2]);
for(const pendingWin of [2,3,4,-1,'3']){
  db.set(key,JSON.stringify({...load(),pendingWin}));
  assert.equal(load().pendingWin,pendingWin===3?3:undefined);
}
db.set(key,JSON.stringify({wins:[],pendingWin:0}));
assert.equal(load().pendingWin,0);
db.set(key,JSON.stringify({wins:all,pendingWin:all.length}));
assert.equal(load().pendingWin,undefined);
assert.deepEqual(readProgress(id=>db.get(id)??null,'idioms.v3.newbie','小明').wins,[]);
db.set(key,JSON.stringify({...load(),wins:all}));
assert.deepEqual(load().wins,all);
// 验证跨过旧的第九枚，存档保留后续新增 ID，印章册只列出已收集且有题面的成语。
assert.equal(new Set(riddles.map(([word])=>word)).size,riddles.length);
const dailyIds=riddles.map((_,i)=>dailyPuzzle(new Date(2026,11,21+i)).index);
assert.equal(new Set(dailyIds).size,riddles.length);
assert.ok(dailyIds.length>9);
for(let start=0;start<riddles.length*20;start+=riddles.length){
  const period=riddles.map((_,i)=>dailyPuzzle(new Date(2026,11,21+start+i)).index);
  assert.equal(new Set(period).size,riddles.length);
  assert.notEqual(period[0],dailyPuzzle(new Date(2026,11,20+start)).index);
}
for(const [word,meaning,extra] of riddles){
  assert.equal(meaning,bank[word]);
  assert.equal(new Set(extra).size,4);
  assert.ok([...extra].every(c=>!word.includes(c)));
  const cards=dailyCards(word,extra,'today');
  assert.deepEqual(cards,dailyCards(word,extra,'today'));
  assert.deepEqual([...cards].sort(),[...word+extra].sort());
}
const twice=dailyCards('百发百中','射万靶箭','today');
for(const first of [twice.indexOf('百'),twice.lastIndexOf('百')]){
  const used=[];
  assert.equal(matchesDailyCard('百发百中',twice,used,twice.indexOf('射')),false);
  for(const i of [first,twice.indexOf('发'),twice.findIndex((c,k)=>c==='百'&&k!==first),twice.indexOf('中')]){
    assert.ok(matchesDailyCard('百发百中',twice,used,i));
    used.push(i);
    assert.ok(!matchesDailyCard('百发百中',twice,used,i));
  }
}
const solved=dailyPuzzle(new Date(2026,11,23,8));
assert.equal(load().solvedDailyKey,undefined);
db.set(key,JSON.stringify({...load(),solvedDailyKey:solved.key}));
assert.equal(load().solvedDailyKey,dailyPuzzle(new Date(2026,11,23,23,59)).key);
assert.notEqual(load().solvedDailyKey,dailyPuzzle(new Date(2026,11,24)).key);
const repeat=dailyPuzzle(new Date(2026,11,23+riddles.length));
assert.ok(repeat.index>=0&&repeat.index<riddles.length);
assert.notEqual(repeat.key,load().solvedDailyKey);
assert.deepEqual(collectedRiddles([]),[]);
const future=riddles.length+15;
const savedDaily=[...dailyIds,9,0,-1,null,1.5,future];
const migrated=readProgress(id=>id.endsWith('.一年级')?JSON.stringify({daily:savedDaily}):null,key,'李华');
assert.deepEqual(migrated.daily,[...dailyIds,future]);
db.set(key,JSON.stringify({...load(),daily:savedDaily}));
assert.deepEqual(load().daily,migrated.daily);
assert.deepEqual(collectedRiddles(load().daily),[...dailyIds].reverse());
assert.deepEqual(collectedRiddles([1,2]),[2,1]);
console.log('通过：每日换题、空册、仅展示已收集成语、超过 9 枚的存档与迁移。');
console.log('通过：6000 个不同成语、2000 关逐格可解、192 种交叉排法、分题型干扰字、末页、重玩、旧档和满关进度。');
