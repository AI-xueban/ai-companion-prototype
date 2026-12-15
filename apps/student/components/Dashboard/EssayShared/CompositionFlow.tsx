import type {FeedbackPreviewState} from './englishFeedbackPolicy';
import {CompositionCompletionFeedback,CompositionScorePreview} from './CompositionScoreFeedback';
import {compositionScoreMaximum} from './scoreEncouragementPolicy';
import { CompositionChineseMeaning } from './CompositionEnglishGloss';
import { submissionDemoView, type SubmissionDemoState, boundaryHistory, boundaryPhoto, boundaryReport, CompositionBoundaryPanel, type CompositionDemoScenario } from './compositionBoundaryDemo';
import { COMPOSITION_PHOTO_LIMIT } from './compositionPolicy';
import { CompositionFurtherReview } from './CompositionFurtherReview';
import { CompositionSubmission, type SubmissionIssue } from './CompositionSubmission';
import { CompositionHistory } from './CompositionHistory';
import { CompositionAnchoredPaper } from './CompositionAnchoredPaper';
import { CompositionCorrectedEssay, CompositionDraft, CompositionDraftAction } from './CompositionDraft';
import { consumeCompositionQuota, setCompositionDemoRemaining } from '../../../services/compositionQuota';
import { useCompositionQuota } from './useCompositionQuota';
import { readCompositionGrade, saveCompositionGrade } from '../../../services/compositionPreferences';
import { CompositionCamera } from './CompositionCamera';
import { CompositionMarkdown } from './CompositionMarkdown';
import { CompositionImagePreview, CompositionPaper } from './CompositionPaper';
import { StudentBackButton } from '../../UI/StudentBackButton';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Check, CircleAlert, ChevronLeft, ChevronRight, Clock, FileText, LoaderCircle, Sparkles, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import type { HomeworkScenario } from './compositionScenario';
import type { ChineseData } from './algorithmTypes';
import { tabletLocalStorage } from '../../../services/tabletStorage';

import { Analysis, Summary } from './CompositionDetails';
import { CHINESE_GRADES, chineseGradeLabel, ENGLISH_GRADES, SAMPLES, noteDraftChange, isSampleInput, locationBoxes, newInput, normalizeCompositionData, notePage, notesFor, sampleFor, validateCompositionInput, type CompositionReport, type Input, type Language, type Note, type Photo } from './compositionModel';
import './CompositionFlow.css';
import './CompositionEntry.css';
import './CompositionReading.css';

// Recorded-result replay simulates the user-observed 16s latency; no live service or minimum display time.
const RECORDED_COMPOSITION_DELAY_MS=16000;
type Step='input'|'processing'|'error'|'report'|'history';
function readHistory(key:string,language:Language):CompositionReport[] {
 try {const value=JSON.parse(tabletLocalStorage.getItem(key)||'[]');if(Array.isArray(value))return value.filter(r=>r?.language===language&&typeof r.id==='string'&&r.input&&r.data?.original_essay_info&&r.data?.overall_result).map(r=>({...r,data:normalizeCompositionData(language,r.data)}));}catch{}
 return [];
}
function legacyHistory(language:Language,userId:string):CompositionReport[] {
 try {
  const cn=language==='chinese',key=`${cn?'chinese-essay-elephant':'english-essay-learning'}-v2:${userId}`;
  const old=JSON.parse(tabletLocalStorage.getItem(key)||'[]');if(!Array.isArray(old))return [];
  return old.filter(r=>r?.response?.data?.original_essay_info&&r.response.data.overall_result).map(r=>{
   const sample=SAMPLES.find(s=>s.id===(cn?'cn-recorded':'en-recorded'))!;
   return {id:r.id,groupId:r.groupId||r.id,version:r.version||1,language,title:r.meta?.title||r.draft?.title||sample.title,createdAt:typeof r.createdAt==='number'?r.createdAt:new Date(r.createdAt).getTime(),sampleId:sample.id,data:normalizeCompositionData(language,r.response.data),input:{...newInput(language),sampleId:sample.id,photos:cn?r.photos.map((p:Photo)=>({...p,name:'历史作文照片'})):[sample.photo],grade:cn?String(Math.max(0,CHINESE_GRADES.findIndex(g=>g===r.meta?.grade))):r.draft?.grade||'KET'}};
  });
 }catch{return [];}
}

function AnnotationCounts({notes}:{notes:Note[]}) {
 const errors=notes.filter(note=>note.kind==='error').length,highlights=notes.filter(note=>note.kind==='highlight').length;
 return <span className="cmp-annotation-counts"><span className="is-error" role="img" aria-label={`纠错${errors}条`} title={`纠错 ${errors} 条`}><CircleAlert size={12} aria-hidden="true"/>{errors}</span><span className="is-highlight" role="img" aria-label={`亮点${highlights}处`} title={`亮点 ${highlights} 处`}><Sparkles size={12} aria-hidden="true"/>{highlights}</span></span>;
}
function NoteExcerpt({note,inlineSpelling,report}:{note:Note;inlineSpelling:boolean;report:CompositionReport}) {
 const change=report.language==='english'&&note.kind==='error'&&(!note.quote||note.after==='')?noteDraftChange(report,note):null;
 if(change){
  const paragraph=report.data.original_essay_info.original_paragraph_list[change.paragraph];
  const sentence=report.data.original_essay_info.original_sentence_list[note.sentenceOrder??-1]?.original_text;
  let sentenceStart=sentence?paragraph.indexOf(sentence):-1;
  while(sentence&&sentenceStart>=0&&sentenceStart+sentence.length<change.start)sentenceStart=paragraph.indexOf(sentence,sentenceStart+1);
  const hasSentence=!!sentence&&sentenceStart>=0&&sentenceStart<=change.start&&change.start+change.before.length<=sentenceStart+sentence.length;
  const start=hasSentence?sentenceStart:Math.max(0,change.start-45),end=hasSentence?sentenceStart+sentence.length:Math.min(paragraph.length,change.start+change.before.length+45);
  const left=(!hasSentence&&start?'…':'')+paragraph.slice(start,change.start),right=paragraph.slice(change.start+change.before.length,end)+(!hasSentence&&end<paragraph.length?'…':'');
  return <div className="cmp-context-correction"><p className="cmp-change-instruction">{change.before?<>删去 <b>{change.before}</b></>:<>补上 <b>{note.after}</b></>}</p>{report.language==='english'&&<CompositionChineseMeaning text={change.before||note.after||''}/>}<small>{hasSentence?'原句':'原文片段'}</small><blockquote>{left}{change.before?<del>{change.before}</del>:<span className="cmp-insertion-slot">缺词</span>}{right}</blockquote><small>修改后</small><blockquote>{left}{change.after&&<ins>{change.after}</ins>}{right}</blockquote></div>;
 }
 const inline=inlineSpelling&&note.after!==undefined&&note.after!=='UNK';
 return <>
  <blockquote className={inline?'cmp-inline-correction':undefined}>
   {inline?<><span className="cmp-wrong-word">{note.sourceQuote??note.quote}</span><ArrowRight size={14} aria-hidden="true"/><span className="cmp-correct-word">{note.after||'删除此处'}</span></>:(note.sourceQuote??note.quote)||'在此处插入'}
  </blockquote>
  {report.language==='english'&&<CompositionChineseMeaning text={note.sourceQuote??note.quote}/>}
  {note.sourceQuote&&note.sourceQuote!==note.quote&&<small>所在句：{note.quote}</small>}
  {!inline&&note.after!==undefined&&<p className="cmp-replacement"><ArrowRight size={14}/><span>{note.after==='UNK'?'未提供修改结果，请核对原文':note.after||'删除此处'}{report.language==='english'&&note.after&&<CompositionChineseMeaning text={note.after}/>}</span></p>}
 </>;
}
function MarkedParagraph({text,note}:{text:string;note:Note|null}) {
 if(!note)return <>{text}</>;
 const quote=note.sourceQuote??note.quote,start=note.start??text.indexOf(quote);
 if(!Number.isInteger(start)||start<0||start>text.length||text.slice(start,start+quote.length)!==quote)return <>{text}</>;
 return <>{text.slice(0,start)}<mark aria-label={quote?undefined:'插入位置'}>{quote||'│'}</mark>{text.slice(start+quote.length)}</>;
}
function Original({report,notes,selected,onSelect,page,setPage,paragraph}:{report:CompositionReport;notes:Note[];selected:Note|null;onSelect:(n:Note)=>void;page:number;setPage:(n:number)=>void;paragraph:number|null}) {
 const [imageFailed,setImageFailed]=useState(false),[preview,setPreview]=useState(false);
 const textRefs=useRef<Record<number,HTMLParagraphElement|null>>({});
 const photos=report.input.photos,photo=photos[page],paras=report.data.original_essay_info.original_paragraph_list,source=photos.length?'image':'text';
 useEffect(()=>{setImageFailed(false);},[page,photo?.src]);
 useEffect(()=>{if(source==='text')textRefs.current[selected?.paragraph??paragraph??-1]?.scrollIntoView({block:'center'});},[selected,source,paragraph]);
 return <section className="cmp-original" aria-label="作文原文"><div className="cmp-original-view-controls" role="group" aria-label="原文查看设置"><span className="cmp-original-standard">{report.language==='chinese'?chineseGradeLabel(report.input.grade):`批改标准：${report.input.grade}`}</span></div><div className={`cmp-original-scroll ${source==='image'?'cmp-original-image-stage':''}`}>
 {source==='image'&&photo?!imageFailed?<CompositionAnchoredPaper photo={photo} language={report.language} notes={notes} selected={selected} page={page} zoom={1} onSelect={onSelect} onError={()=>setImageFailed(true)}/>:<div className="cmp-empty"><FileText/><p>图片暂时无法打开，请重试。</p><button onClick={()=>setImageFailed(false)}>重新加载图片</button></div>:<article className="cmp-text-paper"><h2>{report.title}</h2><small>识别正文 · 保留原文</small>{paras.map((text,i)=><p key={i} ref={el=>{textRefs.current[i]=el;}} className={selected?.paragraph===i||paragraph===i?'active':''}><span className="cmp-paragraph-number">{i+1}</span><MarkedParagraph text={text} note={selected?.paragraph===i?selected:null}/></p>)}</article>}
 </div><div className="cmp-original-tools" role="group" aria-label="原文阅读工具"><div className="cmp-page-controls" aria-label="作文页码">{photos.length>1&&<button type="button" aria-label="上一页作文" disabled={page===0} onClick={()=>setPage(page-1)}><ChevronLeft size={14}/></button>}<span>{photos.length?`${page+1} / ${photos.length}`:'正文'}</span>{photos.length>1&&<button type="button" aria-label="下一页作文" disabled={page>=photos.length-1} onClick={()=>setPage(page+1)}><ChevronRight size={14}/></button>}</div>{source==='image'&&photo&&<button type="button" className="cmp-photo-zoom" onClick={()=>setPreview(true)} aria-label="查看作文大图"><ZoomIn size={12}/><span>放大</span></button>}</div>
 <CompositionImagePreview open={preview} onClose={()=>setPreview(false)} title="作文大图预览">{photo&&<CompositionPaper photo={photo} language={report.language} notes={notes} selected={selected} onSelect={note=>{onSelect(note);setPreview(false);}} page={page} allMarks inlineNumbers/>}</CompositionImagePreview></section>;
}

function Report({report,backLabel,onBack,onHistory,onUpdate,feedbackPreview,celebrate=false}:{celebrate?:boolean;feedbackPreview?:FeedbackPreviewState;report:CompositionReport;backLabel:string;onBack:()=>void;onHistory:()=>void;onUpdate:(r:CompositionReport)=>void}) {
 const [showReport,setShowReport]=useState(feedbackPreview!==undefined),[showDraft,setShowDraft]=useState(false),[showCorrected,setShowCorrected]=useState(false),[markDraft,setMarkDraft]=useState(true),[selectionRun,setSelectionRun]=useState(0),[page,setPage]=useState(0),[selected,setSelected]=useState<Note|null>(null),[paragraph,setParagraph]=useState<number|null>(null);
 const listRef=useRef<HTMLDivElement>(null),workspaceRef=useRef<HTMLElement>(null),locateRequested=useRef(false),cardRefs=useRef<Record<string,HTMLDivElement|null>>({});
 const feedbackSection=useRef<HTMLElement>(null);
 useEffect(()=>{if(feedbackPreview===undefined)return;const frame=requestAnimationFrame(()=>feedbackSection.current?.scrollIntoView({block:'start'}));return()=>cancelAnimationFrame(frame);},[feedbackPreview]);
 const notes=useMemo(()=>notesFor(report),[report]),sample=SAMPLES.find(s=>s.id===report.sampleId),cn=report.language==='chinese';

 const select=(note:Note)=>{setShowReport(false);locateRequested.current=true;workspaceRef.current?.scrollTo({top:0,behavior:'instant'});setSelectionRun(run=>run+1);setSelected(note);setParagraph(null);if(report.input.photos.length){const target=notePage(note);if(locationBoxes(note.location,target+1).some(box=>box.width>0)&&report.input.photos[target])setPage(target);}};
 useEffect(()=>{if(!selected)return;const list=listRef.current,card=cardRefs.current[selected.id];if(!list||!card)return;const reveal=()=>{const a=list.getBoundingClientRect(),b=card.getBoundingClientRect();if(a.height&&(b.top<a.top+8||b.bottom>a.bottom-8))list.scrollTo({top:list.scrollTop+(b.top-a.top)/(a.height/list.clientHeight)-12,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};if(locateRequested.current){reveal();locateRequested.current=false;}let width=list.clientWidth,height=list.clientHeight;const observer=new ResizeObserver(()=>{if(width!==list.clientWidth||height!==list.clientHeight){width=list.clientWidth;height=list.clientHeight;reveal();}});observer.observe(list);return()=>observer.disconnect();},[selected?.id,selectionRun]);
 const draftOrigin=useRef<'reading'|'report'>('reading'),draftTrigger=useRef<HTMLElement|null>(null),correctedTrigger=useRef<HTMLButtonElement>(null),draftHeading=useRef<HTMLElement>(null);
 const openDraft=()=>{draftOrigin.current=showReport?'report':'reading';draftTrigger.current=document.activeElement as HTMLElement;setShowDraft(true);};
 const openCorrected=()=>{draftOrigin.current=showReport?'report':'reading';draftTrigger.current=document.activeElement as HTMLElement;setShowCorrected(true);};
 const closeDraft=()=>{setShowCorrected(false);setShowDraft(false);setShowReport(draftOrigin.current==='report');requestAnimationFrame(()=>(draftTrigger.current?.isConnected?draftTrigger.current:correctedTrigger.current)?.focus({preventScroll:true}));};
 useEffect(()=>{if(showDraft||showCorrected)draftHeading.current?.focus({preventScroll:true});},[showDraft,showCorrected]);
 const hasCorrected=cn&&(report.data as ChineseData).gec_result.grammar_mistake_info.correction_result.some(text=>text.trim());
 const hasDraft=!cn&&Boolean(report.draftChanges?.length);
 const readParagraph=(index:number)=>{setShowReport(false);setSelected(null);setParagraph(index);const note=notes.find(n=>n.paragraph===index&&report.input.photos[notePage(n)]);if(note)setPage(notePage(note));workspaceRef.current?.scrollTo({top:0,behavior:'instant'});};
 return <div className={`cmp-root cmp-report cmp-report-a${showReport&&!showDraft&&!showCorrected?' cmp-diagnostic-active':''}`}><header className="cmp-header"><StudentBackButton aria-label={showDraft||showCorrected?(draftOrigin.current==='report'?'返回写作诊断报告':'返回批注'):showReport?'返回原文批注':backLabel} onClick={showDraft||showCorrected?closeDraft:showReport?()=>setShowReport(false):onBack}/><div className="cmp-header-title"><strong ref={draftHeading} tabIndex={-1}>{showCorrected?'修改稿':showDraft?'修改稿':showReport?'写作诊断报告':`${cn?'中文':'英文'}作文批改`}</strong>{(showDraft||showCorrected)&&<span className="cmp-header-standard">{cn?chineseGradeLabel(report.input.grade):`批改标准：${report.input.grade}`}{sample?.excerpt&&' · 作文片段'}</span>}{!showReport&&!showDraft&&!showCorrected&&sample?.excerpt&&<span className="cmp-header-standard">作文片段</span>}</div>{showCorrected?null:showDraft?<label className="cmp-draft-toggle">标出修改<input type="checkbox" role="switch" checked={markDraft} onChange={event=>setMarkDraft(event.target.checked)}/><span aria-hidden="true"/></label>:<div className="cmp-report-header-actions">{(hasCorrected||hasDraft)&&showReport&&<button type="button" className="cmp-corrected-open" ref={correctedTrigger} onClick={cn?openCorrected:openDraft}>查看修改稿</button>}{!showReport&&<button className="cmp-full-report" onClick={()=>setShowReport(true)}><FileText size={15}/>写作诊断报告</button>}<button className="cmp-report-history" onClick={onHistory}><Clock size={16}/>批改记录</button></div>}</header>
 {celebrate&&<CompositionCompletionFeedback score={report.data.overall_result.total_score} maximum={compositionScoreMaximum(report)}/>}
 <main ref={workspaceRef} className="cmp-reading-workspace">
 <div className="cmp-reading-columns" hidden={showReport||showDraft||showCorrected}><Original report={report} notes={notes} selected={selected} onSelect={select} page={page} setPage={n=>{setPage(n);setSelected(null);}} paragraph={paragraph}/>
 <section className="cmp-annotations" aria-label="全部逐段批注"><header><div className="cmp-annotation-heading"><h2>逐段批注</h2><AnnotationCounts notes={notes}/></div>{(hasCorrected||hasDraft)&&<button type="button" className="cmp-corrected-open" onClick={cn?openCorrected:openDraft}>查看修改稿</button>}</header><div className="cmp-annotation-list" ref={listRef}>
 {notes.map((note,index)=><React.Fragment key={note.id}>{(index===0||notes[index-1].paragraph!==note.paragraph)&&<h3 className="cmp-reading-paragraph">第 {note.paragraph+1} 段</h3>}<div ref={node=>{cardRefs.current[note.id]=node;}} className={`cmp-note ${note.kind} ${selected?.id===note.id?'selected':''}`} data-note-id={note.id}>
 <button className="cmp-note-pick" aria-label={`查看批注${index+1}，${note.kind==='error'?'纠错':'亮点'}，${note.label}`} aria-pressed={selected?.id===note.id} onClick={()=>select(note)}><div><span className="cmp-note-number">{index+1}</span><span className="cmp-note-kind" title={note.kind==='error'?'纠错':'亮点'} aria-hidden="true">{note.kind==='error'?<CircleAlert size={12}/>:<Sparkles size={12}/>}</span><strong>{note.label}</strong></div><NoteExcerpt note={note} report={report} inlineSpelling={cn&&note.label==='错别字'}/>{note.comment&&!((!note.quote||note.after==='')&&/^(需要)?(插入|删除)/.test(note.comment))&&<p>{note.comment}</p>}</button>
 <div className="cmp-note-extra">{note.correctedSentence&&!((!note.quote||note.after==='')&&noteDraftChange(report,note))&&<p className="cmp-corrected-sentence"><small>纠正后的整句</small>{note.correctedSentence}</p>}<CompositionDraftAction report={report} note={note} onUpdate={onUpdate}/></div></div></React.Fragment>)}
 {!notes.length&&<div className="cmp-empty"><Check/><p>本篇暂未返回具体批注，可查看总评。</p></div>}

 </div></section></div>
<section className="cmp-report-continuation" aria-label="写作诊断报告" hidden={!showReport||showDraft||showCorrected} tabIndex={0}>
 <section className="cmp-overview-section" aria-label="总评"><Summary report={report} onParagraph={readParagraph}/></section>
 <section className="cmp-overview-section" aria-label="分析"><h2>分析</h2><Analysis report={report} onNote={select}/></section>
 <section ref={feedbackSection} className="cmp-overview-section" aria-label="进一步点评"><CompositionFurtherReview report={report} preview={feedbackPreview}/></section>
 {sample?.source&&<aside className="cmp-source"><a href={sample.source} target="_blank" rel="noreferrer">例图来源：{sample.sourceLabel} ↗</a><p>本报告对应所选的作文片段。</p></aside>}
</section>
<div className="cmp-draft-surface" hidden={!showCorrected}>{cn&&<CompositionCorrectedEssay report={report}/>}</div>
<div className="cmp-draft-surface" hidden={!showDraft}><CompositionDraft report={report} marked={markDraft}/></div>
</main>
</div>;
}

type FlowProps={demoScenario?:CompositionDemoScenario;studentId:string;language:Language;onBack:()=>void;onScenarioChange:(s:HomeworkScenario)=>void};
function initialCompositionInput(userId:string,language:Language):Input {
 const input=newInput(language),choices=language==='english'?ENGLISH_GRADES:CHINESE_GRADES.map((_,index)=>String(index));
 input.grade=readCompositionGrade(userId,language,choices,input.grade);
 const fixture=SAMPLES.find(item=>item.language===language&&item.recording);if(fixture)input.preprocess=fixture.recording!.preprocess;
 return input;
}
function CompositionSession({language,onBack,userId,demoScenario}:FlowProps&{userId:string}) {
 const [completionId,setCompletionId]=useState<string|null>(null);
 const [demoFeedback,setDemoFeedback]=useState<FeedbackPreviewState>('idle'),feedbackTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const stopFeedback=()=>{if(feedbackTimer.current)clearTimeout(feedbackTimer.current);feedbackTimer.current=null;};
 useEffect(()=>()=>stopFeedback(),[]);
 const switchFeedback=(state:FeedbackPreviewState)=>{stopFeedback();setDemoFeedback(state);};
 const playFeedback=()=>{stopFeedback();setDemoFeedback('loading');feedbackTimer.current=setTimeout(()=>{feedbackTimer.current=null;setDemoFeedback('ready');},1800);};
 const [demoSubmission,setDemoSubmission]=useState<SubmissionDemoState>('waiting'),[demoNetwork,setDemoNetwork]=useState(false);
 function demoInput(){const value=initialCompositionInput(userId,language);if(demoScenario==='submission'){const fixture=SAMPLES.find(item=>item.language===language&&item.recording)!;value.photos=[fixture.photo];}return value;}
 const [demoBase]=useState(()=>Date.now()),[demoNow,setDemoNow]=useState(demoBase),[demoPage,setDemoPage]=useState(1),[demoMessage,setDemoMessage]=useState('');
 const [step,setStep]=useState<Step>(demoScenario==='feedback'?'report':demoScenario==='submission'?'processing':demoScenario&&demoScenario!=='photos'?'history':'input'),[input,setInput]=useState<Input>(()=>demoInput()),[error,setError]=useState(''),[storageWarning,setStorageWarning]=useState(false),[report,setReport]=useState<CompositionReport|null>(()=>demoScenario==='feedback'?boundaryReport(language,1,demoBase):null),[groupId,setGroupId]=useState<string|null>(null);
 const [submissionIssue,setSubmissionIssue]=useState<SubmissionIssue>('failure');
 const storageKey=`composition-demo-v3:${language}:${userId}`;
 const {quota,quotaError,refreshQuota}=useCompositionQuota(userId,language,!!demoScenario);
 const submission=useRef(false),operationId=useRef(''),processing=useRef<AbortController|null>(null);
 useEffect(()=>{if(step!=='processing')submission.current=false;},[step]);
 const [records,setRecords]=useState<CompositionReport[]>(()=>{if(demoScenario)return boundaryHistory(language,demoScenario,demoBase);const current=readHistory(storageKey,language);const old=legacyHistory(language,userId);return [...current,...old.filter(r=>!current.some(c=>c.id===r.id))];});
 const historyReturn=useRef<Step>('input'),reportOrigin=useRef<'input'|'history'>('input');
 const cn=language==='chinese',limit=COMPOSITION_PHOTO_LIMIT,sample=sampleFor(input);
 useEffect(()=>{if(demoScenario)return;try{tabletLocalStorage.setItem(storageKey,JSON.stringify(records));setStorageWarning(false);}catch{setStorageWarning(true);}},[records,storageKey,demoScenario]);

 useEffect(()=>{
  if(step!=='processing'||demoScenario==='submission')return;
  const controller=new AbortController();processing.current=controller;
  const disconnected=()=>{controller.abort();setSubmissionIssue('offline');setError('照片和批改设置已保留。请连接网络后重试。');setStep('error');};
  window.addEventListener('offline',disconnected);
  if(!navigator.onLine)disconnected();
  const timer=window.setTimeout(()=>{void(async()=>{try{
   if(controller.signal.aborted)return;
   if(!sampleFor(input)?.recording||!isSampleInput(input)){setSubmissionIssue('unsupported');setError('照片已保留，请返回检查照片或批改标准。');setStep('error');return;}
   const fixture=sampleFor(input)!,id=operationId.current||crypto.randomUUID(),group=groupId||id;
   const data=normalizeCompositionData(language,structuredClone(fixture.data));
   const next:CompositionReport={id,groupId:group,version:Math.max(0,...records.filter(r=>r.groupId===group).map(r=>r.version))+1,language,title:fixture.title,createdAt:Date.now(),input:{...structuredClone(input),...(input.mode==='text'?{}:{photos:[{...fixture.photo}]})},data,sampleId:fixture.id,recording:fixture.recording,reviews:{...fixture.recordedReviews}};
   const result=await consumeCompositionQuota(userId,language,id,controller.signal);
   if(!result.ok){void refreshQuota().catch(()=>{});setError('');setStep('input');return;}
   setRecords(previous=>[next,...previous.filter(r=>r.id!==id)]);setCompletionId(id);setReport(next);reportOrigin.current='input';setStep('report');
  }catch(cause){if(controller.signal.aborted)return;setSubmissionIssue('failure');setError('照片已保留，次数未扣除。请稍后重试。');setStep('error');void refreshQuota().catch(()=>{});}})();},RECORDED_COMPOSITION_DELAY_MS);
  return()=>{window.removeEventListener('offline',disconnected);clearTimeout(timer);controller.abort();if(processing.current===controller)processing.current=null;};
 },[step,input,groupId,language,records,userId,refreshQuota,demoScenario]);
 const selectSubmission=(value:SubmissionDemoState)=>{const view=submissionDemoView(value);setDemoSubmission(value);setDemoNetwork(false);setSubmissionIssue(view.issue);setError(view.message);setStep(view.state);setDemoMessage('');submission.current=false;};
 const update=(patch:Partial<Input>)=>{setInput(previous=>({...previous,...patch}));setError('');if(patch.grade!==undefined&&!demoScenario){const choices=cn?CHINESE_GRADES.map((_,index)=>String(index)):ENGLISH_GRADES;if(!saveCompositionGrade(userId,language,patch.grade,choices))setError('本次选择已生效，但暂时无法保存，下次可能需要重新选择。');}};
 const openCamera=()=>{setStep('input');setError('');};
 const capturePhoto=async(captured:Photo[],selected:typeof SAMPLES[number]|null)=>{
  try{const current=await refreshQuota();if(!current.remaining){setStep('input');setError('');return;}}catch{setStep('input');setError('暂时无法读取批改次数，请重试。');return;}
  if(captured.some(photo=>input.photos.some(old=>old.sha256&&photo.sha256?old.sha256===photo.sha256:old.src===photo.src)))throw new Error('这一页已经拍过，请翻到下一页再拍摄。');
  const index=input.photos.length,photos=[...input.photos,...captured];
  if(photos.length>limit)throw new Error(`同一篇作文最多 ${limit} 页。`);
  const recorded=selected&&photos.length===1&&photos[0].sha256===selected.photo.sha256;
  setInput(previous=>({...previous,mode:'image',text:'',urls:'',photos,sampleId:recorded?selected.id:null}));setPreviewPage(index);
  if(demoScenario)setDemoPage(page=>page+1);
  setStep('input');setError('');
 };
 const submit=async()=>{if(submission.current)return;submission.current=true;if(!navigator.onLine){submission.current=false;setSubmissionIssue('offline');setError('照片和批改设置已保留。请连接网络后重试。');setStep('error');return;}try{const current=await refreshQuota();if(!current.remaining){submission.current=false;setError('');return;}const message=validateCompositionInput(input,language);if(message){submission.current=false;setError(message);return;}if(demoScenario==='submission'){selectSubmission('waiting');setDemoMessage('已沿用当前演示作文返回等待预览；未发请求或扣次。');return;}if(demoScenario){submission.current=false;setDemoMessage(`${input.photos.length}张照片数量校验通过；验收场景不生成批改报告。`);setError('照片数量校验通过，请在验收面板查看结果。');return;}if(!sampleFor(input)?.recording||!isSampleInput(input)){submission.current=false;setSubmissionIssue('unsupported');setError('照片已保留，次数未扣除。请返回调整批改标准，或检查照片。');setStep('error');return;}operationId.current=crypto.randomUUID();setError('');setStep('processing');}catch{submission.current=false;setError('暂时无法读取批改次数，请重试。');}};
 const openHistory=()=>{setCompletionId(null);historyReturn.current=step;setStep('history');};
 const cancelProcessing=()=>{processing.current?.abort();submission.current=false;setError('');setStep('input');};
 const [previewPage,setPreviewPage]=useState(0);
 useEffect(()=>{setPreviewPage(p=>Math.max(0,Math.min(p,input.photos.length-1)));},[input.photos.length]);
 return <><div className="cmp-capture-host" hidden={!['input','processing','error'].includes(step)} inert={step==='processing'||step==='error'}><CompositionCamera demoCapture={demoScenario==='photos'} submitting={step==='processing'||step==='error'} open={step==='input'||step==='processing'||step==='error'} sample={demoScenario==='photos'?{...SAMPLES.find(item=>item.language===language&&item.recording)!,photo:boundaryPhoto(language,demoPage)}:SAMPLES.find(item=>item.language===language&&item.recording)||null} language={language} input={input} page={previewPage} setPage={setPreviewPage} quota={quota} quotaError={quotaError} error={step==='input'?error:''} onDemoQuota={async remaining=>{if(demoScenario)return;await setCompositionDemoRemaining(userId,language,remaining);await refreshQuota();setError('');}} onRetryQuota={()=>{void refreshQuota().catch(()=>{});}} onClose={onBack} onHistory={openHistory} onCapture={capturePhoto} onChange={update} onStart={submit}/></div><CompositionSubmission reviewMode={demoScenario==='submission'} waitPhaseOverride={demoScenario==='submission'?submissionDemoView(demoSubmission).phase:undefined} onlineOverride={demoScenario==='submission'?(demoSubmission!=='offline'||demoNetwork):undefined} state={step==='processing'||step==='error'?step:null} issue={submissionIssue} message={error} onCancel={cancelProcessing} onReturn={()=>{setError('');setStep('input');}} onRetry={()=>{if(demoScenario==='submission'){selectSubmission('waiting');setDemoMessage('沿用当前演示任务返回等待预览；未重复提交或扣次。');}else void submit();}} restoreFocus={step==='input'}/>{report&&<div className="cmp-report-host" hidden={step!=='report'}><Report key={report.id} report={report} celebrate={report.id===completionId} feedbackPreview={demoScenario==='feedback'?demoFeedback:undefined} backLabel={reportOrigin.current==='history'?'返回批改记录':'返回作文入口'} onBack={()=>setStep(reportOrigin.current)} onHistory={openHistory} onUpdate={next=>{setReport(next);setRecords(prev=>prev.map(r=>r.id===next.id?next:r));}}/></div>}<div className="cmp-history-host" hidden={step!=='history'}><CompositionHistory nowOverride={demoScenario?demoNow:undefined} open={step==='history'} records={records} onBack={()=>setStep(historyReturn.current)} onOpen={next=>{setReport(next);reportOrigin.current='history';setStep('report');}}/></div>{demoScenario&&<CompositionBoundaryPanel scenario={demoScenario} language={language} photos={input.photos.length} records={records} now={demoNow} message={demoMessage} feedbackState={demoFeedback} onFeedbackChange={switchFeedback} onFeedbackPlay={playFeedback} submissionState={demoSubmission} onSubmissionChange={selectSubmission} onRestoreNetwork={()=>{setDemoNetwork(true);setError('网络已恢复，照片和批改设置已保留，可重试批改。');}}
 onFifth={()=>{void capturePhoto([boundaryPhoto(language,demoPage)],null).catch(cause=>{const message=cause instanceof Error?cause.message:'照片未加入';setError(message);setDemoMessage('第5张已被拒绝，现有4张保持不变。');});}}
 onAdd={()=>{const at=demoNow+1000;setDemoNow(at);setRecords(previous=>[boundaryReport(language,previous.length+1,at),...previous]);}}
 onAdvance={()=>setDemoNow(value=>value+60000)}
 onReset={()=>{stopFeedback();setDemoFeedback('idle');setInput(demoInput());setDemoSubmission('waiting');setDemoNetwork(false);setRecords(boundaryHistory(language,demoScenario,demoBase));setDemoNow(demoBase);setDemoPage(1);setDemoMessage('');setError('');setReport(demoScenario==='feedback'?boundaryReport(language,1,demoBase):null);setStep(demoScenario==='feedback'?'report':demoScenario==='submission'?'processing':demoScenario==='photos'?'input':'history');}}
 onExit={onBack}/>}{storageWarning&&<div className="cmp-storage-warning" role="status">浏览器存储空间不足，本次报告仅在当前会话保留。</div>}</>;
}

// Remount the session when the active student changes; drafts and quotas cannot leak between identities.
export function CompositionFlow(props:FlowProps) {
 if(props.demoScenario==='score')return <CompositionScorePreview language={props.language} onBack={props.onBack}/>;
 const userId=props.studentId;
 return <CompositionSession key={props.language+':'+userId+':'+(props.demoScenario||'normal')} {...props} userId={userId}/>;
}
