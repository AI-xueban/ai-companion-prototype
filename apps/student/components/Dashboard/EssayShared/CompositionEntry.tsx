import { COMPOSITION_PHOTO_LIMIT } from './compositionPolicy';
import React from 'react';
import { ArrowRight, ArrowLeft, Camera, Clock, FileText, Plus, X, ZoomIn } from 'lucide-react';
import { StudentSelect } from '../../UI/StudentSelect';
import type { CompositionQuota } from '../../../services/compositionQuota';
import { CHINESE_GRADES, ENGLISH_GRADES, type Input, type Language } from './compositionModel';
import './CompositionEntry.css';

type Props={language:Language;input:Input;page:number;setPage:(page:number)=>void;recorded:boolean;revision:boolean;quota:CompositionQuota|null;quotaError:string;onRetryQuota:()=>void;onChange:(patch:Partial<Input>)=>void;onCapture:(replace?:number|null)=>void;onPreview:()=>void;onStart:()=>void};
export function CompositionEntry({language,input,page,setPage,recorded,revision,quota,quotaError,onRetryQuota,onChange,onCapture,onPreview,onStart}:Props) {
 const cn=language==='chinese',limit=COMPOSITION_PHOTO_LIMIT,photo=input.photos[page],exhausted=quota?.remaining===0,blocked=!quota||exhausted||!!quotaError;
 return <main className={`cmp-entry-stage ${photo?'has-photo':''}`}>
  {!photo?<section className="cmp-start-card" aria-label="拍摄作文">
   <div className="cmp-start-art" aria-hidden="true">{exhausted?<Clock size={54} strokeWidth={1.2}/>:<><FileText size={56} strokeWidth={1.2}/><span><Camera size={22} strokeWidth={1.6}/></span></>}</div>
   <h2>{exhausted?'今日批改次数已用完':'拍下写好的作文'}</h2><p>{quotaError|| (exhausted?`${cn?'中文':'英文'}作文每天可批改 2 次，明天 00:00 恢复。`:'让标题、正文和页边完整入镜')}</p>
   {quotaError?<button className="cmp-primary" onClick={onRetryQuota}>重试读取次数</button>:<button className="cmp-primary" disabled={blocked} onClick={()=>onCapture()}><Camera size={20}/>{exhausted?'明天再来':'拍摄作文'}</button>}
   <small>{exhausted?'已有批改记录仍可查看':quota?'一页一拍 · 最多 '+limit+' 页':'正在读取今日次数…'}</small>
  </section>:<div className="cmp-capture-review">
   <section className="cmp-sheet-card" aria-label="整篇作文照片">
    <header><h2>检查作文照片</h2><span>第 {page+1} 页</span><button onClick={onPreview}><ZoomIn size={17}/>放大查看</button><button disabled={blocked} onClick={()=>onCapture(page)}><Camera size={17}/>重拍本页</button></header>
    <div className="cmp-photo-canvas"><div className="cmp-page-frame" style={{aspectRatio:`${photo.width}/${photo.height}`}}>
     <button className="cmp-sheet-preview" aria-label={`放大查看第 ${page+1} 页作文`} onClick={onPreview}><img src={photo.src} alt={`已拍作文第 ${page+1} 页`}/></button>
     <button className="cmp-page-delete" aria-label={`删除第 ${page+1} 页作文`} title="删除本页" onClick={()=>onChange({photos:input.photos.filter((_,index)=>index!==page),sampleId:null})}><X size={19}/></button>
    </div></div>
   </section>
   <div className="cmp-review-bottom"><section className="cmp-pages-bar" aria-label="管理作文页数">
    <div className="cmp-pages-count"><strong>已拍 {input.photos.length} 页</strong><small>最多 {limit} 页</small></div>
    <div className="cmp-pages-list" aria-label="已拍作文页">{input.photos.map((item,index)=><button key={item.id} aria-label={`查看第 ${index+1} 页`} aria-pressed={page===index} onClick={()=>setPage(index)}><img src={item.src} alt=""/><span>{index+1}</span></button>)}</div>
    <button className="cmp-add-page" disabled={blocked||input.photos.length>=limit} onClick={()=>onCapture()}><Plus size={22}/><span>{input.photos.length>=limit?'已达页数上限':'添加一页'}</span></button>
    {input.photos.length>1&&<div className="cmp-page-order"><button aria-label="当前页前移" disabled={page===0} onClick={()=>{const photos=[...input.photos];[photos[page-1],photos[page]]=[photos[page],photos[page-1]];onChange({photos});setPage(page-1);}}><ArrowLeft size={17}/></button><button aria-label="当前页后移" disabled={page===input.photos.length-1} onClick={()=>{const photos=[...input.photos];[photos[page],photos[page+1]]=[photos[page+1],photos[page]];onChange({photos});setPage(page+1);}}><ArrowRight size={17}/></button></div>}
   </section>
   <section className="cmp-confirm-settings" aria-label="批改设置与开始批改">
    <h2 className="cmp-visually-hidden">批改设置</h2>
    {recorded?<dl className="cmp-confirm-values"><div><dt>{cn?'年级':'批改标准'}</dt><dd>{cn?CHINESE_GRADES[Number(input.grade)]||input.grade:input.grade==='KET'?'KET':input.grade}</dd></div>{cn&&<div><dt>评语模式</dt><dd>{input.comment==='1'?'鼓励型':input.comment==='2'?'建议型':'通用'}</dd></div>}</dl>:<>
     <label>{cn?'年级':'年级 / 考试'}<StudentSelect aria-label={cn?'年级':'年级 / 考试'} value={input.grade} onValueChange={grade=>onChange({grade})}>{(cn?CHINESE_GRADES:ENGLISH_GRADES).map((grade,index)=><option key={grade} value={cn?String(index):grade}>{grade}</option>)}</StudentSelect></label>
     {cn&&<label>评语模式<StudentSelect aria-label="评语模式" value={input.comment} onValueChange={comment=>onChange({comment})}><option value="1">鼓励 · 2 个优点 + 1 条建议</option><option value="2">建议 · 2 个优点 + 2 条建议</option><option value="3">通用</option></StudentSelect></label>}
     <label className="cmp-confirm-optimize"><input type="checkbox" checked={input.preprocess} onChange={event=>onChange({preprocess:event.target.checked})}/><span>优化作文图片</span></label>
    </>}
    {revision&&<p className="cmp-confirm-revision">在纸面修改后重拍，保留这次修改的记录。</p>}
    {exhausted&&<p className="cmp-quota-message" role="status">今日{cn?'中文':'英文'}作文批改次数已用完，明天可再次拍照批改。</p>}
    {quotaError&&<p className="cmp-quota-message" role="alert">{quotaError}<button onClick={onRetryQuota}>重试</button></p>}
    <button className="cmp-primary cmp-confirm-submit" disabled={blocked} onClick={onStart}>{exhausted?'明天再来':'开始批改'}{!exhausted&&<ArrowRight size={18}/>}</button>
   </section></div>
  </div>}
 </main>;
}
