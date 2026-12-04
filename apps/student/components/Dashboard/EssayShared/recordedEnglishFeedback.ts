import reviews from '../../../public/essay-samples/real/english/reviews.json';
import metadata from '../../../public/essay-samples/real/english/metadata.json';
import type {CompositionReport} from './compositionModel';
import {type EnglishFeedbackMode,type EnglishFeedbackItem,validateEnglishFeedback} from './englishFeedbackPolicy';

// Concise presentation of this exact saved recording; raw model output is preserved.
const concise:Record<EnglishFeedbackMode,EnglishFeedbackItem[]>={
 appreciation:[
  {paragraphId:0,quote:'just like bricks in a building',explanation:'用砖块作比喻，把词汇的重要性讲得具体。'},
  {paragraphId:1,quote:'in order to have a better grasp of it',explanation:'用目的短语连接建议与目标，逻辑清楚。'},
  {paragraphId:2,quote:'such as English contests and festivals',explanation:'用具体活动举例，让建议更容易理解。'},
 ],
 paragraph:[
  {paragraphId:0,quote:'After class.',explanation:'开头经验具体；把句首短语后的句号改为逗号，衔接更顺。'},
  {paragraphId:1,quote:'Firstly',explanation:'建议顺序清楚；补一句阅读活动怎样帮助学习，理由会更充分。'},
  {paragraphId:2,quote:'Finally',explanation:'活动例子明确；说明活动的帮助，避免只列举名称。'},
 ],
 advice:[
  {paragraphId:0,quote:'every body',explanation:'将every body合写为everybody，表示“每个人”。'},
  {paragraphId:0,quote:'to be today',explanation:'在to be后补here，明确表达“今天来到这里”。'},
 ],
};
const keys={appreciation:'好词好句赏析',paragraph:'分段点评',advice:'建议型评语'} as const;
export function recordedEnglishFeedback(report:CompositionReport,mode:EnglishFeedbackMode):EnglishFeedbackItem[]|null {
 const source=reviews[keys[mode]],text=report.reviews?.[keys[mode]];
 if(report.language!=='english'||report.recording?.requestId!==metadata.requestId||!source?.text||text!==source.text)return null;
 const result=concise[mode];
 return validateEnglishFeedback(mode,result,report.data.original_essay_info.original_paragraph_list)?result:null;
}
