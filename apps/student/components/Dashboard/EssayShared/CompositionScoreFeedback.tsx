import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {StudentBackButton} from '../../UI/StudentBackButton';
import {SCORE_FEEDBACK,scoreFeedback} from './scoreEncouragementPolicy';
import {notesFor,type Language} from './compositionModel';
import {boundaryReport} from './compositionBoundaryDemo';
import './CompositionScoreFeedback.css';

export function CompositionScoreFeedback({score,maximum,onClose,quiet=false}:{score:unknown;maximum:unknown;onClose?:()=>void;quiet?:boolean}) {
 const tier=scoreFeedback(score,maximum);
 return <section className={`cmp-score-feedback tier-${tier?.id||'neutral'}${quiet?' is-quiet':''}`} data-score-tier={tier?.id||'neutral'} data-motion-duration={tier?.duration||0} style={{'--score-motion':`${tier?.duration||0}ms`} as React.CSSProperties} aria-label="作文批改鼓励">
  {(tier?.id==='good'||tier?.id==='excellent')&&<div className="cmp-score-particles" aria-hidden="true">{Array.from({length:tier.id==='excellent'?8:4},(_,i)=><i key={i} style={{'--particle-x':`${12+(i*31)%78}%`,'--particle-y':`${14+(i*17)%58}%`,'--particle-turn':`${i*39}deg`} as React.CSSProperties}/>)}</div>}
  <div className="cmp-score-feedback-text"><p className="cmp-score-result">{tier?<><strong>{String(score)}</strong><span> / {String(maximum)}</span></>:'批改完成'}</p><p className="cmp-score-message" role="status">{tier?.message||'一起看看这篇作文吧'}</p></div>
  {onClose&&<button className="cmp-score-dismiss" type="button" aria-label="收起批改鼓励" onClick={onClose}>×</button>}
 </section>;
}

export function CompositionScorePreview({language,onBack}:{language:Language;onBack:()=>void}) {
 const [choice,setChoice]=useState('excellent'),[run,setRun]=useState(0),[quiet,setQuiet]=useState(false),[visible,setVisible]=useState(true),[expanded,setExpanded]=useState(false);
 const [report]=useState(()=>boundaryReport(language,1,Date.now()));
 const notes=notesFor(report).slice(0,3);
 const tier=SCORE_FEEDBACK.find(item=>item.id===choice),maximum=language==='chinese'?100:15;
 const play=()=>{setRun(value=>value+1);setVisible(true);};
 return <div className="cmp-root cmp-score-preview">
  <header className="cmp-header"><StudentBackButton aria-label="退出激励演示" onClick={onBack}/><strong>{language==='chinese'?'中文':'英文'}作文批改</strong></header>
  <div className="cmp-score-preview-stage">{visible&&<CompositionScoreFeedback key={run} score={tier?maximum*tier.example/100:null} maximum={maximum} quiet={quiet} onClose={()=>setVisible(false)}/>}</div>
  <main className="cmp-score-preview-context" aria-label="作文批注效果预览">
   <div className="cmp-score-preview-paper"><img src={report.input.photos[0]?.src} alt="保存的作文样例原文"/></div>
   <aside className="cmp-score-preview-notes"><h2>逐段批注</h2>{notes.map((note,index)=><section key={note.id}><span className="cmp-score-preview-note-number">{index+1}</span><h3>{note.label}</h3><blockquote>{note.quote}</blockquote>{note.comment&&<p>{note.comment}</p>}</section>)}</aside>
  </main>
  {createPortal(<aside className="cmp-score-review-panel" aria-label="作文分档激励演示面板">
   <button type="button" className="cmp-score-panel-toggle" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>激励动画 · 切换档位 <span>{expanded?'收起':'展开'}</span></button>
   {expanded&&<div className="boundary-body"><label>分数档位<select aria-label="作文激励档位" value={choice} onChange={e=>{setChoice(e.target.value);play();}}>{SCORE_FEEDBACK.map(item=><option value={item.id} key={item.id}>{item.label}</option>)}<option value="missing">未返回有效分数</option></select></label><button type="button" onClick={play}>重新播放动画</button><label className="cmp-score-motion-toggle"><input aria-label="减少动态效果" type="checkbox" checked={quiet} onChange={e=>{setQuiet(e.target.checked);play();}}/> 减少动态效果</label><p>{tier?`动画时长 ${(tier.duration/1000).toFixed(1)} 秒`:'缺少有效分数时不分档。'}</p><p>示例分数不写入作文记录。</p><button type="button" onClick={onBack}>退出演示</button></div>}
  </aside>,document.body)}
 </div>;
}

export function CompositionCompletionFeedback({score,maximum}:{score:unknown;maximum:unknown}) {
 const [visible,setVisible]=useState(true);
 useEffect(()=>{const timer=setTimeout(()=>setVisible(false),(scoreFeedback(score,maximum)?.duration||1200)+1000);return()=>clearTimeout(timer);},[score,maximum]);
 return visible?<CompositionScoreFeedback score={score} maximum={maximum} onClose={()=>setVisible(false)}/>:null;
}
