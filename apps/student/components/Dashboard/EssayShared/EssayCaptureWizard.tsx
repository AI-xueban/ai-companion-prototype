import { COMPOSITION_PHOTO_LIMIT } from './compositionPolicy';
import { StudentSelect } from '../../UI/StudentSelect';
import { StudentSurface } from '../../UI/StudentSurface';
import { AnimatePresence } from 'framer-motion';
import { StudentCloseButton } from '../../UI/StudentCloseButton';
import { StudentBackButton } from '../../UI/StudentBackButton';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, Check, ChevronDown, ChevronLeft, Clock, FileText, ImagePlus, PencilLine, RotateCw, ScanLine, Trash2, X, ZoomIn } from 'lucide-react';
import type { HomeworkScenario } from './compositionScenario';
import './EssayCaptureWizard.css';
import { CHINESE_REQUIREMENT, CHINESE_TITLE } from '../ChineseEssay/chineseDemoCase';

export const ESSAY_GRADES = ['一年级','二年级','三年级','四年级','五年级','六年级','七年级','八年级','九年级'];
export type CapturePhoto = { id: string; src: string; width: number; height: number; rotation: number; sample: boolean };
export type WritingRequirement = { photo: CapturePhoto; text: string; sampleText: string };
export type CaptureDraft = { phase: 'requirement' | 'requirement-review' | 'essay' | 'review'; requirement: WritingRequirement | null; photos: CapturePhoto[]; grade: string };
export const newCaptureDraft = (grade: string): CaptureDraft => ({ phase: 'requirement', requirement: null, photos: [], grade });
export const isDemoCapture = (draft: CaptureDraft) => !!draft.requirement?.photo.sample && draft.requirement.text === draft.requirement.sampleText && draft.photos.length === 1 && draft.photos.every(p => p.sample);
const prompts = {
  chinese: CHINESE_REQUIREMENT,
  english: ['Write a speech about learning English.', 'Share your learning experience and give', 'suggestions on English teaching and learning.', 'Address your teacher and classmates.'],
};
function requirementSample(language: 'chinese' | 'english'): WritingRequirement {
  const lines = prompts[language];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540"><rect width="900" height="540" fill="#f7f5ee"/><text x="70" y="85" fill="#78818c" font-size="20" font-family="sans-serif">写作任务 · 演示题目</text><path d="M70 115H830" stroke="#d9d9d2"/><text x="70" y="180" fill="#253b51" font-size="32" font-family="sans-serif">${language === 'chinese' ? CHINESE_TITLE : 'My experience of learning English'}</text>${lines.map((line,i)=>`<text x="70" y="${250+i*45}" fill="#455160" font-size="25" font-family="sans-serif">${line}</text>`).join('')}<text x="70" y="490" fill="#93999e" font-size="18" font-family="sans-serif">原创模拟写作任务，仅用于演示拍摄流程</text></svg>`;
  return { photo: { id: crypto.randomUUID(), src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), width:900, height:540, rotation:0, sample:true }, text:lines.join('\n'), sampleText:lines.join('\n') };
}
export function CapturePaper({ photo }: { photo: CapturePhoto }) {
  const angle = photo.rotation % 360, side = angle === 90 || angle === 270;
  const transform = angle === 90 ? `translate(${photo.height} 0) rotate(90)` : angle === 180 ? `translate(${photo.width} ${photo.height}) rotate(180)` : angle === 270 ? `translate(0 ${photo.width}) rotate(270)` : undefined;
  return <svg className="ec-paper" role="img" aria-label="拍摄照片" viewBox={`0 0 ${side ? photo.height : photo.width} ${side ? photo.width : photo.height}`}><g transform={transform}><image href={photo.src} width={photo.width} height={photo.height}/></g></svg>;
}
async function readCapture(file: File): Promise<CapturePhoto> {
  if (!['image/jpeg','image/png'].includes(file.type)) throw new Error('请选择 JPG 或 PNG 图片。');
  if (file.size > 2 * 1024 * 1024) throw new Error('单张图片请小于 2 MB。');
  return new Promise((resolve,reject)=> {
    const reader = new FileReader(); reader.onerror = ()=>reject(new Error('图片读取失败，请重试。'));
    reader.onload = ()=> { const src = String(reader.result), image = new Image(); image.onerror = ()=>reject(new Error('无法打开图片。'));
      image.onload = ()=> { if (Math.min(image.width,image.height)<32 || Math.max(image.width,image.height)>5120) reject(new Error('图片尺寸需在 32—5120 像素之间。')); else resolve({id:crypto.randomUUID(),src,width:image.width,height:image.height,rotation:0,sample:false}); }; image.src=src;
    }; reader.readAsDataURL(file);
  });
}
export function EssayCaptureWizard({ language, sample, draft, onChange, onSubmit, onBack, onHistory, onScenarioChange }: {
  language:'chinese'|'english'; sample:{src:string;width:number;height:number}; draft:CaptureDraft; onChange:React.Dispatch<React.SetStateAction<CaptureDraft>>; onSubmit:()=>void; onBack:()=>void; onHistory:()=>void; onScenarioChange:(scenario:HomeworkScenario)=>void;
}) {
  const [sampleRequirement] = useState(()=>requirementSample(language));
  const [page,setPage] = useState(0), [replace,setReplace] = useState<number|null>(null), [busy,setBusy] = useState(false), [error,setError] = useState('');
  const [panel,setPanel] = useState<'requirement'|'zoom'|null>(null);
  const fileRef=useRef<HTMLInputElement>(null), cameraRef=useRef<HTMLInputElement>(null), modalRef=useRef<HTMLDivElement>(null);
  const requirementPhase=draft.phase.startsWith('requirement'), capturing=draft.phase==='requirement'||draft.phase==='essay';
  const phaseIndex=requirementPhase ? 0 : draft.phase==='essay' ? 1 : 2;
  const sampleEssay:CapturePhoto={id:'essay-sample',...sample,rotation:90,sample:true};
  const displayed=requirementPhase ? (capturing ? sampleRequirement.photo : draft.requirement?.photo) : (capturing ? sampleEssay : draft.photos[page]);
  useEffect(()=> { if(page>=draft.photos.length) setPage(Math.max(0,draft.photos.length-1)); },[page,draft.photos.length]);
  useEffect(()=> {
    if(!panel) return; const previous=document.activeElement as HTMLElement|null; const modal=modalRef.current; modal?.querySelector<HTMLButtonElement>('button')?.focus();
    const onKey=(e:KeyboardEvent)=> { if(e.key==='Escape')setPanel(null); if(e.key!=='Tab'||!modal)return; const items=Array.from(modal.querySelectorAll<HTMLElement>('button,textarea,[tabindex="0"]')).filter(x=>x.getClientRects().length); const first=items[0],last=items[items.length-1]; if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();} };
    window.addEventListener('keydown',onKey); return()=>{window.removeEventListener('keydown',onKey);previous?.focus();};
  },[panel]);
  const update=(patch:Partial<CaptureDraft>)=>{onChange(d=>({...d,...patch}));setError('');};
  const capture=(photo:CapturePhoto, reqText='')=> {
    if(requirementPhase){update({requirement:{photo,text:reqText,sampleText:photo.sample?sampleRequirement.sampleText:''},phase:'requirement-review'});}
    else { const index=replace??draft.photos.length; if(index>=COMPOSITION_PHOTO_LIMIT){setError(`同一篇作文最多 ${COMPOSITION_PHOTO_LIMIT} 页。`);return;} const next=[...draft.photos]; next[index]=photo; update({photos:next,phase:'review'});setPage(index);setReplace(null); }
  };
  const importPhoto=async(files:FileList|null)=> { if(!files?.length)return;setBusy(true);setError('');try{capture(await readCapture(files[0]));}catch(e){setError(e instanceof Error?e.message:'图片读取失败');}finally{setBusy(false);} };
  const back=()=> { setError(''); if(panel){setPanel(null);return;} if(draft.phase==='requirement') { onBack(); } else if(draft.phase==='requirement-review')update({phase:'requirement'}); else if(draft.phase==='essay')update({phase:'requirement-review'}); else {setReplace(page);update({phase:'essay'});} };
  const rotate=()=> { if(!displayed)return; if(requirementPhase)update({requirement:{...draft.requirement!,photo:{...displayed,rotation:(displayed.rotation+90)%360}}});else update({photos:draft.photos.map((p,i)=>i===page?{...p,rotation:(p.rotation+90)%360}:p)}); };
  return <div className="ec-root">
    <input type="file" hidden accept="image/jpeg,image/png" ref={fileRef} onChange={e=>{void importPhoto(e.target.files);e.target.value='';}}/>
    <input type="file" hidden accept="image/jpeg,image/png" capture="environment" ref={cameraRef} onChange={e=>{void importPhoto(e.target.files);e.target.value='';}}/>
    <div className="ec-screen" inert={!!panel}>
      <header className="ec-header"><StudentBackButton onClick={back} aria-label="返回上一步"/><nav aria-label="智阅作业场景">{(['homework','chinese','english'] as const).map((s,i)=><button key={s} aria-pressed={language===s} onClick={()=>onScenarioChange(s)}>{['作业检查','中文作文批改','英语作文批改'][i]}</button>)}</nav><button onClick={onHistory}><Clock size={16}/>批改记录</button></header>
      <ol className="ec-steps" aria-label="作文批改步骤">{['拍写作要求','拍作文正文','确认批改'].map((label,i)=><li key={label} aria-current={i===phaseIndex?'step':undefined} className={i<phaseIndex?'is-done':''}><span>{i<phaseIndex?<Check size={12}/>:i+1}</span>{label}</li>)}</ol>
      <main className={`ec-main ${capturing?'is-camera':''}`}>
        <div className="ec-photo-area">{displayed?<CapturePaper photo={displayed}/>:<div className="ec-empty"><FileText size={32}/>请拍摄作文正文</div>}</div>
        {capturing ? <div className="ec-shutter-area"><button className="ec-shutter" disabled={busy} aria-label={requirementPhase?'拍摄写作要求':'拍摄作文正文'} onClick={()=>capture(requirementPhase?sampleRequirement.photo:sampleEssay,requirementPhase?sampleRequirement.text:'')}><span/></button><small>{requirementPhase?'拍要求':'拍正文'}</small></div> : <div className="ec-tools"><button onClick={()=>setPanel('zoom')}><ZoomIn size={16}/>放大</button><button onClick={rotate}><RotateCw size={16}/>旋转</button><button onClick={()=>{if(!requirementPhase)setReplace(page);update({phase:requirementPhase?'requirement':'essay'});}}><ScanLine size={16}/>重拍</button>{!requirementPhase&&<button onClick={()=>{const next=draft.photos.filter((_,i)=>i!==page);update({photos:next,...(!next.length?{phase:'essay' as const}:{})});setReplace(null);}}><Trash2 size={16}/>删除</button>}</div>}
        {!capturing&&!requirementPhase&&<div className="ec-pages">{draft.photos.length>1&&draft.photos.map((p,i)=><button key={p.id} aria-label={`查看第${i+1}页作文`} aria-pressed={page===i} onClick={()=>setPage(i)}>{i+1}</button>)}{draft.photos.length<5&&!draft.photos.some(p=>p.sample)&&<button onClick={()=>{setReplace(null);update({phase:'essay'});}}><ImagePlus size={14}/>继续拍下一页</button>}</div>}
      </main>
      {error&&<p className="ec-error" role="alert">{error}</p>}
      <footer className="ec-footer">
        {capturing ? <><div className="ec-instruction"><strong>{requirementPhase?'先拍题目、材料和写作要求':'请拍清作文标题和完整正文'}</strong><small>演示取景 · {requirementPhase?'原创模拟写作任务':'点击快门使用作文样张'}</small></div><button disabled={busy} onClick={()=>fileRef.current?.click()}><ImagePlus size={16}/>相册</button><button disabled={busy} onClick={()=>cameraRef.current?.click()}><Camera size={16}/>{busy?'读取中…':'使用相机'}</button></> : requirementPhase ? <><div className="ec-instruction"><strong><Check size={15}/>写作要求已拍摄</strong><small>{draft.requirement?.photo.sample?'演示题目 · 可查看并修改要求':'照片已保留，文字识别待接入'}</small></div><button onClick={()=>setPanel('requirement')}><PencilLine size={16}/>查看 / 修改</button><button className="ec-primary" onClick={()=>{setReplace(null);update({phase:draft.photos.length?'review':'essay'});}}>{draft.photos.length?'保存要求，返回确认':'确认要求，拍作文'}<ArrowRight size={16}/></button></> : <><div className="ec-grade"><label>批改年级<span><StudentSelect aria-label="批改年级" value={draft.grade} onValueChange={choiceValue=>update({grade:choiceValue})}>{Array.from(new Set([...ESSAY_GRADES,draft.grade])).map(g=><option key={g}>{g}</option>)}</StudentSelect><ChevronDown size={14}/></span></label><small>默认学生年级，可修改本次批改年级</small></div><button className="ec-requirement-link" onClick={()=>setPanel('requirement')}><FileText size={16}/>写作要求<Check size={13}/></button><button className="ec-primary" disabled={!draft.requirement||!draft.photos.length||busy} onClick={onSubmit}>开始批改<ArrowRight size={16}/></button></>}
      </footer>
    </div>
    <AnimatePresence>{panel&&<StudentSurface presentation="backdrop" className="ec-overlay" onClick={e=>{if(e.target===e.currentTarget)setPanel(null);}}><StudentSurface className={`ec-dialog ${panel==='zoom'?'ec-zoom':''}`} role="dialog" aria-modal="true" aria-label={panel==='zoom'?'放大照片':'写作要求'} ref={modalRef}><header><h2>{panel==='zoom'?'照片预览':'写作要求'}</h2><StudentCloseButton aria-label="关闭面板" onClick={()=>setPanel(null)}/></header><div className="ec-dialog-body">{panel==='zoom' ? displayed&&<CapturePaper photo={displayed}/> : draft.requirement&&<><div className="ec-requirement-photo"><CapturePaper photo={draft.requirement.photo}/></div><label>要求文字 <small>{draft.requirement.photo.sample?'示例文字，可校对修改':'识别待接入，可手动补充'}</small><textarea aria-label="写作要求文字" value={draft.requirement.text} maxLength={1000} onChange={e=>update({requirement:{...draft.requirement!,text:e.target.value}})} placeholder="可补充题目、写作要点或字数要求"/></label></>}</div><footer>{panel==='requirement'&&<button onClick={()=>{setPanel(null);update({phase:'requirement'});}}>重拍写作要求</button>}<button className="ec-primary" onClick={()=>setPanel(null)}>完成</button></footer></StudentSurface></StudentSurface>}</AnimatePresence>
  </div>;
}
