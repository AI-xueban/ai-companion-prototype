// 下标对应历史收藏 ID，只在末尾追加。原有题目用拼图中的格号，新题可独立配图。
type Riddle = [word:string, meaning:string, extra:string, picture:number|string];
export const riddles:readonly Riddle[] = [
  ['守株待兔','农夫等着兔子再撞上树桩。比喻不主动努力，心存侥幸。','林木山门',0],
  ['井底之蛙','青蛙从井里看天，只见一小片。比喻见识狭窄的人。','河上中鱼',1],
  ['对牛弹琴','给牛弹琴，牛却只顾吃草。比喻说话不看对象。','马吹竹笛',2],
  ['画蛇添足','给画好的蛇添上脚，反而输了比赛。比喻多此一举。','龙点睛笔',3],
  ['掩耳盗铃','偷铃人捂住自己的耳朵，以为别人也听不见。比喻自欺欺人。','听音钟鼓',4],
  ['盲人摸象','大家摸到的部位不同，对大象的描述也不同。比喻以偏概全。','看大耳鼻',5],
  ['水中捞月','水里的月亮只是倒影。比喻白费力气，做不到想做的事。','海底日星',6],
  ['狐假虎威','狐狸走在老虎前面，借老虎的威势吓跑百兽。比喻倚仗别人的势力欺负人。','山王借势',7],
  ['亡羊补牢','丢了羊就赶紧修好羊圈。比喻出了问题及时补救，避免再受损失。','破修门牛',8],
  ['山清水秀','青山秀丽，流水清澈。形容自然风景优美。','林泉云月',new URL('../assets/idiom-garden-courtyard.png',import.meta.url).href],
  ['花红柳绿','红花盛开，柳树吐绿。形容春天的景色明媚动人。','春明树叶',new URL('../assets/idiom-countryside.png',import.meta.url).href],
];

// 按本地日历换题，以原型首日为起点，扩充题库时保持首轮题序。
export function dailyPuzzle(now=new Date()) {
  const date=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
  const days=(date-Date.UTC(2026,11,21))/86400000;
  const index=((days%riddles.length)+riddles.length)%riddles.length;
  // 收藏按成语去重，答题状态只对当天这道题生效。
  return {index,key:date+'-'+index};
}

export function collectedRiddles(daily:number[]) {
  return daily.filter(id=>riddles[id]).reverse();
}
