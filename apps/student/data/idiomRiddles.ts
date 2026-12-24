import definitions from './idiomBank.json' with { type: 'json' };

// 下标沿用历史收藏 ID，只在末尾追加已配图的题。干扰字取自出图清单 I～L 列。
type Riddle = [word:string, meaning:string, extra:string, picture:number|string];
function riddle(word:keyof typeof definitions,extra:string,picture:number|string):Riddle {
  return [word,definitions[word],extra,picture];
}
export const riddles:readonly Riddle[] = [
  riddle('守株待兔','桩等羊追',0),
  riddle('井底之蛙','下青虫天',1),
  riddle('对牛弹琴','吹笛鼓曲',2),
  riddle('画蛇添足','笔加脚描',3),
  riddle('掩耳盗铃','眼偷钟听',4),
  riddle('瞎子摸象','人看牛鼻',5),
  riddle('水中捞月','里捉星影',6),
  riddle('狐假虎威','借狮势王',7),
  riddle('亡羊补牢','牛修圈门',8),
  riddle('山清水秀','河峰绿丽',new URL('../assets/idiom-garden-courtyard.png',import.meta.url).href),
  riddle('花红柳绿','草黄青枝',new URL('../assets/idiom-countryside.png',import.meta.url).href),
];

// 同一日期和题目可重现同一排列，不依赖页面打开次数。
function shuffled<T>(items:readonly T[],seed:number) {
  const list=[...items];
  let state=seed>>>0;
  for(let i=list.length-1;i>0;i--){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    const j=Math.floor((state/4294967296)*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function roundOrder(round:number){
  return shuffled(riddles.map((_,i)=>i),Math.imul(round+1,2654435761));
}
export function dailyPuzzle(now=new Date()) {
  const date=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
  const days=(date-Date.UTC(2026,11,21))/86400000;
  const size=riddles.length,round=Math.floor(days/size);
  const order=roundOrder(round);
  if(size>2 && order[0]===roundOrder(round-1)[size-1]){
    [order[0],order[1]]=[order[1],order[0]];
  }
  const index=order[days-round*size];
  return {index,key:date+'-'+index};
}

export function dailyCards(answer:string,extra:string,key:string){
  const seed=Array.from(key+answer).reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),0);
  return shuffled(Array.from(answer+extra),seed);
}
export function matchesDailyCard(answer:string,cards:string[],used:number[],index:number){
  return !used.includes(index) && used.length<answer.length && cards[index]===answer[used.length];
}

export function collectedRiddles(daily:number[]) {
  return daily.filter(id=>riddles[id]).reverse();
}
