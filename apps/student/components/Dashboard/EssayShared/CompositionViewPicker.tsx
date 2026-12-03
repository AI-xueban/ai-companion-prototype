import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { StudentSurface } from '../../UI/StudentSurface';

/** Approved compact reading menu: exactly two views, without a second toolbar row. */
export function CompositionViewPicker({value,onChange,hasImage}:{value:'image'|'text';onChange:(value:'image'|'text')=>void;hasImage:boolean}) {
 const [open,setOpen]=useState(false),host=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLElement>(null),id=useId();
 const close=(restore=false)=>{setOpen(false);if(restore)requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));};
 useLayoutEffect(()=>{if(open)panel.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({preventScroll:true});},[open]);
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(!host.current?.contains(event.target as Node))close();};document.addEventListener('pointerdown',outside,true);return()=>document.removeEventListener('pointerdown',outside,true);},[open]);
 return <div className="cmp-view-picker" ref={host} onBlur={event=>{if(event.relatedTarget&&!host.current?.contains(event.relatedTarget as Node))close();}}>
  <button ref={trigger} type="button" aria-label={`查看方式：${value==='image'?'原图':'识别文字'}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(previous=>!previous)} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true);}if(event.key==='Escape')close();}}>{value==='image'?'原图':'识别文字'}<ChevronDown size={14}/></button>
  <AnimatePresence>{open&&<StudentSurface key={id} ref={panel} id={id} role="listbox" aria-label="原文查看方式" className="cmp-view-options" onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
   const nodes=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')||[]),index=nodes.indexOf(document.activeElement as HTMLButtonElement);
   if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?nodes.length-1:(index+(event.key==='ArrowDown'?1:-1)+nodes.length)%nodes.length;nodes[next]?.focus();}
  }}>{(['image','text'] as const).map(view=><button key={view} type="button" role="option" aria-selected={value===view} disabled={view==='image'&&!hasImage} onClick={()=>{onChange(view);close(true);}}>{view==='image'?'原图':'识别文字'}{value===view&&<Check size={14}/>}</button>)}</StudentSurface>}</AnimatePresence>
 </div>;
}
