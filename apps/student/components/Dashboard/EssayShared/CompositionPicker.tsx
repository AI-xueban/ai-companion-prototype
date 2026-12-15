import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { StudentSurface } from '../../UI/StudentSurface';

type Choice={value:string;label:string};
type Props={label:string;value:string;options:Choice[];onChange:(value:string)=>void;featured?:string;disabled?:boolean};
/** Compact local exception for the fixed composition options approved in the v4 design. */
export function CompositionPicker({label,value,options,onChange,featured,disabled}:Props){
 const [open,setOpen]=useState(false),[down,setDown]=useState(0),host=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),list=useRef<HTMLElement>(null),id=useId();
 const selected=options.find(item=>item.value===value);
 const close=(restore=false)=>{setOpen(false);setDown(0);if(restore)requestAnimationFrame(()=>trigger.current?.focus());};
 useLayoutEffect(()=>{if(!open)return;const panel=list.current,frame=host.current?.closest<HTMLElement>('.cmp-capture-workspace');if(panel&&frame){const a=panel.getBoundingClientRect(),b=frame.getBoundingClientRect(),scale=b.height/frame.clientHeight;setDown(Math.max(0,(b.top+20-a.top)/scale));}const focus=requestAnimationFrame(()=>list.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({preventScroll:true}));return()=>cancelAnimationFrame(focus);},[open]);
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(!host.current?.contains(event.target as Node))close();};document.addEventListener('pointerdown',outside,true);return()=>document.removeEventListener('pointerdown',outside,true);},[open]);
 useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
 const option=(item:Choice)=><button type="button" role="option" key={item.value} aria-selected={item.value===value} onClick={()=>{onChange(item.value);close(true);}}>{item.label}{item.value===value&&<Check size={15}/>}</button>;
 return <div ref={host} className="cmp-picker" onBlur={event=>{if(event.relatedTarget&&!host.current?.contains(event.relatedTarget as Node))close();}}>
  <span className="cmp-picker-label">{label}</span><button type="button" ref={trigger} className="cmp-picker-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} disabled={disabled} onClick={()=>setOpen(previous=>!previous)}>{selected?.label||value}<ChevronDown size={16}/></button>
  <AnimatePresence>{open&&<StudentSurface key={id} ref={list} className="cmp-picker-panel" style={down?{bottom:`calc(100% + 12px - ${down}px)`}:undefined} role="listbox" id={id} aria-label={`选择${label}`} onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
   const nodes=Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[role="option"]')||[]),index=nodes.indexOf(document.activeElement as HTMLButtonElement);let to=index;
   if(event.key==='ArrowRight'||event.key==='ArrowDown')to=Math.min(nodes.length-1,index+(event.key==='ArrowDown'?3:1));else if(event.key==='ArrowLeft'||event.key==='ArrowUp')to=Math.max(0,index-(event.key==='ArrowUp'?3:1));else if(event.key==='Home')to=0;else if(event.key==='End')to=nodes.length-1;else return;
   event.preventDefault();nodes[to]?.focus();
  }}><strong>{label}</strong>{featured&&<div className="cmp-picker-featured">{options.filter(item=>item.value===featured).map(option)}</div>}{featured&&<small>按年级</small>}<div className={`cmp-picker-grid${options.length<=3?' is-short':''}`}>{options.filter(item=>item.value!==featured).map(option)}</div></StudentSurface>}</AnimatePresence>
 </div>;
}
