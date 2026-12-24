import React from 'react';
import { compositionWordGloss } from './compositionWordGlosses';
import './CompositionEnglishGloss.css';

export function CompositionEnglishGloss({text,required=true}:{text:string;required?:boolean}) {
 const meaning=compositionWordGloss(text);
 if(!meaning&&!required)return <>{text}</>;
 return <span className="cmp-english-gloss"><span lang="en">{text}</span><small lang="zh-CN">{meaning || '暂无中文释义'}</small></span>;
}

export function CompositionChineseMeaning({text}:{text:string}) {
 const meaning=compositionWordGloss(text);
 return meaning?<small className="cmp-chinese-meaning" lang="zh-CN">{meaning}</small>:null;
}
