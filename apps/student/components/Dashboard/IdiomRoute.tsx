import { chapterNames, chapterAt, chapterSize, unlockedWidth, stripWidth, postX, footX, cameraX, routeWindow } from '../../services/idiomMap';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Check, ChevronRight, LockKeyhole } from 'lucide-react';
import { RouteScenery } from './IdiomScenery';
import walkerSheet from '../../assets/idiom-red-panda-steps.png';
import { maskWalkerBackground } from './idiomWalker';
import './idiomRoute.css';

import village from '../../assets/idiom-map-village.webp';
import bridge from '../../assets/idiom-map-bridge.webp';
import bamboo from '../../assets/idiom-map-bamboo.webp';

import fields from '../../assets/idiom-map-village-trail.webp';
import pagoda from '../../assets/idiom-map-bridge-trail.webp';
import academy from '../../assets/idiom-map-bamboo-trail.webp';

// 同一章的两张图共用一条地面线，答题页取当前路牌所在的风景。
const landscapes=[
  {image:village,trail:fields,ground:'79.5%'},
  {image:bridge,trail:pagoda,ground:'76%'},
  {image:bamboo,trail:academy,ground:'74%'},
];
export const chapters=chapterNames.map((name,index)=>{
  const theme=index%landscapes.length;
  const {image,trail,ground}=landscapes[theme];
  // 同一套场景再次出现时交换起始风景，路面、路牌和前景跟随场景。
  const reverse=Math.floor(index/landscapes.length)%2===1;
  return {name,theme,ground,image:reverse?trail:image,trail:reverse?image:trail};
});
export function sceneAt(i:number){
  const chapter=chapters[chapterAt(i)];
  return Math.floor(postX(i)/stripWidth)%2 ? chapter.trail : chapter.image;
}
export const landmark=(i:number)=>Math.round(postX(i)%stripWidth/stripWidth*100)+'%';

// 只在首次进入地图时计算一次整张图的透明区域。行走和停步共用同一张图。
let walkerPixels: ImageData | undefined;

function WalkerSprite() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const idle = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const surface = canvas.current!;
    const context = surface.getContext('2d')!;
    // 使用同一张已去底的图。只在挂载时复制一次站姿，后续动画不重绘画布。
    function draw(pixels: ImageData) {
      context.putImageData(pixels, 0, 0);
      idle.current?.querySelectorAll('canvas').forEach(layer => {
        layer.getContext('2d')!.drawImage(surface, 265, 6, 124, 124, 0, 0, 124, 124);
      });
    }
    if (walkerPixels) {
      draw(walkerPixels);
      return;
    }
    const image = new Image();
    image.onload = () => {
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, surface.width, surface.height);
      maskWalkerBackground(pixels);
      walkerPixels = pixels;
      draw(pixels);
    };
    image.src = walkerSheet;
    return () => { image.onload = null; };
  }, []);
  return <>
    <canvas className="ir-steps" ref={canvas} width={516} height={254}/>
    <div className="ir-idle" ref={idle}>
      <canvas className="ir-rest-tail" width={124} height={124}/>
      <canvas className="ir-rest-feet" width={124} height={124}/>
      <div className="ir-rest-body">
        <canvas className="ir-rest-arm" width={124} height={124}/>
        <canvas className="ir-rest-coat" width={124} height={124}/>
        <div className="ir-rest-head">
          <canvas width={124} height={124}/>
          <i/><i/>
        </div>
      </div>
    </div>
  </>;
}

export function IdiomRoute({level,passedCount,continueTo,onPlay,onSelect,canPlay}:{
  level:number; passedCount:number; continueTo:number|null;
  onPlay:(i:number)=>void; onSelect:(i:number)=>void; canPlay:(i:number)=>boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const land = useRef<HTMLDivElement>(null);
  const walker = useRef<HTMLDivElement>(null);
  const [destination,travel] = useState<number|null>(continueTo);
  const [arriving,setArriving] = useState(true);
  const current = destination ?? level;
  const chapter=chapterAt(current);
  const first=chapter*chapterSize;
  const crossing=chapterAt(level)!==chapter;
  const origin=crossing ? current : level;
  const [windowArea,setWindowArea]=useState(()=>routeWindow(cameraX(footX(origin),810),810,current));
  const syncWindow=React.useCallback(()=>{
    const view=viewport.current;
    if(!view)return;
    const area=routeWindow(view.scrollLeft,view.clientWidth,current);
    setWindowArea(prev=>prev.first===area.first && prev.end===area.end &&
      prev.from===area.from && prev.to===area.to && prev.away===area.away ? prev : area);
  },[current]);
  useLayoutEffect(()=>{
    const view=viewport.current!;
    const track=land.current!;
    // 缩短实际可滚动的轨道，触摸惯性、键盘和滚轮都遵循同一边界。
    const resize=()=>{
      track.style.width=unlockedWidth(chapter,passedCount,view.clientWidth)+'px';
      syncWindow();
    };
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(view);
    return ()=>observer.disconnect();
  },[chapter,passedCount,syncWindow]);
  function scrollRoute(e:React.UIEvent<HTMLDivElement>){
    const {scrollLeft,clientWidth}=e.currentTarget;
    // Home/End 或大幅跳转越过整段缓冲区时，在本帧补齐路牌。普通滑动保持异步。
    if(scrollLeft>postX(windowArea.end-1) || scrollLeft+clientWidth<postX(windowArea.first)){
      flushSync(syncWindow);
    }else syncWindow();
  }
  const locate=()=>{
    const view=viewport.current!;
    view.scrollLeft=cameraX(footX(level),view.clientWidth);
    syncWindow();
  };
  const walking = arriving || destination !== null;
  const drag = useRef<{start:number; origin:number} | null>(null);

  function select(i:number){
    if(walking || !canPlay(i))return;
    if(i===level)locate();
    else travel(i);
  }

  useLayoutEffect(()=>{
    const view=viewport.current!;
    const actor=walker.current!;
    const width=view.clientWidth;
    const target=(x:number)=>cameraX(x,width);
    const paint=(x:number)=>{actor.style.transform='translate3d('+x+'px,0,0)'};
    if(!walking){syncWindow();return}
    const to=footX(current);
    const startX=footX(origin);
    if(arriving)view.scrollLeft=target(startX);
    syncWindow();
    // 手动滑远后选中屏内关卡，角色从附近走入，镜头不倒退数十关。
    const distant=Math.abs(startX-to)>width;
    const from=destination===null||crossing ? Math.max(-35,to-103)
      : distant ? to-Math.sign(to-startX)*165 : startX;
    const dx=to-from;
    paint(from);
    const camera=view.scrollLeft, pan=target(to)-camera;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration=reduced?0:crossing?760:Math.min(2600,Math.max(395,Math.abs(dx)*4.7));
    let arrivalTimer:number|undefined;
    let start:number|undefined;
    let frame=0;
    const walk=(now:number)=>{
      start ??= now;
      const t=duration?Math.min(1,(now-start)/duration):1;
      const x=from+dx*t;
      paint(x);
      view.scrollLeft=!distant && Math.abs(camera-target(startX))<2 ? target(x) : camera+pan*t;
      if(t<1)frame=requestAnimationFrame(walk);
      else {
        actor.classList.remove('walking');
        // 通关后已确认继续，走到下一站就开局。手动点路牌仅选中。
        if(continueTo!==null){
          // 跨章时留出看清风景和新路牌的时间。返回主页或卸载时取消自动进关。
          if(crossing)arrivalTimer=window.setTimeout(()=>onPlay(continueTo),reduced?1700:1450);
          else onPlay(continueTo);
          return;
        }
        if(destination!==null)onSelect(destination);
        setArriving(false);
        travel(null);
      }
    };
    if(!reduced)actor.classList.add('walking');
    frame=requestAnimationFrame(walk);
    return ()=>{cancelAnimationFrame(frame);window.clearTimeout(arrivalTimer);actor.classList.remove('walking')};
  },[origin,crossing,current,destination,arriving,walking,continueTo,onPlay,onSelect,syncWindow]);

  return <>
    <div className={walking?'ir-viewport moving':'ir-viewport'} ref={viewport} aria-label="闯关路线"
      tabIndex={0} onScroll={scrollRoute}
      onWheel={e=>{
        if(!walking&&!e.ctrlKey&&!e.shiftKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX))
          e.currentTarget.scrollLeft+=e.deltaY*(e.deltaMode===1?24:e.deltaMode===2?e.currentTarget.clientWidth:1);
      }}
      onPointerDown={e=>{
        if(e.pointerType==='mouse' && e.button===0 && !walking)
          drag.current={start:e.clientX,origin:e.currentTarget.scrollLeft};
      }}
      onPointerMove={e=>{
        const view=e.currentTarget;
        if(!drag.current || !(e.buttons&1) || walking)return;
        const dx=drag.current.start-e.clientX;
        if(Math.abs(dx)>5 || view.hasPointerCapture(e.pointerId)){
          view.setPointerCapture(e.pointerId);
          view.scrollLeft=drag.current.origin+dx * view.clientWidth / view.getBoundingClientRect().width;
        }
      }}
      onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
      <div ref={land} className="ir-land" style={{'--strip':stripWidth+'px','--ground':chapters[chapter].ground} as React.CSSProperties}>
        {Array.from({length:windowArea.to-windowArea.from+1},(_,n)=>{
          const strip=windowArea.from+n;
          return strip%2===1 && <div className="ir-trail" key={strip} aria-hidden="true"
            style={{left:strip*stripWidth-18,backgroundImage:'url("'+chapters[chapter].trail+'")'}}/>;
        })}
        {Array.from({length:windowArea.end-windowArea.first},(_,offset)=>{
          const i=first+windowArea.first+offset;
          const locked=!canPlay(i);
          const passed=i<passedCount;
          return <button key={i} style={{left:postX(i)}} disabled={walking||locked}
            className={'ir-post town-'+chapters[chapter].theme+(passed?' passed':locked?' locked':'')}
            aria-label={'第'+(i+1)+'关'+(passed?'，已通关':locked?'，未解锁':'')}
            aria-current={i===current?'step':undefined} onClick={()=>select(i)}>
            <span style={{fontSize:i>=999?18:i>=99?22:undefined}}>{i+1}</span>
            {passed?<Check size={20} strokeWidth={4}/>:locked?<LockKeyhole size={20} strokeWidth={3}/>:null}
          </button>;
        })}
        <div ref={walker} className="ir-walker" aria-hidden="true">
          <div className={current<level?'ir-left':''}><WalkerSprite/></div>
        </div>
      </div>
    </div>
    <RouteScenery chapter={chapters[chapter].theme}/>
    {crossing&&<div className="ir-arrival" role="status">{chapters[chapter].name} · 第 {current+1} 关</div>}
    {continueTo===null&&<div className="ir-hud">
      {windowArea.away&&!walking?<button className="ir-start" onClick={locate}>回到第 {level+1} 关</button>:
        <button className="ir-start" disabled={walking||!canPlay(current)} onClick={()=>onPlay(current)}>
          {current<passedCount?'重玩':'进入'}第 {current+1} 关 <ChevronRight size={18} strokeWidth={3}/>
        </button>}
    </div>}
  </>
}
