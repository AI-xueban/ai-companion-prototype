import { CompositionEnglishGloss } from './CompositionEnglishGloss';
import React from 'react';
import { BookOpen, ChevronRight, CircleAlert, PencilLine, Sparkles } from 'lucide-react';
import type { ChineseData, EnglishData } from './algorithmTypes';
import { notesFor, type CompositionReport, type Note } from './compositionModel';
import { ReportBars, ReportMetrics, StepScore, WordLevels, type BarItem } from './CompositionReportCharts';
import { formatReportNumber, reportNumber } from './compositionReportVisuals';

type Props={report:CompositionReport;onNote?:(note:Note)=>void;onFurther?:()=>void};
const rhetoric=['反问','排比','比喻','拟人','设问'];
const description=['味觉','心理','嗅觉','外貌','环境','神态','语言','听觉','动作','景物','视觉','触觉'];
export function Analysis({report,onNote}:Props) {
 const notes=notesFor(report),errors=notes.filter(note=>note.kind==='error');
 const action=(kind:Note['kind'],labels?:string[])=>{const note=notes.find(item=>item.kind===kind&&(!labels||labels.includes(item.label)));return note&&onNote?()=>onNote(note):undefined;};
 const bars=(items:[string,unknown,string[]?][]):BarItem[]=>items.map(([label,value,labels])=>({label,value,onSelect:action('highlight',labels||[label])}));
 const noteLink=(kind:Note['kind'],label:string,accessibleLabel?:string)=>{const click=action(kind);return click&&<button type="button" className="cmp-v-link" aria-label={accessibleLabel} onClick={click}>{label}<ChevronRight size={13}/></button>;};
 if(report.language==='english'){
  const d=report.data as EnglishData,f=d.features_result,w=d.writing_highlight;
  return <div className="cmp-v-analysis-grid">
   <section className="cmp-v-card"><h3><PencilLine size={16}/>表达概况</h3><ReportMetrics items={[{label:'词数',value:f.num_words,unit:'词'},{label:'去重词数',value:f.num_words_unique,unit:'词'},{label:'句数',value:f.num_sentences,unit:'句'},{label:'平均句长',value:f.avg_sentence_length,unit:'词'}]}/>
    <div className="cmp-v-readability"><BookOpen size={16}/><span>可读性指数</span><strong>{formatReportNumber(f.readability?.score)}</strong></div>
   </section>
   <section className="cmp-v-card"><h3><BookOpen size={16}/>词汇等级与占比</h3><WordLevels value={f.level_words_and_ratio}/></section>
   <section className="cmp-v-card"><div className="cmp-v-card-heading"><h3><Sparkles size={16}/>写作亮点</h3>{noteLink('highlight','查看原文','查看原文中的亮点')}</div><ReportBars label="英文写作亮点分布" items={bars([['词组短语',w.phrases.length],['连词',w.conjunctions_info.conjunction_list.reduce((n,g)=>n+(g.conjunctions||[]).length,0)],['宾语从句',w.clause_info.object_clause.info.length],['定语从句',w.clause_info.attributive_clause.info.length],['状语从句',w.clause_info.adverbial_clause.info.length],['特殊句式',w.sentence_patterns.length]])}/></section>
   <section className="cmp-v-card"><div className="cmp-v-card-heading"><h3><PencilLine size={16}/>修改建议</h3>{noteLink('error','查看纠错')}</div><div className="cmp-v-error-callout"><CircleAlert size={16}/><b>{errors.length} 条修改建议</b></div></section>
   <section className="cmp-v-card cmp-v-full-width cmp-v-suggestions" aria-label="重复用词建议"><div className="cmp-v-card-heading"><h3>重复用词建议</h3><span className="cmp-v-suggestion-count">{d.suggestion.length} 项</span></div>
    <div className="cmp-v-suggestion-list">{d.suggestion.length?d.suggestion.map((item,index)=><div className="cmp-word-suggestion" key={index}><b><CompositionEnglishGloss text={item.word}/></b><div className="cmp-candidates" aria-label={item.word+'的推荐替换词'}>{item.candidates.map((word,candidate)=><CompositionEnglishGloss key={candidate} text={word}/>)}</div></div>):<p className="cmp-v-muted">暂无重复用词建议</p>}</div>
   </section>
  </div>;
 }
 const d=report.data as ChineseData,f=d.features_result,w=d.writing_highlight,n=d.article_neatness;
 const statistics=d.gec_result.grammar_mistake_info.grammar_mistake_statistic;
 return <div className="cmp-v-analysis-grid cmp-v-analysis-chinese">
  <section className="cmp-v-card"><h3><PencilLine size={16}/>作文概况</h3><ReportMetrics items={[{label:'总字数',value:f.total_char_num,unit:'字'},{label:'词汇量',value:f.total_term_num,unit:'个词语'},{label:'句数',value:f.total_sentence_num,unit:'句'}]}/><span className={`cmp-v-status ${f.text_length_type===1?'is-success':'is-attention'}`}>字数要求：{f.text_length_type===1?'达标':f.text_length_type===0?'未达标':'未返回'}</span><h4>词性分布</h4><ReportBars label="词性统计" items={[['名词','noun_num'],['动词','verb_num'],['形容词','adj_num'],['副词','adv_num'],['连词','conjunction_num']].map(([label,key])=>({label,value:f.term_type?.[key]}))}/></section>
  <section className="cmp-v-card"><h3><Sparkles size={16}/>纠错与亮点</h3><h4>纠错统计</h4><div className="cmp-v-correction-counts">{([{label:'错别字',value:statistics.spell_errors,labels:['错别字']},{label:'拼音',value:statistics.pinyin_nums,labels:['拼音']},{label:'病句',value:d.gec_result.grammar_sentence_mistake_info.missing_component.length,labels:['成分残缺']}] as const).map(item=>{
   const click=action('error',[...item.labels]),content=<>{item.label}<b>{formatReportNumber(item.value)}</b></>;
   return click&&reportNumber(item.value)!>0?<button type="button" key={item.label} onClick={click} aria-label={`${item.label}${item.value}处，查看原文`}>{content}</button>:<span key={item.label}>{content}</span>;
  })}</div>{noteLink('error','查看纠错')}<div className="cmp-v-card-heading is-subsection"><h4>亮点分布</h4>{noteLink('highlight','查看原文','查看原文中的亮点')}</div><ReportBars label="中文写作亮点分布" items={bars([['描写',w.description.num,description],['成语',w.idiom.num],['修辞',w.rhetorical.num,rhetoric],['俗语',w.allegorical.num],['佳句',w.quote.num]])}/></section>
  <section className="cmp-v-card"><h3><PencilLine size={16}/>书写表现</h3>{n?<><StepScore label="总分" value={n.total_score.score}/>{([['writing_score','书写'],['scribbling_score','涂改'],['layout_score','布局'],['position_score','按格']] as const).map(([key,label])=><StepScore key={key} label={label} value={n[key].score}/>)}</>:<p className="cmp-v-muted">暂无书写评价</p>}</section>
 </div>;
}
