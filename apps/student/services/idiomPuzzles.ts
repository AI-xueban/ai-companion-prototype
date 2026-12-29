import levels from '../data/idiomLevels.json' with { type: 'json' };
import definitions from '../data/idiomBank.json' with { type: 'json' };

export const bank: Readonly<Record<string,string>> = definitions;
type Triple<T> = [T, T, T];
export type Puzzle = {
  words: Triple<string>;
  crosses: [number, number, number, number]; // 支词一、主词交点一、主词交点二、支词二
  axis: 'horizontal' | 'vertical';
  blanks: number[]; // 依成语顺序逐字编号，共用格只编号一次，从 0 开始
};

export const levelCount=levels.length;
function rowAt(index:number) {
  const row=levels[index];
  if (!row || row.id!==index+1 || !row.words || row.words.length!==12 ||
      ![0,1,2].includes(row.mode) || !row.cards || !row.blanks ||
      row.blanks.length!==[4,9,12][row.mode] || row.cards.length!==row.blanks.length+row.extras?.length ||
      row.crosses?.length!==4 || (row.axis!=='horizontal' && row.axis!=='vertical')) {
    throw new Error('第 '+(index+1)+' 关题库配置不完整');
  }
  return row;
}
export const modeAt=(index:number)=>rowAt(index).mode;
export function wordsAt(index:number):Triple<string>{
  const {words}=rowAt(index);
  return [words.slice(0,4),words.slice(4,8),words.slice(8)];
}
export const groupAt=(index:number)=>wordsAt(index).map(word=>[word,bank[word]]);

// 关卡号对应表中唯一一行。字卡已包含全部干扰字，按 K 列原顺序展示。
export function stageAt(level:number){
  const {mode,axis,crosses,blanks,cards}=rowAt(level);
  const words=wordsAt(level);
  if(words.some(word=>!bank[word]))throw new Error('第 '+(level+1)+' 关缺少成语释义');
  const [i,j,k,l]=crosses;
  const plan:Puzzle={words,axis:axis==='horizontal'?'horizontal':'vertical',crosses:[i,j,k,l],blanks:[...blanks]};
  return {plan,mode,cards:Array.from(cards)};
}

export function makeBoard(plan:Puzzle,mode:number) {
  const [i,j,k,l] = plan.crosses;
  const hard = mode===2;
  const order = [0,1,2];
  const horizontal = !hard && plan.axis==='horizontal';
  const coords:number[][] = [];
  const letters:string[] = [];
  const paths = order.map((wordId,row)=>Array.from(plan.words[wordId],(char,at)=>{
    // 先按一竖两横放置，再整体转置。两个方向始终正读，不反转字序。
    const x = hard ? at : row===1 ? 0 : at-(row===0?i:l);
    const y = hard ? row : row===1 ? at : row===0 ? j : k;
    const existing = coords.findIndex(([cx,cy])=>cx===x && cy===y);
    if (existing>=0) return existing;
    coords.push([x,y]);
    letters.push(char);
    return letters.length-1;
  }));
  const left = Math.min(...coords.map(([x])=>x));
  const cells = coords.map(([x,y])=>horizontal?[y+1,x-left+1]:[x-left+1,y+1]);
  const blanks = plan.blanks;
  return {answer:letters.join(''),coords:cells,paths,blanks,order};
}

// 交点属于两条成语，选中格与当前成语要一起保留，避免高亮和释义跳到另一条。
export function selectBlank(paths:number[][],cell:number,currentRow?:number) {
  const row=currentRow!==undefined && paths[currentRow].includes(cell)
    ? currentRow : paths.findIndex(path=>path.includes(cell));
  return {cell,row};
}

export function nextBlank(paths:number[][],remaining:number[],current:{cell:number;row:number}) {
  const {cell,row}=current;
  const path=paths[row];
  const open=(id:number)=>remaining.includes(id);
  // 按读字顺序往后填，再补本条前面漏掉的字。交点的格号不一定按读字顺序排列。
  const next=path.slice(path.indexOf(cell)+1).find(open) ?? path.find(open);
  if(next!==undefined)return {cell:next,row};
  for(const [wordIndex,word] of paths.entries()){
    const first=word.find(open);
    if(first!==undefined)return {cell:first,row:wordIndex};
  }
  return null;
}

export type Progress = {wins:number[]; pendingWin?:number; daily:number[]; solvedDailyKey?:string; music:boolean; previousBest:number};

export function readProgress(read:(key:string)=>string|null, key:string, player:string):Progress {
  function load(id:string) {
    try { return JSON.parse(read(id) ?? 'null'); } catch { return null; }
  }
  function clean(values:unknown,limit=Infinity):number[] {
    return Array.isArray(values) ? [...new Set<number>(values.filter(n=>Number.isSafeInteger(n) && n>=0 && n<limit))] : [];
  }
  const saved=load(key);
  if (Array.isArray(saved?.wins)) {
    const passed=new Set(clean(saved.wins,levelCount));
    const wins:number[]=[];
    while (passed.has(wins.length)) wins.push(wins.length);
    const progress:Progress={wins,daily:clean(saved.daily),music:saved.music!==false,previousBest:saved.previousBest||0};
    // 只允许补存下一关，忽略重复、越界或跨关记录。
    if(saved.pendingWin===wins.length && wins.length<levelCount)progress.pendingWin=wins.length;
    if(typeof saved.solvedDailyKey==='string')progress.solvedDailyKey=saved.solvedDailyKey;
    return progress;
  }
  // 保留旧档中的历史字段，不展示旧成绩，也不计入统一排行榜。
  const old=load('idioms.v1.'+player);
  const daily=new Set<number>();
  let previousBest=0, music=true;
  for(const n of '一二三四五六七八九') {
    const year=n+'年级';
    const legacy=load('idioms.v2.'+player+'.'+year);
    const entries=Array.isArray(old) ? old.filter(x=>typeof x==='string' && x.startsWith(year+'/')).map(x=>Number(x.split('/')[2])) : [];
    previousBest=Math.max(previousBest,clean(entries,levelCount).length,clean(legacy?.wins,levelCount).length);
    for(const i of clean(legacy?.daily)) daily.add(i);
    if(legacy?.music===false) music=false;
  }
  return {wins:[], daily:[...daily], music, previousBest};
}
