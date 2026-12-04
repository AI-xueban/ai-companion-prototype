import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CircleAlert, PencilLine, Sparkles, WifiOff } from 'lucide-react';
import { StudentSurface } from '../../UI/StudentSurface';
import './CompositionSubmission.css';

export type SubmissionIssue='failure'|'offline'|'unsupported'|'timeout'|'pending';
export function CompositionSubmission({state,issue,message,onCancel,onReturn,onRetry,restoreFocus,waitPhaseOverride,onlineOverride,reviewMode=false}:{state:'processing'|'error'|null;issue:SubmissionIssue;message:string;onCancel:()=>void;onReturn:()=>void;onRetry:()=>void;restoreFocus:boolean;waitPhaseOverride?:number;onlineOverride?:boolean;reviewMode?:boolean}) {
 const reduced=useReducedMotion();
 const panel=useRef<HTMLDivElement>(null),returnFocus=useRef<HTMLElement|null>(null),id=useId();
 const restore=useRef(restoreFocus);restore.current=restoreFocus;
 const [online,setOnline]=useState(()=>navigator.onLine);
 const [waitPhase,setWaitPhase]=useState(0);
 useEffect(()=>{
  setWaitPhase(0);
  if(state!=='processing')return;
  const timers=[24000,30000].map((delay,index)=>window.setTimeout(()=>setWaitPhase(index+1),delay));
  return()=>timers.forEach(timer=>window.clearTimeout(timer));
 },[state]);
 useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
 useEffect(()=>{
  if(!state)return;
  returnFocus.current=document.activeElement as HTMLElement;
  const frame=requestAnimationFrame(()=>panel.current?.focus({preventScroll:true}));
  return()=>{cancelAnimationFrame(frame);requestAnimationFrame(()=>{if(restore.current&&returnFocus.current?.isConnected&&!returnFocus.current.closest('[inert]'))returnFocus.current.focus({preventScroll:true});});};
 },[Boolean(state)]);
 const processing=state==='processing',phase=waitPhaseOverride??waitPhase,isOnline=onlineOverride??online;
 return <AnimatePresence>{state&&<StudentSurface presentation="backdrop" key="composition-submission" className="cmp-submission-backdrop">
  <motion.div ref={panel} initial={{opacity:0,scale:reduced?1:.94,y:reduced?0:12}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:reduced?1:.97,y:reduced?0:5}} transition={reduced?{duration:.01}:{type:"spring",stiffness:380,damping:28}} role="dialog" aria-modal={reviewMode?undefined:true} aria-labelledby={`${id}-title`} aria-describedby={processing?undefined:`${id}-message`} tabIndex={-1} className="cmp-submission-panel" onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();processing?onCancel():onReturn();}
   if(event.key==='Tab'&&!reviewMode){const nodes=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')||[]);if(!nodes.length){event.preventDefault();panel.current?.focus();return;}const index=nodes.indexOf(document.activeElement as HTMLButtonElement);if(event.shiftKey&&(index<=0)){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&(index<0||index===nodes.length-1)){event.preventDefault();nodes[0]?.focus();}}
  }}>
   <div className="cmp-submission-visual" aria-hidden="true"><AnimatePresence mode="wait" initial={false}>
    {processing?<motion.div key="processing" className="cmp-scan-art" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduced ? .01 : .14}}>
     <span className="cmp-scan-halo"/><span className="cmp-scan-orbit"/><span className="cmp-scan-back"/><span className="cmp-scan-paper"><i/><i/><i/><i/><i/><span className="cmp-scan-beam"/></span><PencilLine className="cmp-scan-pencil" size={25}/><Sparkles className="cmp-scan-spark" size={19}/>
    </motion.div>:<motion.div key={issue} className={`cmp-submission-symbol is-${issue}`} initial={{opacity:0,scale:reduced?1:.9}} animate={{opacity:1,scale:1}} exit={{opacity:0}} transition={{duration:reduced ? .01 : .18}}>{issue==='offline'?<WifiOff size={27}/>:<CircleAlert size={27}/>}</motion.div>}
   </AnimatePresence></div>
   <h2 id={`${id}-title`} role={processing?'status':undefined}>{processing?<><span>正在批改作文</span><span className="cmp-working-dots" aria-hidden="true"><i/><i/><i/></span></>:issue==='offline'?(isOnline?'网络已恢复':'网络连接已断开'):issue==='timeout'?'批改等待超时':issue==='pending'?'批改结果待确认':issue==='unsupported'?'暂时无法按当前设置批改':'这次批改未能完成'}</h2>
   {processing&&<>
    <p className="cmp-wait-expectation" role="status">{phase>=1?'这次批改稍久一些，请再等一会儿。':'预计约需16秒，请稍等片刻。'}</p>
    {phase>=2&&<button type="button" className="cmp-wait-return" onClick={onCancel}>返回作文</button>}
   </>}
   {!processing&&<><p id={`${id}-message`} role="alert">{message}</p>
   <div className="cmp-submission-actions"><button type="button" onClick={onReturn}>{issue==='unsupported'?'返回调整':'返回作文'}</button>{issue!=='unsupported'&&<button type="button" className="cmp-submission-primary" disabled={!isOnline} onClick={onRetry}>{!isOnline?'连接后重试':issue==='pending'||issue==='timeout'?'查询批改结果':'重试批改'}</button>}</div></>}
  </motion.div>
 </StudentSurface>}</AnimatePresence>;
}
