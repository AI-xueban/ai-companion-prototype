import React, { useLayoutEffect, useRef, useState } from 'react';
import { CompositionPaper } from './CompositionPaper';
import type { Language, Note, Photo } from './compositionModel';
type Props={photo:Photo;language:Language;notes:Note[];selected:Note|null;page:number;zoom:number;onSelect:(note:Note)=>void;onError:()=>void};
export function CompositionAnchoredPaper({photo,language,notes,selected,page,zoom,onSelect,onError}:Props){
 const host=useRef<HTMLDivElement>(null),[size,setSize]=useState({width:500,height:400,portrait:false});
 useLayoutEffect(()=>{const node=host.current;if(!node)return;const update=()=>{if(node.clientWidth&&node.clientHeight)setSize({width:node.clientWidth,height:node.clientHeight,portrait:Boolean(node.closest('.hm-portrait'))});};update();const observer=new ResizeObserver(update);observer.observe(node);return()=>observer.disconnect();},[]);
 const scale=Math.max(.01,(size.portrait?Math.min((size.width-16)/photo.width,(size.height-12)/photo.height):(size.width-16)/photo.width))*zoom;
 useLayoutEffect(()=>{if(!selected)return;const node=host.current,viewport=node?.closest<HTMLElement>('.cmp-original-scroll');if(!node||!viewport)return;
  const mark=[...node.querySelectorAll<SVGElement>('.cmp-inline-mark')].find(item=>item.dataset.noteId===selected.id);if(!mark)return;const a=viewport.getBoundingClientRect(),b=mark.getBoundingClientRect(),displayScale=a.height/viewport.clientHeight;if(!displayScale)return;
  if(b.top<a.top+12||b.bottom>a.bottom-12)viewport.scrollTo({top:viewport.scrollTop+(b.top-a.top)/displayScale-24,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 },[selected?.id,scale]);
 return <div ref={host} className="cmp-inline-viewport" style={{justifyContent:zoom>1?'flex-start':'center'}}><div className="cmp-inline-paper" style={{width:photo.width*scale,height:photo.height*scale}}><CompositionPaper photo={photo} language={language} notes={notes} selected={selected} onSelect={onSelect} page={page} onError={onError} allMarks inlineNumbers displayScale={scale}/></div></div>;
}
