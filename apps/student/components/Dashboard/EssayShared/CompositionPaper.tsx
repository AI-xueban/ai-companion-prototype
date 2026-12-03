import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { StudentCloseButton } from '../../UI/StudentCloseButton';
import { StudentSurface } from '../../UI/StudentSurface';
import { locationBoxes, type Note, type Photo, type Language } from './compositionModel';

import { inlineNumberPositions } from './compositionInlineLayout';

const rhetorical=['反问','排比','比喻','拟人','设问'];
export function annotationAppearance(note:Note,language:Language,selected=false) {
 const error=note.kind==='error',box=error&&note.label!=='成分残缺';
 let color=error?(box?'#dc4545':'#991b1b'):note.label==='成语'||note.label==='定语从句'?'#3b82f6':note.label==='俗语'||note.label==='宾语从句'?'#a855f7':note.label==='佳句'||note.label==='状语从句'?'#22a36c':note.label==='连词'?'#14b8a6':rhetorical.includes(note.label)?'#d6a400':'#ed8b32';
 if(selected&&!error)color='#d6a400';
 return {color,box,initial:language==='chinese'||['定语从句','宾语从句','状语从句','连词'].includes(note.label)};
}
export function annotationBoxes(note:Note,page:number,language:Language) {
 if(language!=='english'||note.kind!=='error')return locationBoxes(note.location,page);
 return note.location.filter(s=>s.page===page).flatMap(segment=>{
  const boxes=locationBoxes([segment],page);if(!boxes.length)return [];
  const x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y));
  return [{x,y,width:Math.max(...boxes.map(b=>b.x+b.width))-x,height:Math.max(...boxes.map(b=>b.y+b.height))-y}];
 });
}
export function CompositionPaper({photo,language,notes,selected,onSelect,page,onError,markRef,allMarks=false,inlineNumbers=false,displayScale=1}:{photo:Photo;language:Language;notes:Note[];selected:Note|null;onSelect:(n:Note)=>void;page:number;onError?:()=>void;allMarks?:boolean;inlineNumbers?:boolean;displayScale?:number;markRef?:(id:string,el:SVGElement|null)=>void}) {
 const inline=inlineNumbers?inlineNumberPositions(notes,page,photo.width,photo.height,displayScale):[];
 if(inlineNumbers)return <svg viewBox={`0 0 ${photo.width} ${photo.height}`} role="group" aria-label={`作文原图第 ${page+1} 页`}><image href={photo.src} width={photo.width} height={photo.height} onError={onError}/>{inline.map(mark=>{const active=selected?.id===mark.note.id,color=mark.note.kind==='error'?'#c85d68':'#258468';return <g key={mark.note.id} className={`cmp-inline-mark ${mark.note.kind} ${active?'selected':''}`} data-note-id={mark.note.id} role="button" tabIndex={0} aria-label={`批注${mark.number}，${mark.note.kind==='error'?'纠错':'亮点'}，${mark.note.sourceQuote??mark.note.quote}`} aria-pressed={active} onClick={()=>onSelect(mark.note)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(mark.note);}}}>
 <title>{mark.number} · {mark.note.label}：{mark.note.sourceQuote??mark.note.quote}</title>{mark.lines.map((b,i)=><g key={i}><rect x={b.x} y={b.y-(b.height?0:8)} width={b.width} height={Math.max(12,b.height)} fill={active?color+'24':'transparent'}/><path d={`M${b.x},${Math.min(photo.height-1,b.y+b.height)}h${b.width}`} fill="none" stroke={color} strokeWidth={(active?2.2:1.1)/displayScale} opacity={active?1:.7}/></g>)}<circle className="cmp-inline-number-halo" cx={mark.x} cy={mark.y} r={mark.radius+2/displayScale} fill={active?'white':'none'} stroke={active?'var(--twj-primary)':'none'} strokeWidth={1.5/displayScale}/><circle cx={mark.x} cy={mark.y} r={mark.radius} fill={active?color:'transparent'}/><text x={mark.x} y={mark.y} textAnchor="middle" dominantBaseline="central" fontSize={8.5/displayScale} fontWeight="650" fill={active?'white':color} stroke={active?'none':'white'} strokeWidth={2/displayScale} paintOrder="stroke">{mark.number}</text></g>;})}</svg>;
 return <svg viewBox={`0 0 ${photo.width} ${photo.height}`} role="group" aria-label={`作文原图第 ${page+1} 页`}><image href={photo.src} width={photo.width} height={photo.height} onError={onError}/>{(selected?[selected]:notes.filter(n=>allMarks||annotationAppearance(n,language).initial)).map(note=>{
  const boxes=annotationBoxes(note,page+1,language),style=annotationAppearance(note,language,selected?.id===note.id);
  const label=note.after&&note.after!=='UNK'?`${note.quote} → ${note.after}`:'';
  const fontSize=Math.max(12,photo.height/70);
  return boxes.length>0&&<g key={note.id} ref={el=>markRef?.(note.id,el)} style={{'--annotation-color':style.color} as React.CSSProperties} className={`cmp-image-mark ${note.kind} ${selected?.id===note.id?'selected':''}`} role="button" tabIndex={0} aria-label={`${note.label}：${note.quote}`} aria-pressed={selected?.id===note.id} onClick={()=>onSelect(note)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(note);}}}>
   <title>{note.label}：{note.quote}{label?` → ${note.after}`:''}</title>
   {boxes.map((b,i)=><g key={i}><rect className="cmp-annotation-hit" x={b.x} y={b.height<12?b.y-12:b.y} width={Math.max(b.width,8)} height={Math.max(b.height,12)} fill={selected?.id===note.id?`${style.color}18`:'transparent'}/>{style.box?<rect className="cmp-annotation-stroke" {...b} rx="2" stroke={style.color} fill="none"/>:<path className="cmp-annotation-stroke" d={`M${b.x},${b.y+b.height}h${b.width}`} stroke={style.color} fill="none"/>}{!allMarks&&style.box&&label&&i===0&&<text x={b.x} y={Math.max(fontSize,b.y-6)} fontSize={fontSize} fill={style.color} stroke="white" strokeWidth="3" paintOrder="stroke" className="cmp-correction-label">{label}</text>}</g>)}
  </g>;
 })}</svg>;
}
export function AnnotationLegend({language}:{language:Language}) {
 const items=language==='chinese'?[['成语','#3b82f6'],['俗语','#a855f7'],['佳句','#22a36c'],['修辞','#d6a400'],['描写','#ed8b32'],['错别字','#dc4545'],['病句','#991b1b']]:[['连词','#14b8a6'],['定语从句','#3b82f6'],['宾语从句','#a855f7'],['状语从句','#22a36c'],['聚焦句','#d6a400'],['纠错','#dc4545']];
 return <details className="cmp-annotation-legend"><summary>批注图例与操作说明</summary><div>{items.map(([label,color])=><span key={label}><i style={{background:color}}/>{label}</span>)}</div><p>点击列表只聚焦当前句或错误；取消聚焦恢复全部默认标注。纠错用红框，亮点用下划线。</p></details>;
}
export function CompositionImagePreview({open,onClose,title,children}:{open:boolean;onClose:()=>void;title:string;children:React.ReactNode}) {
 const dialog=useRef<HTMLDivElement>(null),[zoom,setZoom]=useState(1);
 const pointers=useRef(new Map<number,{x:number;y:number}>()),pinch=useRef<{distance:number;zoom:number}|null>(null);
 const down=(event:React.PointerEvent<HTMLDivElement>)=>{if((event.target as Element).closest('[role="button"]'))return;pointers.current.set(event.pointerId,{x:event.clientX,y:event.clientY});event.currentTarget.setPointerCapture(event.pointerId);if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];pinch.current={distance:Math.hypot(a.x-b.x,a.y-b.y),zoom};}};
 const move=(event:React.PointerEvent<HTMLDivElement>)=>{const old=pointers.current.get(event.pointerId);if(!old)return;pointers.current.set(event.pointerId,{x:event.clientX,y:event.clientY});if(pointers.current.size===2&&pinch.current){const [a,b]=[...pointers.current.values()];setZoom(Math.max(.5,Math.min(3,pinch.current.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.current.distance))));}else if(pointers.current.size===1){event.currentTarget.scrollLeft-=event.clientX-old.x;event.currentTarget.scrollTop-=event.clientY-old.y;}};
 const up=(event:React.PointerEvent<HTMLDivElement>)=>{pointers.current.delete(event.pointerId);pinch.current=null;};
 const closeRef=useRef(onClose);closeRef.current=onClose;
 const host=document.querySelector<HTMLElement>('.composition-host');
 useEffect(()=>{
  if(!open)return;setZoom(1);pointers.current.clear();pinch.current=null;const previous=document.activeElement as HTMLElement|null;
  const focus=requestAnimationFrame(()=>dialog.current?.querySelector<HTMLButtonElement>('button')?.focus());
  const keyboard=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeRef.current();}
   if(e.key!=='Tab')return;const nodes=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]')||[]);const first=nodes[0],last=nodes.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  };
  document.addEventListener('keydown',keyboard,true);return()=>{cancelAnimationFrame(focus);document.removeEventListener('keydown',keyboard,true);previous?.focus({preventScroll:true});};
 },[open]);
 if(!host)return null;
 return createPortal(<AnimatePresence>{open&&<StudentSurface key="composition-image-preview" presentation="backdrop" className="cmp-image-overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><StudentSurface ref={dialog} key="composition-image-dialog" className="cmp-image-dialog" role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><StudentCloseButton aria-label="关闭大图预览" onClick={onClose}/></header><div className="cmp-preview-scroll" style={{touchAction:'none'}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><div className="cmp-preview-paper" style={{width:`${zoom*100}%`}}>{children}</div></div><footer><button aria-label="缩小预览" disabled={zoom<=.5} onClick={()=>setZoom(z=>Math.max(.5,z-.25))}><ZoomOut size={18}/></button><span>{Math.round(zoom*100)}%</span><button aria-label="放大预览" disabled={zoom>=3} onClick={()=>setZoom(z=>Math.min(3,z+.25))}><ZoomIn size={18}/></button></footer></StudentSurface></StudentSurface>}</AnimatePresence>,host);
}
