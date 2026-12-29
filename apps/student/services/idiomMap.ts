// 每章共用一条连续坐标轴，路牌编号和关号均从 0 起算。
export const chapterSize=100;
export const chapterNames=[
  '稻香村','望月桥','翠竹林','麦浪庄','归帆渡',
  '听泉书院','桃花坞','映月楼','青云岭','春柳村',
  '烟波湖','松风谷','向阳坡','星河湾','白鹤峰',
  '风车镇','千灯桥','云隐山','朝霞村','揽月阁',
] as const;
export const journeyLimit=chapterNames.length*chapterSize;
export const mapsPerPage=8;
export const mapPageCount=Math.ceil(chapterNames.length/mapsPerPage);
export const mapPageAt=(chapter:number)=>Math.floor(chapter/mapsPerPage);
export const chapterAt=(i:number)=>Math.floor(i/chapterSize);
export const journeyNext=(passed:number)=>Math.min(passed,journeyLimit-1);

// 只在实际首次完成章节末关时提示，不根据加载的存档或演示跳转反推。
export function unlockedChapter(level:number,passedBefore:number){
  const target=level+1;
  if(level!==passedBefore || target>=journeyLimit || target%chapterSize!==0)return null;
  return chapterAt(target);
}

// 解锁到第 N 关表示前 N-1 关已通过，第 N 关仍可挑战。
export function demoPassedCount(input:string){
  const value=input.trim();
  const target=Number(value);
  return /^\d+$/.test(value) && target>=1 && target<=journeyLimit ? target-1 : null;
}

// 切换地图时定位到该地图能挑战的最远关卡，尚未解锁时不切换。
export function chapterDestination(chapter:number,passed:number){
  const first=chapter*chapterSize;
  const next=journeyNext(passed);
  return first>next ? null : Math.min(next,first+chapterSize-1);
}

const spacing=177;
export const stripWidth=1780;
export const mapWidth=stripWidth*10;
export const postX=(i:number)=>135+i%chapterSize*spacing;
export const footX=(i:number)=>postX(i)-77;
export const cameraX=(x:number,width:number)=>Math.max(0,Math.min(mapWidth-width,x-width*.44));

// 将滚动终点限制在本章最远可挑战的位置。已通关的章节保留整章回看。
export function unlockedWidth(chapter:number,passed:number,viewport:number){
  const last=Math.min(journeyNext(passed),(chapter+1)*chapterSize-1);
  if(last<chapter*chapterSize)return viewport;
  return viewport+cameraX(footX(last),viewport);
}

// 两侧各预留四个路牌。基础画面在地图底层平铺，补景只挂载视野附近的奇数段。
export function routeWindow(left:number,width:number,level:number){
  const center=postX(level);
  const first=Math.max(0,Math.floor((left-postX(0))/spacing)-4);
  const end=Math.min(chapterSize,Math.ceil((left+width-postX(0))/spacing)+5);
  const from=Math.max(0,Math.floor((left-spacing*4)/stripWidth));
  const to=Math.min(Math.ceil(mapWidth/stripWidth)-1,Math.floor((left+width+spacing*4)/stripWidth));
  return {first,end,from,to,away:center<left+32 || center>left+width-32};
}
