import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { SAMPLES, newInput, type CompositionReport, type Language, type Photo } from './compositionModel';
import { compositionHistoryCutoff, visibleCompositionHistory } from './compositionPolicy';
import './compositionBoundaryDemo.css';

export type CompositionDemoScenario = 'photos' | 'history-count' | 'history-age';
export const compositionDemoScenarios = [
  { id: 'photos', label: '4张照片上限' },
  { id: 'history-count', label: '超过50篇记录' },
  { id: 'history-age', label: '超过6个月记录' },
] as const;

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
  if(scenario==='photos') return [];
  if(scenario==='history-count') return Array.from({length:51},(_,index)=>boundaryReport(language,index+1,now-(50-index)*60000));
  const cutoff=compositionHistoryCutoff(now);
  return [boundaryReport(language,1,now-86400000,'近期记录'),boundaryReport(language,2,cutoff+30000,'临界记录'),boundaryReport(language,3,cutoff-1000,'已超过6个月的记录')];
}

const dateLabel=(at:number)=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(at);
export function CompositionBoundaryPanel({scenario,language,photos,records,now,message,onFifth,onAdd,onAdvance,onReset,onExit}:{
  scenario:CompositionDemoScenario;language:Language;photos:number;records:CompositionReport[];now:number;message:string;
  onFifth:()=>void;onAdd:()=>void;onAdvance:()=>void;onReset:()=>void;onExit:()=>void;
}) {
  const [expanded,setExpanded]=useState(false);
  const visible=visibleCompositionHistory(records,now),ids=new Set(visible.map(record=>record.id)),cutoff=compositionHistoryCutoff(now);
  return createPortal(<aside className="composition-boundary-panel" aria-label="作文边界验收面板">
    <button className="boundary-toggle" type="button" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>{language==='chinese'?'中文':'英文'} · {compositionDemoScenarios.find(item=>item.id===scenario)?.label}<span>{expanded?'收起':'验收面板'}</span></button>
    {expanded&&<div className="boundary-body">
      <p>独立演示数据，不写入普通历史或扣减次数。</p>
      {scenario==='photos'?<><output aria-label="照片验收数量">已拍 {photos} / 4 张</output><p>关闭面板后逐张拍摄；拍满后可删除、补拍、排序。开始批改仅验证数量，不生成报告。</p><button type="button" disabled={photos!==4} onClick={onFifth}>尝试加入第5张</button></>:<>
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
