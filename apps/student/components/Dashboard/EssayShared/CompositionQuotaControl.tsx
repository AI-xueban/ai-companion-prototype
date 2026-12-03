import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { compositionDemoEnabled, type CompositionQuota } from '../../../services/compositionQuota';

export function CompositionQuotaControl({quota,error,disabled,onChange}:{quota:CompositionQuota|null;error:string;disabled:boolean;onChange:(remaining:number)=>Promise<void>}) {
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[failure,setFailure]=useState('');
 const host=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),id=useId();
 const close=(focus=false)=>{setOpen(false);if(focus)requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));};
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(!host.current?.contains(event.target as Node))close();};document.addEventListener('pointerdown',outside,true);return()=>document.removeEventListener('pointerdown',outside,true);},[open]);
 useLayoutEffect(()=>{if(open)host.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({preventScroll:true});},[open]);
 const label=error?'次数读取失败':quota?`今日剩余 ${quota.remaining} 次`:'正在读取次数…';
 if(!compositionDemoEnabled())return <span className="cmp-capture-quota" role="status">{label}</span>;
 return <div className="cmp-quota-control" ref={host} onBlur={event=>{if(event.relatedTarget&&!host.current?.contains(event.relatedTarget as Node))close();}}>
  <button className="cmp-capture-quota" ref={trigger} type="button" disabled={disabled||busy||!quota} aria-label={`切换剩余次数，${label}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>{setFailure('');setOpen(value=>!value);}} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);}}}>{label}<ChevronDown size={12}/></button>
  {open&&<div className="cmp-quota-options" role="listbox" id={id} aria-label="选择剩余次数" onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
   const nodes=Array.from(host.current?.querySelectorAll<HTMLButtonElement>('[role="option"]')||[]),index=nodes.indexOf(document.activeElement as HTMLButtonElement);
   if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();nodes[event.key==='Home'?0:event.key==='End'?nodes.length-1:(index+(event.key==='ArrowDown'?1:-1)+nodes.length)%nodes.length]?.focus();}
  }}>{[2,1,0].map(remaining=><button type="button" role="option" aria-selected={quota?.remaining===remaining} disabled={busy} key={remaining} onClick={()=>{setBusy(true);void onChange(remaining).then(()=>close(true)).catch(cause=>setFailure(cause instanceof Error?cause.message:'切换失败，请重试。')).finally(()=>setBusy(false));}}>{remaining?`剩余 ${remaining} 次`:'已用完'}{quota?.remaining===remaining&&<Check size={14}/>}</button>)}{failure&&<p role="alert">{failure}</p>}</div>}
 </div>;
}
