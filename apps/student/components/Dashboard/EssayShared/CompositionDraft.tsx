import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { draftParagraphParts, noteDraftChange, toggleDraftChange, type CompositionReport, type Note } from './compositionModel';
import type { ChineseData } from './algorithmTypes';

/** Read the provider's corrected paragraphs without presenting them as a new rewrite. */
export function CompositionCorrectedEssay({report}:{report:CompositionReport}) {
 const paragraphs=(report.data as ChineseData).gec_result.grammar_mistake_info.correction_result;
 return <section className="cmp-draft-reader" aria-label="修改稿全文" tabIndex={0}>
  <article className="cmp-draft-paper cmp-corrected-paper" aria-label={report.title}>
   <h2>{report.title}</h2>
   <p className="cmp-corrected-caption">字词纠错后的全文</p>
   {paragraphs.map((text,index)=><p key={index}>{text}</p>)}
  </article>
 </section>;
}

/** The draft is derived from accepted edits; original evidence and scores stay untouched. */
export function CompositionDraft({report,marked}:{report:CompositionReport;marked:boolean}) {
 const paragraphs=useMemo(()=>draftParagraphParts(report),[report]);
 const count=paragraphs.flat().filter(part=>part.change).length;
 return <section className="cmp-draft-reader" aria-label="修改稿全文" tabIndex={0}>
  <p className="cmp-draft-status">已加入 {count} 处修改</p>
  <article className="cmp-draft-paper" aria-label={report.title}>
   {paragraphs.map((parts,index)=><p key={index}>{parts.map((part,i)=>marked&&part.change?<mark key={i} title={`${part.change.before||'插入'} → ${part.change.after||'删除'}`}>
    {part.text||<span className="cmp-draft-deletion" aria-label={`已删除：${part.change.before}`}/>}
   </mark>:<React.Fragment key={i}>{part.text}</React.Fragment>)}</p>)}
  </article>
  <p className="cmp-draft-status cmp-draft-footnote">仅合并已采纳的建议</p>
 </section>;
}

export function CompositionDraftAction({report,note,onUpdate}:{report:CompositionReport;note:Note;onUpdate:(r:CompositionReport)=>void}) {
 const change=noteDraftChange(report,note);
 if(report.language!=='english'||!change)return null;
 const adopted=report.draftChanges?.some(item=>item.id===change.id&&item.after===change.after);
 return <div className="cmp-draft-action">
  {adopted?<><div className="cmp-draft-accepted"><span role="status"><Check size={14}/>已加入修改稿</span><button type="button" onClick={()=>onUpdate(toggleDraftChange(report,change))} aria-label={`撤销批注${note.id}的修改`}>撤销</button></div>
   </>
   :<button type="button" className="cmp-adopt" title="将这条修改加入修改稿" onClick={()=>onUpdate(toggleDraftChange(report,change))}>应用修改</button>}
 </div>;
}
