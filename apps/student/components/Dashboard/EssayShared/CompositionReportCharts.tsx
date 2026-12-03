import React, { useId } from 'react';
import { formatReportNumber, reportNumber, scoreFill, wordLevelDistribution } from './compositionReportVisuals';

export type ScoreDimension={key:string;label:string;score:unknown;comment:string};
export function ReportRadar({dimensions,selected,onSelect}:{dimensions:ScoreDimension[];selected:string|null;onSelect:(key:string)=>void}) {
 const id=useId(),scale=Math.max(5,...dimensions.map(d=>reportNumber(d.score)??0));
 const point=(index:number,radius:number)=>{const angle=-Math.PI/2+index*2*Math.PI/dimensions.length;return {x:130+Math.cos(angle)*radius,y:120+Math.sin(angle)*radius};};
 const points=(radius:number)=>dimensions.map((_,i)=>{const p=point(i,radius);return `${p.x},${p.y}`;}).join(' ');
 const complete=dimensions.every(d=>reportNumber(d.score)!==null);
 return <div className="cmp-v-radar"><svg viewBox="0 0 260 240" role="group" aria-labelledby={id}>
  <title id={id}>评分维度雷达图：{dimensions.map(d=>`${d.label}${formatReportNumber(d.score)}`).join('，')}</title>
  {[1,2,3,4,5].map(level=><polygon key={level} points={points(85*level/5)} className="cmp-v-radar-grid"/>)}
  {dimensions.map((d,i)=>{const p=point(i,85);return <line key={d.key} x1={130} y1={120} x2={p.x} y2={p.y} className="cmp-v-radar-grid"/>;})}
  {complete&&<polygon className="cmp-v-radar-area" points={dimensions.map((d,i)=>{const p=point(i,85*(reportNumber(d.score)!/scale));return `${p.x},${p.y}`;}).join(' ')}/>}
  {dimensions.map((d,i)=>{const p=point(i,85*((reportNumber(d.score)??0)/scale)),label=point(i,100);const anchor=label.x>150?'start':label.x<110?'end':'middle';return <g key={d.key} role="button" tabIndex={0} aria-pressed={selected===d.key} aria-label={`高亮${d.label}评分解读，${formatReportNumber(d.score)}`} className={`cmp-v-radar-axis${selected===d.key?' selected':''}`} onClick={()=>onSelect(d.key)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect(d.key);}}}>
   {reportNumber(d.score)!==null&&<circle cx={p.x} cy={p.y} r={selected===d.key?5:3.5}/>}
   <text x={label.x} y={label.y-2} textAnchor={anchor}>{d.label}<tspan x={label.x} dy={15}>{formatReportNumber(d.score)}</tspan></text>
  </g>;})}
 </svg><small>图轴刻度 0–{formatReportNumber(scale)} · 点选维度高亮评语{!complete&&' · 部分评分未返回'}</small></div>;
}
export type BarItem={label:string;value:unknown;onSelect?:()=>void};
export function ReportBars({items,label}:{items:BarItem[];label:string}) {
 const max=Math.max(1,...items.map(item=>reportNumber(item.value)??0));
 return <div className="cmp-v-bars" role="group" aria-label={label}>{items.filter(item=>reportNumber(item.value)!==0).map(item=>{
  const value=reportNumber(item.value),body=<><span className="cmp-v-bar-label">{item.label}</span><span className="cmp-v-bar-track" aria-hidden="true"><i style={{width:value===null?'0%':`${value/max*100}%`}}/></span><span className="cmp-v-bar-value">{formatReportNumber(item.value)}</span></>;
  return item.onSelect&&value!==null&&value>0?<button key={item.label} type="button" className="cmp-v-bar" aria-label={`${item.label} ${value}，查看原文`} onClick={item.onSelect}>{body}</button>:<div key={item.label} className={`cmp-v-bar${value===0?' is-zero':''}`}>{body}</div>;
 })}{items.some(item=>reportNumber(item.value)===0)&&<p className="cmp-v-zero-counts">本次未检出：{items.filter(item=>reportNumber(item.value)===0).map(item=>item.label).join('、')}</p>}</div>;
}
export function ReportMetrics({items}:{items:{label:string;value:unknown;unit?:string}[]}) {
 return <dl className="cmp-v-metrics">{items.map(item=><div key={item.label}><dt>{item.label}</dt><dd>{formatReportNumber(item.value)}{reportNumber(item.value)!==null&&item.unit&&<small>{item.unit}</small>}</dd></div>)}</dl>;
}
export function StepScore({label,value}:{label:string;value:unknown}) {
 const number=reportNumber(value);
 return <div className="cmp-v-step-row"><span>{label}</span><span className="cmp-v-step-meter" aria-hidden="true">{[0,1,2,3,4].map(i=><i key={i} style={{background:`linear-gradient(to right,var(--twj-primary) ${scoreFill(value,i)}%,var(--twj-border) ${scoreFill(value,i)}%)`}}/>)}</span><b>{number===null?'未返回':`${formatReportNumber(number)} / 5`}</b></div>;
}
export function WordLevels({value}:{value?:{KET:string;PET:string;over_PET:string}}) {
 const {levels,total,comparable}=wordLevelDistribution(value);
 return <div className="cmp-v-word-levels">{comparable?<div className="cmp-v-level-stack" role="img" aria-label={levels.map(item=>`${item.label}${item.count}词`).join('，')}>{levels.map(item=><span key={item.label} style={{width:`${item.count!/total!*100}%`,background:item.color}}/>)}</div>:<p className="cmp-v-muted">本次等级占比暂不合并显示</p>}
  <dl>{levels.map(item=><div key={item.label}><dt><i style={{background:item.color}}/>{item.label}</dt><dd>{comparable?<>{item.count} 词 <small>({(item.count!/total!*100).toFixed(1)}%)</small></>:item.raw}</dd></div>)}</dl>
 </div>;
}
