export type EnglishFeedbackMode='appreciation'|'paragraph'|'advice';
export type FeedbackPreviewState='idle'|'loading'|'ready'|'empty'|'error';
export const ENGLISH_FEEDBACK_LIMITS={appreciation:3,paragraph:3,advice:2} as const;
export const ENGLISH_FEEDBACK_EXPLANATION_LIMIT=40;
export type EnglishFeedbackItem={paragraphId:number;quote:string;explanation:string};
export const feedbackPreviewStates=[{id:'idle',label:'尚未生成'},{id:'loading',label:'正在生成'},{id:'ready',label:'生成完成（精简内容）'},{id:'empty',label:'没有可用内容'},{id:'error',label:'生成失败'}] as const;

// Validate complete structured output before display. Over-limit prose is rejected,
// never cut mid-sentence. [] is a valid result and must not be padded with examples.
export function validateEnglishFeedback(mode:EnglishFeedbackMode,value:unknown,paragraphs:readonly string[]):value is EnglishFeedbackItem[] {
 if(!Array.isArray(value)||value.length>ENGLISH_FEEDBACK_LIMITS[mode])return false;
 const seen=new Set<string>();
 return value.every(item=>{
  if(!item||!Number.isInteger(item.paragraphId)||typeof item.quote!=='string'||typeof item.explanation!=='string')return false;
  const paragraph=paragraphs[item.paragraphId],explanation=item.explanation.trim();
  if(typeof paragraph!=='string'||!item.quote.trim()||!paragraph.includes(item.quote)||!explanation||[...explanation].length>ENGLISH_FEEDBACK_EXPLANATION_LIMIT||!/[\p{Script=Han}]/u.test(explanation))return false;
  const key=`${item.paragraphId}:${item.quote}`;if(seen.has(key))return false;seen.add(key);return true;
 });
}
