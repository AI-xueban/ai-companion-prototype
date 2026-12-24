import React from 'react';
import { CompositionPicker } from './CompositionPicker';
import { CHINESE_GRADES, ENGLISH_GRADES, type Input, type Language } from './compositionModel';
const gradeLabel=(index:number)=>index>0&&index<10?['一','二','三','四','五','六','七','八','九'][index-1]+'年级':CHINESE_GRADES[index];
export function CompositionCaptureSettings({language,input,onChange,disabled}:{language:Language;input:Input;onChange:(patch:Partial<Input>)=>void;disabled?:boolean}){
 if(language==='english')return <CompositionPicker label="批改标准" value={input.grade} options={ENGLISH_GRADES.map(value=>({value,label:value==='KET'?value:value+'年级'}))} featured="KET" onChange={grade=>onChange({grade})} disabled={disabled}/>;
 return <CompositionPicker label="年级" value={input.grade} options={CHINESE_GRADES.map((_,index)=>({value:String(index),label:gradeLabel(index)}))} onChange={grade=>onChange({grade})} disabled={disabled}/>;
}
