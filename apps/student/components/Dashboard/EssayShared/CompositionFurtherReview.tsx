import {EnglishFeedbackView} from './EnglishFeedbackView';
import type {FeedbackPreviewState} from './englishFeedbackPolicy';
import React, {useId} from 'react';
import {CompositionMarkdown} from './CompositionMarkdown';
import {SAMPLES, type CompositionReport} from './compositionModel';
import {localizeCompositionReview} from './compositionReviewTranslations';

const views=[{label:'好词好句',key:'好词好句赏析'},{label:'分段点评',key:'分段点评'},{label:'调整建议',key:'建议型评语'}] as const;

export function CompositionFurtherReview({report,preview}:{report:CompositionReport;preview?:FeedbackPreviewState}) {
 const id=useId();
 if(report.language==='english')return <EnglishFeedbackView report={report} preview={preview}/>;
 const recording=report.recording&&SAMPLES.find(s=>s.language===report.language&&s.recording?.requestId===report.recording?.requestId);
 return <div className="cmp-review cmp-review-readonly">
  {views.map((view,index)=>{
   const sourceText=report.reviews?.[view.key]||recording?.recordedReviews?.[view.key]||'';
   const text=localizeCompositionReview(report,view.key,sourceText);
   return <section key={view.key} aria-labelledby={`${id}-review-${index}`} className="cmp-review-output">
    <h3 id={`${id}-review-${index}`}>{view.label}</h3>
    {text?<div className="cmp-generated-text"><CompositionMarkdown text={text} glossEnglish={report.language==='english'}/></div>:<p className="cmp-muted">暂无这类点评。</p>}
   </section>;
  })}
 </div>;
}
