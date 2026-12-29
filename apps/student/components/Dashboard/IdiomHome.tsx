import { groupAt, levelCount } from '../../services/idiomPuzzles';
import React, { useEffect, useState } from 'react';
import { dailyPuzzle, dailyCards, matchesDailyCard, riddles, collectedRiddles } from '../../data/idiomRiddles';
import { APP_CONFIG } from '../../config/appConfig';
import { ChevronLeft, ChevronRight, RefreshCw, Trophy, X } from 'lucide-react';
import coverUrl from '../../assets/idiom-panda-lake-screen.jpg';
import fallbackUrl from '../../assets/idiom-panda-lake-fallback.jpg?inline';
import './idiomHome.css';
import { useWrongCard } from './useWrongCard';
import { LakeAnimation } from './LakeAnimation';

const IdiomCover=React.memo(function IdiomCover({intro,gesture}:{intro:boolean;gesture:number}){
  const [src,setSrc]=useState(coverUrl);
  const [loaded,setLoaded]=useState(false);
  const [motion,setMotion]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setMotion(!media.matches);
    media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[]);

  // 备用图随闯关模块加载。预览重建时即使静态资源暂时不可用，也无需再发请求。
  useEffect(()=>{
    if(loaded || src===fallbackUrl)return;
    const timeout=window.setTimeout(()=>setSrc(fallbackUrl),1200);
    return ()=>window.clearTimeout(timeout);
  },[loaded,src]);

  return <><img className="ih-cover" src={src} alt="" draggable={false}
    decoding="async" fetchPriority="high" onLoad={()=>setLoaded(true)} onError={()=>setSrc(fallbackUrl)}/>
    {motion&&<LakeAnimation loaded={loaded} src={src} intro={intro} gesture={gesture}/>}</>;
});

function Picture({index}:{index:number}) {
  const picture=riddles[index][3];
  const style=typeof picture==='number'
    ? {backgroundPosition:(picture%3)*50+'% '+Math.floor(picture/3)*50+'%'}
    : {backgroundImage:'url("'+picture+'")',backgroundSize:'cover',backgroundPosition:'center'};
  return <span className="ih-picture" style={style}/>;
}

function Daily({index, dayKey, solved, onSolve}:{
  index:number; dayKey:string; solved:boolean; onSolve:()=>void
}) {
  const [answer,meaning,extra]=riddles[index];
  const [used,setUsed]=useState<number[]>([]);
  const count=used.length;
  const {shake,resetShake}=useWrongCard();
  const chars=dailyCards(answer,extra,dayKey);
  return <div className="ih-daily">
    <Picture index={index}/>
    {solved?<div className="ih-answer" role="status">
      <h3>{answer}</h3>
      <p>{meaning}</p>
    </div>:<div>
        <div className="ih-slots">{Array.from(answer,(c,i)=><span key={i}>{i<count?c:''}</span>)}</div>
        <p>看图，依次选出四个字</p>
        <div className="ih-choices">{chars.map((char,i)=>
          <button key={i} disabled={used.includes(i)} onClick={event=>{
            if(!matchesDailyCard(answer,chars,used,i))return shake(event.currentTarget);
            resetShake();
            if(count===answer.length-1)onSolve();
            else setUsed([...used,i]);
          }}>{char}</button>)}</div>
    </div>}
  </div>
}

type Props={
  intro:boolean;
  daily:number[]; solvedDailyKey?:string;
  start:()=>void; board:()=>void; boardOpen:boolean; solveDaily:(index:number,key?:string)=>void;
};

const stampsPerPage=9;

export function IdiomHome({intro,daily,start,board,boardOpen,solvedDailyKey,solveDaily}:Props) {
  const [panel,setPanel]=useState<'daily'|'album'|null>(null);
  const boardButton=React.useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(boardOpen)return ()=>boardButton.current?.focus({preventScroll:true});
  },[boardOpen]);
  const [stampIndex,setStampIndex]=useState(0);
  const [gesture,wave]=useState(0);
  const [quote,setQuote]=useState('');
  const [puzzle,setPuzzle]=useState(dailyPuzzle);
  const [demo,setDemo]=useState<{index:number;solved:boolean}|null>(null);
  const today=demo?.index??puzzle.index;
  const solved=demo?.solved??(solvedDailyKey===puzzle.key);

  function refreshDemo(){
    setDemo(prev=>({index:((prev?.index??puzzle.index)+1)%riddles.length,solved:false}));
  }
  function finishPuzzle(){
    // 演示可收集印章，不覆盖当天原题的完成状态。
    if(demo)setDemo({...demo,solved:true});
    solveDaily(today,demo?undefined:puzzle.key);
  }

  useEffect(()=>{
    function refresh(){
      const next=dailyPuzzle();
      if(next.key===puzzle.key)return;
      setPuzzle(next);
      setDemo(null);
    }
    const timer=window.setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange',refresh);
    };
  },[puzzle.key]);
  useEffect(()=>{
    if(!quote)return;
    const readingTime=Math.max(4200,Array.from(quote).length*200);
    const timer=window.setTimeout(()=>setQuote(''),readingTime);
    return ()=>window.clearTimeout(timer);
  },[quote]);
  const collected=React.useMemo(()=>collectedRiddles(daily),[daily]);
  function album(){
    setStampIndex(0);
    setPanel('album');
  }
  const selected=collected[stampIndex];
  const active=riddles[selected];
  const page=Math.floor(stampIndex/stampsPerPage);
  const pageCount=Math.ceil(collected.length/stampsPerPage);
  const pageStart=page*stampsPerPage;
  return <>
    <IdiomCover intro={intro} gesture={gesture}/>
    <div className="ih-scene" inert={boardOpen||!!panel}>
      <h1 className="sr-only">成语闯关</h1>
      <button className="ih-guide" aria-label="小熊猫讲成语" onClick={()=>{
        wave(n=>n+1);
        const i=Math.floor(Math.random()*levelCount*3);
        const phrase=(n:number)=>groupAt(Math.floor(n/3))[n%3].join(' · ');
        const result=phrase(i);
        setQuote(result===quote?phrase((i+1)%(levelCount*3)):result);
      }}>
        {quote&&<span role="status">{quote}</span>}
      </button>
      <div className="ih-actions">
        <button onClick={start}>
          {[0,1].map(i=><svg key={i} className="ih-curl" viewBox="0 0 36 72" aria-hidden="true">
            <path d="M1 19Q2 12 10 14Q10 5 18 5C29 5 27 17 20 15Q16 14 19 11M1 53Q2 60 10 58Q10 67 18 67C29 67 27 55 20 57Q16 58 19 61"/>
          </svg>)}
          开始闯关 <ChevronRight size={32} strokeWidth={4}/>
        </button>
        <button ref={boardButton} aria-haspopup="dialog" aria-expanded={boardOpen} onClick={board}><Trophy size={24} color="#af650e" fill="#ffcb52"/>闯关榜单</button>
      </div>
      <button className="ih-book" onClick={album}><span>印章册</span></button>
      <button className="ih-scroll" aria-label="每日猜图" onClick={()=>setPanel('daily')}>
        <Picture index={today}/>
        <span className="ih-slots">{Array.from(riddles[today][0],(c,i)=><span key={i}>{solved?c:''}</span>)}</span>
      </button>
      {APP_CONFIG.features.demoControls&&<button type="button" className="ih-refresh" onClick={refreshDemo}>
        <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true"/>刷新演示
      </button>}
    </div>
    {panel&&<div className="ih-overlay" onClick={()=>setPanel(null)}>
      <section role="dialog" aria-modal="true" aria-label={panel==='daily'?'每日猜图':'印章册'} onClick={e=>e.stopPropagation()}>
        <button autoFocus className="ih-close" aria-label="关闭" onClick={()=>setPanel(null)}><X/></button>
        {panel==='daily'?<>
          <h2>每日猜图</h2>
          <Daily key={puzzle.key+'-'+today} dayKey={puzzle.key} index={today} solved={solved} onSolve={finishPuzzle}/>
        </>:<>
          <h2>印章册</h2>
          <p className="ih-collection">已收集 {collected.length} 枚</p>
          {active?<div className="ih-album">
            <div>
              <div className="ih-stamps">
                {collected.slice(pageStart,pageStart+stampsPerPage).map((id,index)=>(
                  <button key={id} aria-pressed={selected===id} onClick={()=>setStampIndex(pageStart+index)}>
                    {riddles[id][0]}
                  </button>
                ))}
              </div>
              {pageCount>1&&<nav className="ih-stamp-pages" aria-label="印章翻页">
                <button disabled={page===0} onClick={()=>setStampIndex(pageStart-stampsPerPage)}>
                  <ChevronLeft size={16} aria-hidden/>上一页
                </button>
                <span aria-live="polite" aria-atomic="true">第 {page+1} / {pageCount} 页</span>
                <button disabled={page===pageCount-1} onClick={()=>setStampIndex(pageStart+stampsPerPage)}>
                  下一页<ChevronRight size={16} aria-hidden/>
                </button>
              </nav>}
            </div>
            <article>
              <h3>{active[0]}</h3>
              <p>{active[1]}</p>
              <Picture index={selected}/>
            </article>
          </div>:<div className="ih-empty">
            <p>猜对每日成语，收集第一枚印章吧！</p>
            <button className="ih-award" onClick={()=>setPanel('daily')}>每日猜图<ChevronRight/></button>
          </div>}
        </>}
      </section>
    </div>}
  </>
}
