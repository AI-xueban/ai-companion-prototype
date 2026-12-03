import { COMPOSITION_PHOTO_LIMIT } from './compositionPolicy';
import { CompositionQuotaControl } from './CompositionQuotaControl';
import { AnimatePresence } from 'framer-motion';
import { StudentSurface } from '../../UI/StudentSurface';
import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Clock, Flashlight, LoaderCircle, X, ArrowLeft, ArrowRight } from 'lucide-react';
import { StudentBackButton } from '../../UI/StudentBackButton';
import { CompositionCaptureSettings } from './CompositionCaptureSettings';
import type { CompositionQuota } from '../../../services/compositionQuota';
import { type Input, type Language, type Photo, type Sample } from './compositionModel';
import './CompositionCamera.css';

type Props={demoCapture?:boolean;open:boolean;submitting?:boolean;sample:Sample|null;language:Language;input:Input;page:number;setPage:(index:number)=>void;quota:CompositionQuota|null;quotaError:string;error:string;onRetryQuota:()=>void;onDemoQuota:(remaining:number)=>Promise<void>;onClose:()=>void;onHistory:()=>void;onCapture:(photos:Photo[],sample:Sample|null)=>Promise<void>;onChange:(patch:Partial<Input>)=>void;onStart:()=>void};
export function CompositionCamera({demoCapture=false,open,submitting=false,sample,language,input,page,setPage,quota,quotaError,error,onRetryQuota,onDemoQuota,onClose,onHistory,onCapture,onChange,onStart}:Props){
 const video=useRef<HTMLVideoElement>(null),track=useRef<MediaStreamTrack|null>(null),locked=useRef(false),shutter=useRef<HTMLButtonElement>(null);
 const [ready,setReady]=useState(false),[cameraError,setCameraError]=useState(''),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0),[torch,setTorch]=useState(false),[torchSupported,setTorchSupported]=useState(false),[reviewing,setReviewing]=useState(false);
 const cn=language==='chinese',limit=COMPOSITION_PHOTO_LIMIT,count=input.photos.length,atLimit=count>=limit,exhausted=quota?.remaining===0,blocked=!quota||exhausted||!!quotaError;
 const showPaper=!!sample&&(count===0||demoCapture)&&!atLimit;
 const reviewPhoto=reviewing||submitting?input.photos[page]:null;
 useEffect(()=>{if(!open||!count)setReviewing(false);},[open,count]);
 useEffect(()=>{
  if(!open||blocked)return;setCameraError('');setReady(Boolean(sample));setTorch(false);setTorchSupported(false);
  if(sample)return;
  let cancelled=false,stream:MediaStream|null=null;
  void(async()=>{try{
   if(!navigator.mediaDevices?.getUserMedia)throw new Error('当前环境无法使用相机，请在支持相机的浏览器中打开。');
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false});
   if(cancelled){stream.getTracks().forEach(item=>item.stop());return;}
   track.current=stream.getVideoTracks()[0];setTorchSupported(Boolean((track.current?.getCapabilities?.() as MediaTrackCapabilities&{torch?:boolean})?.torch));
   if(video.current){video.current.srcObject=stream;await video.current.play();if(!cancelled)setReady(true);}
  }catch(cause){if(cancelled)return;setCameraError(cause instanceof DOMException&&cause.name==='NotAllowedError'?'相机权限未开启，请允许使用相机后重试。':cause instanceof DOMException&&cause.name==='NotFoundError'?'没有找到可用相机，请连接相机后重试。':cause instanceof Error?cause.message:'相机暂时无法打开，请重试。');}})();
  return()=>{cancelled=true;stream?.getTracks().forEach(item=>item.stop());track.current=null;};
 },[open,sample,attempt,blocked]);
 const toggleTorch=async()=>{try{await track.current?.applyConstraints({advanced:[{torch:!torch} as MediaTrackConstraintSet]});setTorch(value=>!value);}catch{setCameraError('补光灯暂时无法打开，请调整环境光线后拍摄。');}};
 const shoot=async()=>{
  if(locked.current||!ready||blocked||atLimit)return;locked.current=true;setBusy(true);setCameraError('');
  try{
   let photo:Photo;
   if(sample)photo={...sample.photo};
   else{
    const node=video.current;if(!node?.videoWidth||!node.videoHeight)throw new Error('相机尚未准备好，请稍后再拍。');
    const scale=Math.min(1,2400/Math.max(node.videoWidth,node.videoHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(node.videoWidth*scale);canvas.height=Math.round(node.videoHeight*scale);
    const context=canvas.getContext('2d');if(!context)throw new Error('照片未能保存，请重新拍摄。');context.drawImage(node,0,0,canvas.width,canvas.height);
    const src=canvas.toDataURL('image/jpeg',.92),bytes=Uint8Array.from(atob(src.split(',')[1]),char=>char.charCodeAt(0)),digest=await crypto.subtle.digest('SHA-256',bytes);
    photo={id:crypto.randomUUID(),src,width:canvas.width,height:canvas.height,name:'拍摄的作文',sha256:Array.from(new Uint8Array(digest)).map(value=>value.toString(16).padStart(2,'0')).join('')};
   }
   await onCapture([photo],sample);setReviewing(false);
  }catch(cause){setCameraError(cause instanceof Error?cause.message:'照片未能保存，请重新拍摄。');}finally{setBusy(false);locked.current=false;}
 };
 const reorder=(offset:number)=>{const to=page+offset;if(to<0||to>=count)return;const photos=[...input.photos];[photos[page],photos[to]]=[photos[to],photos[page]];onChange({photos});setPage(to);};
 return <AnimatePresence>{open&&<StudentSurface key="composition-continuous-capture" presentation="backdrop" className={`cmp-capture-workspace${cn?' is-chinese':''}${count?' has-pages':''}${exhausted?' is-exhausted':''}`} aria-label={cn?'中文作文拍摄':'英文作文拍摄'}>
  <header className="cmp-capture-top"><StudentBackButton onClick={onClose} aria-label="返回学习工作台"/><h1>{cn?'中文作文批改':'英文作文批改'}</h1><CompositionQuotaControl quota={quota} error={quotaError} disabled={busy} onChange={onDemoQuota}/><button className="cmp-capture-history" onClick={onHistory}><Clock size={16}/>批改记录</button></header>
  <section className="cmp-live-frame" aria-label="作文取景区">
   {(!blocked||reviewPhoto)&&<>{sample?showPaper&&!reviewing&&<img className="cmp-sample-view" src={sample.photo.src} alt="作文取景"/>:<video ref={video} playsInline muted autoPlay style={reviewing?{visibility:'hidden'}:undefined}/>}{reviewPhoto&&<img className="cmp-captured-preview" src={reviewPhoto.src} alt={`已拍作文第 ${page+1} 页`}/>}
   <span className="cmp-live-label">{reviewPhoto?`已拍第 ${page+1} 页`:atLimit?'已达页数上限':`拍摄第 ${count+1} 页`}</span><div className="cmp-camera-guides" aria-hidden="true"><i/><i/><i/><i/></div>{reviewing&&<button className="cmp-return-capture" onClick={()=>{setReviewing(false);shutter.current?.focus();}}>返回拍摄</button>}{sample&&!demoCapture&&count>0&&!reviewPhoto&&<span className="cmp-next-page-hint">已拍 {count} 页，拍齐后可开始批改</span>}</>}
   {blocked&&!reviewPhoto?<div className="cmp-capture-notice" role="status"><Clock size={28}/><h2>{exhausted?'今日批改次数已用完':quotaError?'暂时无法读取次数':'正在读取次数…'}</h2><p>{exhausted?'每天可批改 2 次，明天再来吧。':quotaError||'请稍候'}</p>{quotaError&&<button onClick={onRetryQuota}>重试</button>}</div>:!ready&&!cameraError&&<div className="cmp-capture-notice" role="status"><LoaderCircle className="cmp-spinner"/>正在打开相机…</div>}
  </section>
  {!exhausted&&<div className="cmp-shoot-controls" aria-label="拍摄操作">{torchSupported&&!blocked&&<button className="cmp-light" aria-label={torch?'关闭补光灯':'打开补光灯'} aria-pressed={torch} onClick={()=>void toggleTorch()}><Flashlight size={20}/></button>}<button ref={shutter} className="cmp-round-shutter" aria-label={reviewing?'返回拍摄':'拍照'} disabled={!ready||busy||blocked||atLimit} onClick={()=>reviewing?setReviewing(false):void shoot()}><span/></button><span>{atLimit?'已达页数上限':reviewing?'返回拍摄':'拍照'}</span></div>}
  {(cameraError||error)&&<div className="cmp-capture-error" role="alert"><span>{cameraError||error}</span>{cameraError&&<button onClick={()=>{setCameraError('');setAttempt(value=>value+1);}}>重新取景</button>}</div>}
  {count>0?<footer className="cmp-capture-dock" aria-label="作文页数与批改设置">
   <div className={`cmp-dock-pages${count===1?' is-single':''}`} aria-label="已拍作文页">{input.photos.map((photo,index)=><div key={photo.id} className={`cmp-dock-page${reviewing&&page===index?' selected':''}`}><button className="cmp-dock-thumbnail" aria-label={`选择第 ${index+1} 页`} aria-pressed={reviewing&&page===index} onClick={()=>{setPage(index);setReviewing(true);setCameraError('');}}><img src={photo.src} alt=""/><span>{index+1}</span></button><button className="cmp-dock-delete" aria-label={`删除第 ${index+1} 页作文`} title="删除本页" disabled={busy} onClick={()=>{onChange({photos:input.photos.filter((_,i)=>i!==index),sampleId:null});setReviewing(false);setCameraError('');}}><X size={13}/></button></div>)}</div>
   <div className="cmp-dock-count"><strong>已拍 {count} 页</strong><small>最多 {limit} 页</small></div>
   {count>1&&<div className="cmp-dock-order"><button aria-label="当前页前移" disabled={page===0} onClick={()=>reorder(-1)}><ArrowLeft size={15}/></button><button aria-label="当前页后移" disabled={page===count-1} onClick={()=>reorder(1)}><ArrowRight size={15}/></button></div>}
   {!exhausted&&<div className="cmp-capture-settings">
    <CompositionCaptureSettings language={language} input={input} onChange={patch=>{setCameraError('');onChange(patch);}} disabled={busy}/>
    <button className="cmp-start-grading" disabled={blocked||busy} onClick={onStart}>{exhausted?'明天再来':'开始批改'}<ChevronRight size={17}/></button>
   </div>}
  </footer>:!exhausted&&<p className="cmp-capture-intro">拍清标题、正文和页边，拍好后可继续添加下一页</p>}
 </StudentSurface>}</AnimatePresence>;
}
