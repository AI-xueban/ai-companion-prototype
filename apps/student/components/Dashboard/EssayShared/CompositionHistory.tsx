import { visibleCompositionHistory } from './compositionPolicy';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { StudentBackButton } from '../../UI/StudentBackButton';
import { type CompositionReport } from './compositionModel';
import './CompositionHistory.css';

const dayKey=(at:number)=>Number.isFinite(at)?new Date(at+8*3600000).toISOString().slice(0,10):'unknown';
const dayLabel=(key:string)=>key==='unknown'?'日期未知':`${Number(key.slice(0,4))}年${Number(key.slice(5,7))}月${Number(key.slice(8,10))}日`;
const timeLabel=(at:number)=>Number.isFinite(at)?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false}).format(at):'—';

function HistoryThumbnail({report}:{report:CompositionReport}) {
 const photo=report.input.photos[0];
 const [failed,setFailed]=useState(false);
 return <span className="cmp-history-thumbnail" aria-hidden="true">
  {photo&&!failed?<span className="cmp-history-photo"><img src={photo.src} alt="" loading="lazy" onError={()=>setFailed(true)}/></span>:<span className="cmp-history-placeholder"><FileText size={26}/><span>{report.title}</span></span>}
  {report.input.photos.length>1&&<span className="cmp-history-pages">共{report.input.photos.length}页</span>}
 </span>;
}

export function CompositionHistory({open,records,onBack,onOpen,nowOverride}:{open:boolean;records:CompositionReport[];onBack:()=>void;onOpen:(report:CompositionReport)=>void;nowOverride?:number}) {
 const heading=useRef<HTMLHeadingElement>(null),lastCard=useRef<HTMLButtonElement|null>(null);
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{if(!open)return;const refresh=()=>setNow(Date.now());refresh();const timer=window.setInterval(refresh,60000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};},[open]);
 const groups=useMemo(()=>{
  const result=new Map<string,CompositionReport[]>();
  for(const report of visibleCompositionHistory(records,nowOverride??now)){const key=dayKey(report.createdAt);result.set(key,[...(result.get(key)||[]),report]);}
  return [...result].map(([key,items])=>({key,label:dayLabel(key),items}));
 },[records,now,nowOverride]);
 useEffect(()=>{if(!open)return;const frame=requestAnimationFrame(()=>(lastCard.current?.isConnected?lastCard.current:heading.current)?.focus({preventScroll:true}));return()=>cancelAnimationFrame(frame);},[open]);
 return <div className="cmp-root cmp-history-page" hidden={!open}>
  <header className="cmp-history-top"><StudentBackButton aria-label="返回上一页" onClick={onBack}/><h1 ref={heading} tabIndex={-1}>批改记录</h1></header>
  <main className="cmp-history-scroll" aria-label="作文批改记录">
   <p className="cmp-history-policy">保留最近6个月，最多50篇</p>
   {groups.length?groups.map(group=><section className="cmp-history-day" key={group.key}><h2>{group.label}</h2><div className="cmp-history-grid">
    {group.items.map(report=>{
     const pages=report.input.photos.length,type=pages>1?'多页批改':pages===1?'单页批改':'作文批改',time=timeLabel(report.createdAt);
     return <button type="button" className="cmp-history-card" key={report.id} title={`${report.title} · 第${report.version}版`} aria-label={`${report.title}，${group.label} ${time}，${type}${pages?`，共${pages}页`:''}`} onClick={event=>{lastCard.current=event.currentTarget;onOpen(report);}}>
      <HistoryThumbnail report={report}/><span className="cmp-history-card-footer"><span>{type}</span><time>{time}</time></span>
     </button>;
    })}
   </div></section>):<div className="cmp-history-empty"><p>暂无批改记录</p><span>拍一张作文开始批改吧</span></div>}
  </main>
 </div>;
}
