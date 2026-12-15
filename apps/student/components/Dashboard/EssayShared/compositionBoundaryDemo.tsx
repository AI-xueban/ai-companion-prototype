import {feedbackPreviewStates,type FeedbackPreviewState} from './englishFeedbackPolicy';
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { SAMPLES, newInput, type CompositionReport, type Language, type Photo } from './compositionModel';
import { compositionHistoryCutoff, visibleCompositionHistory } from './compositionPolicy';
import './compositionBoundaryDemo.css';

export type CompositionDemoScenario = 'photos' | 'history-count' | 'history-age' | 'submission' | 'feedback' | 'score';
export const compositionDemoScenarios = [
  { id: 'score', label: '作文分档激励动画' },
  { id: 'feedback', label: '英文反馈生成与缺省' },
  { id: 'submission', label: '批改等待与异常' },
  { id: 'photos', label: '4张照片上限' },
  { id: 'history-count', label: '超过50篇记录' },
  { id: 'history-age', label: '超过6个月记录' },
] as const;

export const submissionDemoStates = [
 {id:'waiting',label:'正常等待',phase:0},
 {id:'slow',label:'等待较久（24秒）',phase:1},
 {id:'long',label:'长时间等待（30秒，可返回）',phase:2},
 {id:'offline',label:'网络断开',issue:'offline',message:'照片和批改设置已保留。请连接网络后重试。'},
 {id:'timeout',label:'等待超时',issue:'timeout',message:'暂未收到批改结果，照片已保留。请查询原任务结果，避免重复提交。'},
 {id:'failure',label:'批改失败',issue:'failure',message:'照片已保留，次数未扣除。请稍后重试。'},
 {id:'pending',label:'结果待确认',issue:'pending',message:'批改结果尚未确认，照片已保留。请查询原任务结果，暂不重复提交或扣次。'},
 {id:'unsupported',label:'当前设置不支持',issue:'unsupported',message:'照片已保留，次数未扣除。请返回调整批改标准，或检查照片。'},
] as const;
export type SubmissionDemoState = typeof submissionDemoStates[number]['id'];
export function submissionDemoView(id:SubmissionDemoState) {
 const item=submissionDemoStates.find(item=>item.id===id)!;
 return 'issue' in item ? {state:'error' as const,issue:item.issue,message:item.message,phase:0 as const} : {state:'processing' as const,issue:'failure' as const,message:'',phase:item.phase};
}

// Synthetic materials are confined to an explicitly selected review scenario.
export function boundaryPhoto(language: Language, page: number): Photo {
  const text = language === 'chinese' ? ['周末的图书馆', '阳光透过窗户，落在书桌上。', '我翻开一本书，开始了今天的阅读。'] : ['A day at the library', 'Sunlight comes through the window.', 'I open a book and begin to read.'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="900" height="1200" fill="#fffdf4"/><text x="70" y="95" font-size="24" fill="#777">拍摄验收素材 · 第 ${page} 页</text><text x="70" y="210" font-size="38">${text[0]}</text>${Array.from({length:10},(_,i)=>`<line x1="65" y1="${325+i*70}" x2="835" y2="${325+i*70}" stroke="#cdd9d3"/><text x="75" y="${310+i*70}" font-size="28" fill="#39453f">${text[1+i%2]}</text>`).join('')}<text x="760" y="1130" font-size="38">${page}</text></svg>`;
  return {id:`boundary-${language}-${page}`,src:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,width:900,height:1200,name:`验收素材第${page}页`};
}

export function boundaryReport(language: Language, index: number, createdAt: number, label?: string): CompositionReport {
  const fixture = SAMPLES.find(sample=>sample.language===language && sample.recording)!;
  return {id:`boundary-${language}-${index}`,groupId:`boundary-${language}-${index}`,version:1,language,
    title:label || `${language==='chinese'?'中文':'英文'}演示记录 ${String(index).padStart(3,'0')}`,
    createdAt,input:{...newInput(language),photos:[fixture.photo]},data:fixture.data,sampleId:fixture.id,
    recording:fixture.recording,reviews:fixture.recordedReviews};
}

export function boundaryHistory(language: Language, scenario: CompositionDemoScenario, now: number): CompositionReport[] {
  if(scenario==='photos'||scenario==='submission'||scenario==='feedback') return [];
  if(scenario==='history-count') return Array.from({length:51},(_,index)=>boundaryReport(language,index+1,now-(50-index)*60000));
  const cutoff=compositionHistoryCutoff(now);
  return [boundaryReport(language,1,now-86400000,'近期记录'),boundaryReport(language,2,cutoff+30000,'临界记录'),boundaryReport(language,3,cutoff-1000,'已超过6个月的记录')];
}

const dateLabel=(at:number)=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(at);
export function CompositionBoundaryPanel({scenario,language,photos,records,now,message,onFifth,onAdd,onAdvance,onReset,onExit,submissionState,onSubmissionChange,onRestoreNetwork,feedbackState,onFeedbackChange,onFeedbackPlay}:{
  scenario:CompositionDemoScenario;language:Language;photos:number;records:CompositionReport[];now:number;message:string;
  feedbackState?:FeedbackPreviewState;onFeedbackChange?:(state:FeedbackPreviewState)=>void;onFeedbackPlay?:()=>void;
  submissionState?:SubmissionDemoState;onSubmissionChange?:(state:SubmissionDemoState)=>void;onRestoreNetwork?:()=>void;
  onFifth:()=>void;onAdd:()=>void;onAdvance:()=>void;onReset:()=>void;onExit:()=>void;
}) {
  const [expanded,setExpanded]=useState(scenario==='submission'||scenario==='feedback');
  const visible=visibleCompositionHistory(records,now),ids=new Set(visible.map(record=>record.id)),cutoff=compositionHistoryCutoff(now);
  return createPortal(<aside className="composition-boundary-panel" aria-label="作文边界验收面板">
    <button className="boundary-toggle" type="button" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>{language==='chinese'?'中文':'英文'} · {compositionDemoScenarios.find(item=>item.id===scenario)?.label}<span>{expanded?'收起':'验收面板'}</span></button>
    {expanded&&<div className="boundary-body">
      <p>独立演示数据，不写入普通历史或扣减次数。</p>
      {scenario==='feedback'?<><label>反馈状态<select aria-label="英文反馈状态" value={feedbackState} onChange={event=>onFeedbackChange?.(event.target.value as FeedbackPreviewState)}>{feedbackPreviewStates.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label><button type="button" onClick={onFeedbackPlay}>播放生成过程</button><p>最多3条好词好句、3条重点段落、2条建议；每条中文说明≤40字。允许返回空内容。</p><p>生成演示只回放已保存样例，不调用模型；不改变报告和评分。</p></>:scenario==='submission'?<><label>批改状态<select aria-label="作文异常状态" value={submissionState} onChange={event=>onSubmissionChange?.(event.target.value as SubmissionDemoState)}>{submissionDemoStates.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label><p>即时切换弹窗，不发起请求或扣次。等待状态暂停计时；重试与查询回到等待预览。</p>{submissionState==='offline'&&<button type="button" onClick={onRestoreNetwork}>模拟网络恢复</button>}</>:scenario==='photos'?<><output aria-label="照片验收数量">已拍 {photos} / 4 张</output><p>关闭面板后逐张拍摄；拍满后可删除、补拍、排序。开始批改仅验证数量，不生成报告。</p><button type="button" disabled={photos!==4} onClick={onFifth}>尝试加入第5张</button></>:<>
        <output aria-label="历史验收数量">完整档案 {records.length} 篇 · 用户可见 {visible.length} 篇</output>
        {scenario==='history-count'?<button type="button" onClick={onAdd}>新增一篇演示记录</button>:<><p>验收时间：{dateLabel(now)}<br/>6个月截止：{dateLabel(cutoff)}</p><button type="button" onClick={onAdvance}>推进1分钟</button></>}
        <details><summary>查看完整演示档案</summary><div className="boundary-archive">{[...records].sort((a,b)=>b.createdAt-a.createdAt).map(record=><div key={record.id}><strong>{record.title}</strong><time>{dateLabel(record.createdAt)}</time><span>{ids.has(record.id)?'用户可见':record.createdAt<cutoff?'超过6个月，已移出列表':'超出最近50篇，已移出列表'}</span></div>)}</div></details>
        <p>打开历史卡片可回看保存样例；合成记录仅用于筛选验收。</p>
      </>}
      {message&&<p role="status">{message}</p>}
      <div className="boundary-actions"><button type="button" onClick={onReset}>重新开始</button><button type="button" onClick={onExit}>退出验收</button></div>
    </div>}
  </aside>,document.body);
}
