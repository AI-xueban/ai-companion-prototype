import { tabletLocalStorage } from './tabletStorage';
import type { Language } from '../components/Dashboard/EssayShared/compositionModel';

type GradeStorage=Pick<Storage,'getItem'|'setItem'>;
export const compositionGradeKey=(studentId:string,language:Language)=>`composition-preference-v1:${JSON.stringify([studentId,language])}`;
export function readCompositionGrade(studentId:string,language:Language,choices:readonly string[],fallback:string,storage:GradeStorage=tabletLocalStorage):string {
 try {const value=storage.getItem(compositionGradeKey(studentId,language));return value&&choices.includes(value)?value:fallback;}catch{return fallback;}
}
/** Only explicit selection calls this function; capture, report viewing and cancellation never do. */
export function saveCompositionGrade(studentId:string,language:Language,value:string,choices:readonly string[],storage:GradeStorage=tabletLocalStorage):boolean {
 if(!choices.includes(value))return false;
 try{storage.setItem(compositionGradeKey(studentId,language),value);return true;}catch{return false;}
}
