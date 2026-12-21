import type {CompositionReport} from './compositionModel';

export const SCORE_FEEDBACK = [
 {id:'start',label:'低于60%',message:'从一处修改开始',duration:1200,example:55},
 {id:'polish',label:'60%–低于80%',message:'继续打磨这篇作文',duration:1500,example:75},
 {id:'good',label:'80%–低于90%',message:'写得不错，继续保持',duration:1800,example:85},
 {id:'excellent',label:'90%及以上',message:'这次发挥很出色',duration:2000,example:95},
] as const;
export function scoreFeedback(score:unknown,maximum:unknown) {
 if(typeof score!=='number'||typeof maximum!=='number'||!Number.isFinite(score)||!Number.isFinite(maximum)||maximum<=0||score<0||score>maximum)return null;
 return SCORE_FEEDBACK[score*100<maximum*60?0:score*100<maximum*80?1:score*100<maximum*90?2:3];
}
// Known scales in the current prototype. New provider standards must supply their
// confirmed maximum; never infer it from the returned score or chosen school year.
export function compositionScoreMaximum(report:CompositionReport):number|null {
 return report.language==='chinese'?100:report.input.grade==='KET'?15:null;
}
