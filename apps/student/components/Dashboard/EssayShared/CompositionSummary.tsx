import React, { useState } from 'react';
import { MessageSquareText, Sparkles, CircleAlert } from 'lucide-react';
import type { ChineseData, EnglishData } from './algorithmTypes';
import { chineseGradeLabel, type CompositionReport } from './compositionModel';
import { ReportRadar, type ScoreDimension } from './CompositionReportCharts';
import { formatReportNumber, reportNumber } from './compositionReportVisuals';
import './CompositionVisualReport.css';

export function Summary({report,onParagraph}:{report:CompositionReport;onParagraph:(index:number)=>void}) {
 const cn=report.language==='chinese',d=report.data,c=d as ChineseData,e=d as EnglishData;
 const [selected,setSelected]=useState<string|null>(null);
 const keys=cn?['theme','organization','content','expression']:['organization','language','content'];
 const names:Record<string,string>={theme:'主题',organization:cn?'结构':'组织',content:'内容',expression:'表达',language:'语言'};
 const dimensions:ScoreDimension[]=keys.map(key=>{const value=(d.overall_result.category_score as Record<string,{score:number;comment:string}>)[key];return {key,label:names[key],score:value?.score,comment:value?.comment||'暂无分项评语'};});
 const known=dimensions.filter(item=>reportNumber(item.score)!==null),sorted=[...known].sort((a,b)=>Number(a.score)-Number(b.score));
 const low=sorted[0],best=sorted.at(-1),contrasted=cn&&low&&best&&low.score!==best.score;
 return <div className="cmp-v-report-summary">
  <section className="cmp-v-score-overview" aria-label="总评与评分维度">
   <div className="cmp-v-score"><span className="cmp-v-score-standard">{cn?chineseGradeLabel(report.input.grade):`批改标准：${report.input.grade}`}</span><span>综合评分</span><strong className={reportNumber(d.overall_result.total_score)===null?'is-unavailable':undefined}>{formatReportNumber(d.overall_result.total_score)}{cn&&<small>/100</small>}</strong><p>{report.title}</p></div>
   <ReportRadar dimensions={dimensions} selected={selected} onSelect={key=>setSelected(value=>value===key?null:key)}/>
   <div className="cmp-v-dimension-comments">
    {dimensions.map(item=><section key={item.key} data-dimension={item.key} aria-label={item.label+'评分解读'} className={`cmp-v-insight ${contrasted&&item.key===best.key?'is-strength':contrasted&&item.key===low.key?'is-attention':''} ${selected===item.key?'is-selected':''}`}><h3>{contrasted&&item.key===best.key?<><Sparkles size={14}/>优势 · </>:contrasted&&item.key===low.key?<><CircleAlert size={14}/>改进方向 · </>:null}{item.label}</h3><p className="cmp-v-comment-snippet">{item.comment}</p></section>)}
   </div>
  </section>
  <section className="cmp-v-evaluation" aria-label="综合评语"><h3><MessageSquareText size={16}/>综合评语</h3><p className="cmp-v-full-comment">{d.overall_result.total_comment||'暂无综合评语'}</p></section>
  {cn?<>
   <section className={`cmp-v-theme ${c.gec_result.theme_info.theme_type===1?'is-on-topic':'is-attention'}`} aria-label="文题相关性"><div><CircleAlert size={15}/><h3>文题相关性</h3><b>{c.gec_result.theme_info.theme_type===1?'切题':c.gec_result.theme_info.theme_type===0?'跑题':'未返回'}</b></div><div className="cmp-v-keywords"><span>主题词</span>{c.gec_result.theme_info.theme_word_list.length?c.gec_result.theme_info.theme_word_list.map((word,index)=>{const sentence=d.original_essay_info.original_sentence_list.find(s=>String(s.sentence_id)===String(word.info?.[0]?.sentence_id));return sentence?<button type="button" key={index} onClick={()=>onParagraph(sentence.paragraph_id)} aria-label={`主题词${word.word}，定位原段落`}>{word.word}</button>:<span className="cmp-v-keyword" key={index}>{word.word}</span>;}):<span>未返回</span>}</div><p className="cmp-v-theme-advice">{c.overall_result.total_suggestion||'暂无综合建议'}</p></section>
   {c.overall_result.paragraph_comment.length>0&&<section className="cmp-v-card"><h3>段落点评</h3>{c.overall_result.paragraph_comment.map(item=><button type="button" className="cmp-paragraph-comment" key={item.paragraph_id} onClick={()=>onParagraph(item.paragraph_id)}><span>第 {item.paragraph_id+1} 段 · 定位原文</span><p>{item.comment}</p></button>)}</section>}
  </>:<section className="cmp-v-language-review"><h3>语言细评</h3>{(['num_words','spell','gec','sentence'] as const).map(key=><div key={key}><b>{{num_words:'词汇',spell:'拼写',gec:'语法',sentence:'句式'}[key]}</b><p>{e.overall_result.category_score.language.category_comment[key]||'暂无评语'}</p></div>)}</section>}
 </div>;
}
