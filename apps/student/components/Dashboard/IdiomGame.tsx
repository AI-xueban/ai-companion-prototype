import React, { useState } from 'react';
import { useWrongCard } from './useWrongCard';
import { useIdiomMusic } from './useIdiomMusic';
import { ArrowLeft, Volume2, VolumeX, CircleHelp, Lightbulb, RotateCcw, Trophy, ChevronRight, ChevronDown, X, LockKeyhole, Check, Home, Moon, Trees, ChevronLeft, Wheat, Sailboat, BookOpen, Flower2, Landmark, Mountain, Sprout, Waves, Leaf, Sun, Star, Bird, Wind, Lamp, Cloud, Sunrise, Castle } from 'lucide-react';
import './idiomGame.css';
import { IdiomRoute, landmark, chapters, sceneAt } from './IdiomRoute';
import { NetworkDialogPreview } from '../Demo/NetworkDialogPreview';
import { IdiomHome } from './IdiomHome';
import { getIdiomLeaderboard } from '../../data/idiomLeaderboard';
import { APP_CONFIG } from '../../config/appConfig';
import { unlockedChapter, demoPassedCount, journeyLimit, chapterAt, chapterSize, journeyNext, chapterDestination, mapPageAt, mapsPerPage, mapPageCount } from '../../services/idiomMap';
import { groupAt, modeAt, stageAt, makeBoard, selectBlank, nextBlank, readProgress, type Puzzle } from '../../services/idiomPuzzles';

type Screen = 'home' | 'levels' | 'board' | 'play';

export function IdiomGame({studentId,player,onClose}:{studentId:string;player:string;onClose:()=>void}) {
  const [screen,show]=useState<Screen>('home');
  const [level,setLevel]=useState(0);
  const [rules,setRules]=useState(false);
  const key='idioms.v3.'+studentId;
  const [progress,save]=useState(()=>readProgress(id=>localStorage.getItem(id),key,player));
  React.useEffect(()=>{
    try {localStorage.setItem(key,JSON.stringify(progress))} catch { /* 会话内保留 */ }
  },[progress,key]);
  const {daily,music,pendingWin}=progress;
  const [online,setOnline]=useState(()=>navigator.onLine);
  const [networkDialog,setNetworkDialog]=useState(!online);
  const restoreNetwork=React.useCallback(()=>{setOnline(true);setNetworkDialog(false)},[]);
  React.useEffect(()=>{
    const offline=()=>{setOnline(false);setNetworkDialog(true)};
    window.addEventListener('offline',offline);
    window.addEventListener('online',restoreNetwork);
    return ()=>{
      window.removeEventListener('offline',offline);
      window.removeEventListener('online',restoreNetwork);
    };
  },[restoreNetwork]);
  const savedCount=Math.min(progress.wins.length,journeyLimit);
  const [demoPassed,setDemoPassed]=useState<number|null>(null);
  const [routeVersion,setRouteVersion]=useState(0);
  const passedCount=demoPassed??savedCount;
  const [intro,setIntro]=useState(true);
  const boardOpen=screen==='board';
  const cover=screen==='home'||boardOpen;
  const playSound=useIdiomMusic(music,cover?'home':screen);
  const next=journeyNext(passedCount);
  const canPlay=(i:number)=>i>=0 && i<=next;
  const round=React.useMemo(()=>{
    if(screen!=='play')return null;
    try { return {...stageAt(level),group:groupAt(level)}; }
    catch (error) { console.error('第 '+(level+1)+' 关读取失败',error); return null; }
  },[screen,level]);
  const [unlocked,setUnlocked]=useState<number|null>(null);
  // 原型用联网状态模拟服务端确认。演示解锁与重玩不写入待保存记录。
  const awaitingWin=demoPassed===null && pendingWin===level;
  React.useEffect(()=>{
    if(!online || pendingWin===undefined)return;
    const chapter=unlockedChapter(pendingWin,savedCount);
    if(screen==='play' && awaitingWin && chapter!==null){
      setUnlocked(chapter);
      playSound('unlock');
    }
    save(prev=>{
      if(prev.pendingWin!==pendingWin || prev.wins.length!==pendingWin)return prev;
      const {pendingWin:confirmed,...rest}=prev;
      return {...rest,wins:[...rest.wins,confirmed]};
    });
  },[online,pendingWin,savedCount,screen,awaitingWin,playSound]);
  const home=()=>{
    setUnlocked(null);
    setDemoPassed(null);
    show('home');
  };
  const [continueTo,setContinueTo]=useState<number|null>(null);
  const play=React.useCallback((i:number)=>{
    if(!canPlay(i))return;
    if(demoPassed===null && i===pendingWin){setNetworkDialog(true);return}
    setContinueTo(null);
    setRules(false);
    setLevel(i);
    show('play');
  },[next,demoPassed,pendingWin]);
  const startJourney=()=>{
    setIntro(false);
    setLevel(next);
    setContinueTo(null);
    show('levels');
  };
  function applyDemo(passed:number|null){
    setDemoPassed(passed);
    setLevel(journeyNext(passed??savedCount));
    // 即使仍在同一张地图，也要取消行走并将视野移到目标路牌。
    setRouteVersion(v=>v+1);
  }
  function advance(){
    setUnlocked(null);
    setContinueTo(canPlay(level+1)?level+1:null);
    show('levels');
  }
  function finishLevel(){
    const chapter=unlockedChapter(level,passedCount);
    if(!online && demoPassed===null && level===passedCount){
      save(prev=>({...prev,pendingWin:level}));
      setNetworkDialog(true);
      playSound(chapter===null?'win':'fill');
      return;
    }
    // 每局只响一次。首次跨章用解锁音替代普通通关音，重玩只响普通音。
    playSound(chapter===null?'win':'unlock');
    if(level!==passedCount)return;
    setUnlocked(chapter);
    if(demoPassed!==null)setDemoPassed(demoPassed+1);
    else save({...progress,wins:[...progress.wins,level]});
  }
  const mapLevel=continueTo ?? level;
  const chapter=chapterAt(mapLevel);
  const [mapOpen,setMapOpen]=useState(false);
  const helpButton=React.useRef<HTMLButtonElement>(null);
  const mapButton=React.useRef<HTMLButtonElement>(null);
  React.useEffect(()=>{
    if(mapOpen)return ()=>mapButton.current?.focus({preventScroll:true});
  },[mapOpen]);
  React.useEffect(()=>{
    if(rules)return ()=>helpButton.current?.focus({preventScroll:true});
  },[rules]);
  return <>
  <section className={'idioms ig-'+(cover?'home':screen)+(intro?' ig-opening':'')} role="dialog" aria-label="成语闯关"
    style={cover?undefined:{'--scene':'url("'+(screen==='play'?sceneAt(mapLevel):chapters[chapter].image)+'")','--landmark':landmark(mapLevel)} as React.CSSProperties}>
    <header inert={boardOpen||mapOpen||rules||unlocked!==null}>
      <button aria-label={screen==='home'?'返回更多应用':screen==='play'?'返回选关':'返回主页'}
        onClick={screen==='home'?onClose:screen==='play'?()=>show('levels'):home}><ArrowLeft size={20}/></button>
      {screen==='levels'&&<button ref={mapButton} className="ir-map-trigger" disabled={continueTo!==null}
        aria-haspopup="dialog" aria-expanded={mapOpen} onClick={()=>setMapOpen(true)}>
        {chapters[chapter].name}<ChevronDown size={18} strokeWidth={3} aria-hidden/>
      </button>}
      {round&&<button ref={helpButton} className="ig-help" aria-haspopup="dialog" aria-expanded={rules} onClick={()=>setRules(true)}>
        <CircleHelp size={17}/>关卡规则
      </button>}
      {screen==='levels'&&APP_CONFIG.features.demoControls&&continueTo===null&&
        <DemoUnlock key={routeVersion} active={demoPassed!==null} target={next+1} apply={applyDemo}/>}
      <button className="ig-music" aria-label={music?'关闭背景音乐':'开启背景音乐'}
        title={music?'关闭背景音乐':'开启背景音乐'} aria-pressed={music}
        onClick={()=>save(prev=>({...prev,music:!music}))}>
        {music?<Volume2 size={21}/>:<VolumeX size={21}/>}
      </button>
    </header>
    {cover&&<IdiomHome intro={intro} boardOpen={boardOpen} daily={daily} solvedDailyKey={progress.solvedDailyKey}
      start={startJourney} board={()=>show('board')}
      solveDaily={(i,solvedDailyKey)=>save(prev=>({...prev,solvedDailyKey:solvedDailyKey??prev.solvedDailyKey,
        daily:prev.daily.includes(i)?prev.daily:[...prev.daily,i]}))}/>}
    {screen==='levels'&&<div className="ir-route" inert={mapOpen}>
      <IdiomRoute key={chapter+'-'+routeVersion} level={level} passedCount={passedCount} continueTo={continueTo}
        onPlay={play} onSelect={setLevel} canPlay={canPlay}/>
    </div>}
    {mapOpen&&<MapPicker chapter={chapter} passed={passedCount} dismiss={()=>setMapOpen(false)}
      onSelect={setLevel}/>}
    {cover&&<IdiomBoard open={boardOpen} player={player} passed={savedCount} dismiss={home}/>}
    {screen==='play'&&!round&&<div className="ig-game" style={{gridTemplateColumns:'1fr'}}>
      <article role="alert"><h2>第 {level+1} 关暂时无法加载</h2><p>请点左上角返回选关，已通关进度会保留。</p></article>
    </div>}
    {round&&<div style={{display:'contents'}} inert={rules||unlocked!==null}><Round key={level} {...round} level={level}
      finish={finishLevel} playSound={playSound}
      home={home} advance={awaitingWin?()=>setNetworkDialog(true):advance} pending={awaitingWin}/></div>}
    {rules&&round&&<RoundRules hard={round.mode===2} dismiss={()=>setRules(false)}/>}
    {unlocked!==null&&<ChapterUnlocked chapter={unlocked} advance={advance} home={home} dismiss={()=>setUnlocked(null)}/>}
  </section>
  {networkDialog&&<NetworkDialogPreview dismiss={()=>setNetworkDialog(false)} simulateOnline={restoreNetwork}/>}
  </>
}

function ChapterUnlocked({chapter,advance,home,dismiss}:{
  chapter:number; advance:()=>void; home:()=>void; dismiss:()=>void;
}){
  const {name,image}=chapters[chapter];
  return <div className="ir-map-layer ir-unlock" onKeyDown={e=>{
    if(e.key==='Escape'){e.stopPropagation();dismiss()}
    if(e.key==='Tab'){
      const buttons=e.currentTarget.querySelectorAll('button');
      const first=buttons[0],last=buttons[buttons.length-1];
      if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
      if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
    }
  }}>
    <section className="ir-scroll" role="dialog" aria-modal="true" aria-labelledby="ir-unlocked-title">
      <div className="ir-scroll-art"><img src={image} alt="" draggable={false}/></div>
      <button className="ir-scroll-close" aria-label="关闭解锁提示" onClick={dismiss}><X size={19}/></button>
      <div aria-hidden="true" className="ir-seal">
        <svg width="33" height="33" viewBox="0 0 36 36" fill="none">
          <path className="ir-shackle" d="M10 20V12a8 8 0 0 1 16 0v5" stroke="#86420e" strokeWidth="3.6" strokeLinecap="round"/>
          <rect x="6" y="15" width="24" height="17" rx="4" fill="#99501a"/>
          <path d="m13 23 3.5 3.5L23 20" stroke="#ffedaa" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
      <h2 id="ir-unlocked-title">{name}已解锁</h2>
      <p>第 {chapter*chapterSize+1}–{(chapter+1)*chapterSize} 关</p>
      <div className="ir-scroll-actions">
        <button onClick={home}>返回主页</button>
        <button autoFocus onClick={advance}>继续下一关<ChevronRight size={19} strokeWidth={3}/></button>
      </div>
    </section>
  </div>;
}

const modeNames=['补全成语','交叉填字','看释义拼成语'];
// 每种玩法取题表中的第一关。关卡下标正好是演示时要模拟的已通关数。
const demoExamples=modeNames.map((name,mode)=>{
  for(let index=0;index<journeyLimit;index++){
    if(modeAt(index)===mode)return {name,index};
  }
  return null;
});

function DemoUnlock({active,target,apply}:{
  active:boolean; target:number; apply:(passed:number|null)=>void;
}){
  const [value,setValue]=useState(active?String(target):'');
  const [invalid,setInvalid]=useState(false);
  return <form className="ir-demo-unlock" onSubmit={e=>{
    e.preventDefault();
    const passed=demoPassedCount(value);
    if(passed===null){setInvalid(true);return}
    apply(passed);
  }}>
    <label>演示用：解锁到
      <input inputMode="numeric" enterKeyHint="done" autoComplete="off" value={value}
        aria-label="演示解锁关卡" aria-invalid={invalid} placeholder={'1–'+journeyLimit}
        onFocus={e=>e.currentTarget.select()} onChange={e=>{setValue(e.target.value);setInvalid(false)}}/>
      关
    </label>
    <button type="submit" aria-label="确认解锁">确定</button>
    {active&&<button type="button" aria-label="退出演示" title="退出演示，恢复原进度" onClick={()=>apply(null)}>
      <X size={15} strokeWidth={2.5}/>
    </button>}
    <div className="ir-demo-examples" role="group" aria-label="按题型快速解锁">
      {demoExamples.map(example=>example&&
        <button key={example.name} type="button" onClick={()=>apply(example.index)}
          aria-current={active&&target===example.index+1?'step':undefined}>
          <span>{example.name}</span>
          <b>第 {example.index+1} 关</b>
        </button>)}
      {invalid&&<span role="alert">请输入 1–{journeyLimit} 的整数</span>}
    </div>
  </form>
}

function GameDialog({title,closeLabel,focusClose,dismiss,children}:{
  title:string; closeLabel:string; focusClose?:boolean; dismiss:()=>void; children:React.ReactNode;
}){
  return <div className="ir-map-layer" onClick={e=>{if(e.target===e.currentTarget)dismiss()}}
    onKeyDown={e=>{
      if(e.key==='Escape'){e.stopPropagation();dismiss()}
      if(e.key==='Tab'){
        const buttons=e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled');
        const first=buttons[0],last=buttons[buttons.length-1];
        if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
        if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
      }
    }}>
    <section className="ir-map-picker" role="dialog" aria-modal="true" aria-label={title}>
      <h2>{title}</h2>
      <button className="ir-map-close" autoFocus={focusClose} onClick={dismiss} aria-label={closeLabel}><X size={20}/></button>
      {children}
    </section>
  </div>
}

function RoundRules({hard,dismiss}:{hard:boolean;dismiss:()=>void}){
  return <GameDialog title="关卡规则" closeLabel="关闭关卡规则" focusClose dismiss={dismiss}>
    <ol className="ig-rules">
      <li>
        <b>填对 3 个成语就过关</b>
        <p>先点空格，再点右边的字。</p>
      </li>
      {hard ? <li>
        <b>每行一个成语，从左往右填</b>
        <p>点哪一行，上面就会显示这个成语的意思。</p>
      </li> : <li className="ig-rules-cross">
        <div className="ig-rules-example" role="img" aria-label="横着读四面八方，竖着读八仙过海，两个成语都用这个八">
          {Array.from('四面八方仙过海',char=><span key={char}>{char}</span>)}
        </div>
        <div>
          <b>横着读 →　竖着读 ↓</b>
          <p>两个成语都用这个“八”。</p>
        </div>
      </li>}
      <li>
        <b>不会填怎么办？</b>
        <p>{hard?'点「提示」，再点右边亮起来的字。':'点「提示」，看看这个成语的意思。'}</p>
      </li>
    </ol>
  </GameDialog>
}

const mapIcons=[
  Home,Moon,Trees,Wheat,Sailboat,BookOpen,Flower2,Landmark,Mountain,Sprout,
  Waves,Leaf,Sun,Star,Bird,Wind,Lamp,Cloud,Sunrise,Castle,
];

function MapPicker({chapter,passed,dismiss,onSelect}:{
  chapter:number; passed:number; dismiss:()=>void; onSelect:(level:number)=>void;
}){
  const [page,setPage]=useState(()=>mapPageAt(chapter));
  const start=page*mapsPerPage;
  function choose(index:number){
    const destination=chapterDestination(index,passed);
    if(destination===null)return;
    if(index!==chapter)onSelect(destination);
    dismiss();
  }
  return <GameDialog title="切换地图" closeLabel="关闭地图选择" dismiss={dismiss}>
      <div className="ir-map-grid">
      {chapters.slice(start,start+mapsPerPage).map(({name},offset)=>{
        const index=start+offset;
        const current=index===chapter;
        const locked=chapterDestination(index,passed)===null;
        const Icon=mapIcons[index]??Home;
        return <button key={name} disabled={locked} className={'ir-map-option'+(locked?' locked':'')}
          aria-current={current?'true':undefined} autoFocus={current} onClick={()=>choose(index)}>
          <Icon size={24} aria-hidden/>
          <b>{name}</b>
          <span>第 {index*chapterSize+1}–{(index+1)*chapterSize} 关</span>
          {current?<Check size={21} strokeWidth={3} aria-label="当前地图"/>:
            locked?<LockKeyhole size={18} aria-label="未解锁"/>:<ChevronRight size={20} aria-hidden/>}
        </button>;
      })}
      </div>
      <nav className="ir-map-pages" aria-label="地图翻页">
        <button disabled={page===0} onClick={()=>setPage(page-1)}><ChevronLeft size={17} aria-hidden/>上一页</button>
        <span aria-live="polite" aria-atomic="true">第 {page+1} / {mapPageCount} 页</span>
        <button disabled={page===mapPageCount-1} onClick={()=>setPage(page+1)}>下一页<ChevronRight size={17} aria-hidden/></button>
      </nav>
  </GameDialog>
}

function IdiomBoard({open, player, passed, dismiss}:{
  player:string; passed:number; open:boolean; dismiss:()=>void;
}){
  const {rows,mine}=React.useMemo(()=>getIdiomLeaderboard(player,passed),[player,passed]);
  const closeButton=React.useRef<HTMLButtonElement>(null);
  const list=React.useRef<HTMLOListElement>(null);
  const myRow=React.useRef<HTMLLIElement>(null);
  const [visible,setVisible]=useState(false);
  React.useLayoutEffect(()=>{
    const viewport=list.current;
    if(!open||!viewport)return;
    viewport.scrollTop=0;
    closeButton.current?.focus({preventScroll:true});
    const row=myRow.current;
    if(!row){setVisible(false);return}
    // 以行中心是否在滚动区内判断，兼容平板整体缩放。
    const update=()=>{
      const rect=row.getBoundingClientRect();
      const bounds=viewport.getBoundingClientRect();
      const center=(rect.top+rect.bottom)/2;
      setVisible(center>=bounds.top && center<=bounds.bottom);
    };
    update();
    const observer=new ResizeObserver(update);
    observer.observe(viewport);
    viewport.addEventListener('scroll',update,{passive:true});
    return ()=>{
      observer.disconnect();
      viewport.removeEventListener('scroll',update);
    };
  },[open,rows]);

  function renderRow({name,score,rank,me}:typeof mine){
    if(me&&score===0)return <span style={{gridColumn:'1/-1',textAlign:'center'}}>暂未上榜</span>;
    return <>
      <b data-rank={rank<=3?rank:undefined} aria-label={'第'+rank+'名'}>{rank}</b>
      <span className="ig-board-name"><span>{name}</span>{me&&<em>我</em>}</span>
      <span className="ig-board-count"><strong>{score}</strong> 关</span>
    </>;
  }

  return <div className="ig-board-layer" inert={!open} onClick={e=>{
    if(e.target===e.currentTarget)dismiss();
  }} onKeyDown={e=>{
    if(e.key==='Escape'){e.stopPropagation();dismiss()}
    if(e.key==='Tab'){
      e.preventDefault();
      const target=e.target===closeButton.current?list.current:closeButton.current;
      target?.focus({preventScroll:true});
    }
  }}>
    <section className="ig-board" role="dialog" aria-modal="true" aria-label="闯关榜单">
      <button ref={closeButton} className="ig-board-close" onClick={dismiss} aria-label="关闭榜单"><X size={22}/></button>
      <h2><Trophy size={30} fill="#ffcb4d" color="#a35a13" strokeWidth={1.8}/>闯关榜单</h2>
      <div className="ig-board-columns"><span>名次</span><span>学员</span><span>已通关</span></div>
      <ol ref={list} tabIndex={0} aria-label="通关排名前50名">
        {rows.map(row=><li key={row.me?'current':row.name} ref={row.me?myRow:undefined}
          className={row.me?'mine':''} aria-current={row.me||undefined} aria-hidden={row.me&&!visible||undefined}>
          {renderRow(row)}
        </li>)}
      </ol>
      {!visible&&<ul className="ig-board-pinned" aria-label="我的排名"><li className="mine">{renderRow(mine)}</li></ul>}
      <p>其他玩家为演示数据</p>
    </section>
  </div>;
}

// 牌匾从画面中央落回释义栏，全程只保留一个结算标题。
function VictoryTitle({final}:{final:boolean}){
  const id=React.useId().replace(/:/g,'')+'prize';
  const gold='url(#'+id+'gold)';
  return <h2 className="ig-victory" aria-live="polite">
    <svg viewBox="0 0 276 66" aria-hidden="true" className="ig-plaque">
      <defs>
        <linearGradient id={id+'red'} x2="0" y2="1">
          <stop stopColor="#ff8351"/><stop offset=".28" stopColor="#df4321"/>
          <stop offset=".77" stopColor="#af2515"/><stop offset="1" stopColor="#da4820"/>
        </linearGradient>
        <linearGradient id={id+'gold'} x2=".2" y2="1">
          <stop stopColor="#fffad0"/><stop offset=".42" stopColor="#ffdd72"/>
          <stop offset=".72" stopColor="#ed8b12"/><stop offset="1" stopColor="#ffdb66"/>
        </linearGradient>
        <path id={id+'outline'} d="M4 21Q17 21 20 7H89L100 3H176L187 7H256Q259 21 272 21V45Q259 45 256 59H187L176 63H100L89 59H20Q17 45 4 45Z"/>
        <path id={id+'cloud'} d="M8 34H26Q33 34 33 29C33 20 21 22 23 28Q24 31 28 29M13 39H23Q28 39 27 43Q26 47 22 45"/>
      </defs>
      <g strokeLinejoin="round">
        <use href={'#'+id+'outline'} stroke="#8d3b12" strokeWidth="6"/>
        <use href={'#'+id+'outline'} stroke={gold} strokeWidth="3.6" fill={'url(#'+id+'red)'}/>
        <use href={'#'+id+'outline'} transform="translate(5 4) scale(.964 .88)" stroke="#ffcb68" strokeWidth="1" fill="none"/>
      </g>
      <g stroke="#ffcf66" strokeWidth="1.6" fill="none" strokeLinecap="round">
        <use href={'#'+id+'cloud'}/><use href={'#'+id+'cloud'} transform="translate(276 0) scale(-1 1)"/>
      </g>
    </svg>
    <svg className="ig-cup" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M12 10H3Q3 26 18 26M36 10H45Q45 26 30 26" stroke={gold} fill="none" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M21 27H27V34Q27 37 35 38L37 43H11L13 38Q21 37 21 34Z" fill={gold}/>
      <path d="M10 6H38Q38 30 24 31Q10 30 10 6Z" fill={gold} stroke="#fff0a0" strokeWidth="1.5"/>
      <path d="M8 5H40M14 10Q14 18 17 21M14 39H34" stroke="#fffbd4" strokeWidth="2.6" strokeLinecap="round"/>
      <path d="M24 10L26.5 15L32 16L28 20L29 25L24 22L19 25L20 20L16 16L21.5 15Z" fill="#bd4a0e"/>
    </svg>
    <span>{final?'全部通关':'闯关成功'}</span>
    <span className="ig-sparks" aria-hidden="true">
      {Array.from({length:18},(_,i)=><i key={i} style={{'--angle':(i*20+10)+'deg','--reach':(i%3===0?125:95)+'px'} as React.CSSProperties}/>)}
    </span>
  </h2>;
}

function Round({plan,group,mode,level,cards:bank,finish,home,advance,pending,playSound}:{
  playSound:(name:'select'|'fill')=>void;
  plan:Puzzle;group:string[][];mode:number;level:number;cards:string[];finish:()=>void;home:()=>void;advance:()=>void;pending:boolean
}) {
  const hard=mode===2;
  const {answer,coords,paths,blanks,order}=makeBoard(plan,mode);
  const rows=Math.max(...coords.map(([,y])=>y));
  const [used,setUsed]=useState<Record<number,number>>({});
  const [selection,setSelection]=useState(()=>selectBlank(paths,blanks[0]));
  const {cell:focus,row}=selection;
  const {shake,resetShake}=useWrongCard();
  const remaining=blanks.filter(i=>used[i]===undefined);
  const done=!remaining.length;
  const [hintOpen,setHintOpen]=useState(false);
  const path=paths[row];
  const taken=Object.values(used);
  const meaning=group[order[row]][1];
  // 同字可能有多张卡，提示只标记一张尚未使用的卡。
  const hintCard=hard && hintOpen && !done
    ? bank.findIndex((char,i)=>char===answer[focus] && !taken.includes(i)) : -1;
  function selectCell(next:typeof selection){
    if(hard ? next.cell!==focus : next.row!==row)setHintOpen(false);
    setSelection(next);
    resetShake();
  }
  function pick(index:number,card:HTMLButtonElement){
    if(done)return;
    if(bank[index]!==answer[focus])return shake(card);
    setUsed({...used,[focus]:index});
    const next=nextBlank(paths,remaining.filter(i=>i!==focus),selection);
    if(next){
      playSound('fill');
      selectCell(next);
    }else{
      resetShake();
      finish();
    }
  }
  function tile(i:number){
    const empty=remaining.includes(i);
    const active=empty&&focus===i;
    const [gridColumn,gridRow]=coords[i];
    return <button key={i} style={{gridColumn,gridRow}} disabled={!empty}
      data-clue={!hard && !done && path.includes(i) || undefined}
      className={active?'target':empty?'blank':used[i]!==undefined?'filled':''}
      aria-label={empty?'空格'+(i+1):answer[i]} onClick={()=>{
        playSound('select');
        selectCell(selectBlank(paths,i,row));
      }}>{empty?'':answer[i]}</button>
  }
  return <div className="ig-game">
    <article>
      <h2>第 {level+1} 关 <small>{modeNames[mode]}</small></h2>
      {hard && !done && <div className="ig-meaning" aria-live="polite">
        <b>释义</b><p>{meaning}</p>
      </div>}
      <div className={'ig-grid'+(hard?' hard':'')} data-rows={rows}>
        {Array.from(answer,(_,i)=>tile(i))}
      </div>
    </article>
    <aside>
      {done?<div className="ig-win">
        <VictoryTitle final={!pending && level+1===journeyLimit}/>
        <div className="ig-answers">
          {group.map(([w,h])=><div key={w}><b>{w}</b><p>{h}</p></div>)}
        </div>
        <button onClick={advance}>{level+1===journeyLimit?'重新选关':'继续下一关'}<ChevronRight size={18}/></button>
        <button onClick={home}>返回主页</button>
      </div>:<>
        {!hard && <div className="ig-clue" id="ig-hint" aria-live="polite">
          {hintOpen&&<><b>释义</b><p>{meaning}</p></>}
        </div>}
        <div className="ig-bank" id="ig-bank" style={{gridTemplateColumns:'repeat('+(bank.length<=4?2:bank.length<=9?3:4)+', 1fr)'}}>
          {bank.map((char,i)=><button key={i} disabled={taken.includes(i)} onClick={event=>pick(i,event.currentTarget)}
            className={i===hintCard?'ig-hint-card':undefined}
            aria-label={i===hintCard?char+'，当前空格的答案':undefined}>{char}</button>)}
        </div>
        <p role="status">已填 {taken.length} / {blanks.length}</p>
        <footer><button onClick={()=>{setUsed({});setHintOpen(false);selectCell(selectBlank(paths,blanks[0]))}}><RotateCcw size={16}/>重玩</button>
        <button aria-expanded={hard?undefined:hintOpen} aria-pressed={hard?hintOpen:undefined}
            aria-controls={hard?'ig-bank':'ig-hint'} onClick={()=>setHintOpen(open=>!open)}>
          <Lightbulb size={17}/>{hintOpen?'收起提示':'提示'}
        </button></footer>
      </>}
    </aside>
  </div>
}
