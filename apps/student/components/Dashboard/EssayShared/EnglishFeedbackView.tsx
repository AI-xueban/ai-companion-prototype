import React,{useId} from 'react';
import {BookOpen,LoaderCircle,MessageSquare,TriangleAlert} from 'lucide-react';
import type {CompositionReport} from './compositionModel';
import {CompositionEnglishGloss} from './CompositionEnglishGloss';
import {recordedEnglishFeedback} from './recordedEnglishFeedback';
import type {EnglishFeedbackMode,FeedbackPreviewState} from './englishFeedbackPolicy';
import './EnglishFeedback.css';

const sections:{mode:EnglishFeedbackMode;title:string;empty:string}[]=[
 {mode:'appreciation',title:'好词好句',empty:'本篇暂无适合单独赏析的词句。'},
 {mode:'paragraph',title:'重点段落点评',empty:'本篇暂无需要补充的重点段落点评。'},
 {mode:'advice',title:'调整建议',empty:'本篇暂无进一步调整建议。'},
];
export function EnglishFeedbackView({report,preview}:{report:CompositionReport;preview?:FeedbackPreviewState}) {
 const id=useId();
 return <div className="cmp-review cmp-review-readonly" aria-label="英文写作反馈">
  {sections.map(({mode,title,empty})=>{
   const saved=recordedEnglishFeedback(report,mode),state=preview??(saved?'ready':'idle');
   const items=state==='ready'?saved:[];
   return <section key={mode} className="cmp-review-output" aria-labelledby={`${id}-${mode}`} aria-busy={state==='loading'} data-feedback-mode={mode} data-feedback-state={state}>
    <h3 id={`${id}-${mode}`}>{title}</h3>
    {state==='loading'?<div className="cmp-feedback-loading"><p role="status"><LoaderCircle className="cmp-spinner" size={17}/>正在生成{title}…</p><div className="cmp-feedback-skeleton" aria-hidden="true"><i/><i/><i/></div></div>:
     state==='ready'&&items?.length?<ol className="cmp-feedback-items">{items.map((item,index)=><li className="cmp-feedback-item" key={`${item.paragraphId}-${index}`}>
      {mode==='paragraph'?<strong>第{item.paragraphId+1}段</strong>:<blockquote><CompositionEnglishGloss text={item.quote} required={false}/></blockquote>}
      <p>{item.explanation}</p>
     </li>)}</ol>:
     <div className="cmp-feedback-placeholder">{state==='error'?<TriangleAlert aria-hidden="true" size={22}/>:state==='idle'?<MessageSquare aria-hidden="true" size={22}/>:<BookOpen aria-hidden="true" size={22}/>}<p role="status">{state==='error'?'暂时未能生成，请稍后查看。':state==='idle'?'写作反馈尚未生成。':empty}</p></div>}
   </section>;
  })}
 </div>;
}
