import { COMPOSITION_PHOTO_LIMIT } from './compositionPolicy';
import { CHINESE_SAMPLE_RESPONSE } from '../ChineseEssay/chineseSampleResponse';
import { CHINESE_SAMPLE_IMAGE, CHINESE_WIDTH, CHINESE_HEIGHT, CHINESE_TITLE } from '../ChineseEssay/chineseDemoCase';
import { ENGLISH_SAMPLE_RESPONSE, ENGLISH_SAMPLE_TEXT } from '../EnglishEssay/englishSampleResponse';
import englishImage from '../../../assets/essay-samples/english-learning.png';
import { locationBoxes, locations, sentences, type ChineseData, type EnglishData, type Location } from './algorithmTypes';
import { RECORDED_COMPOSITIONS } from './recordedCompositionData';

export type Language = 'chinese' | 'english';
export type Photo = { id: string; src: string; width: number; height: number; name: string; sha256?:string; sourceSha256?:string };
export type Input = { mode: 'image' | 'url' | 'text'; photos: Photo[]; urls: string; text: string; grade: string; comment: string; preprocess: boolean; sampleId: string | null };
export type Note = { id: string; kind: 'error' | 'highlight'; label: string; quote: string; comment: string; paragraph: number; sentenceOrder?:number; location: Location[]; after?: string; correctedSentence?: string; start?: number; sourceQuote?:string };
export type DraftChange = {id:string;paragraph:number;start:number;before:string;after:string};
export type Recording = {capturedAt:string;requestId:string;provider:string;grade:string;comment:string|null;preprocess:boolean;preprocessed:boolean};
export type CompositionReport = { id: string; groupId: string; version: number; language: Language; title: string; createdAt: number; input: Input; data: ChineseData | EnglishData; sampleId: string; reviews?: Record<string, string>; draftChanges?: DraftChange[]; recording?:Recording };
export type Sample = { id: string; language: Language; title: string; photo: Photo; data: ChineseData | EnglishData; source?: string; sourceLabel?: string; excerpt?: boolean; recording?:Recording; recordedReviews?:Record<string,string>; responsePath?:string };
export const CHINESE_GRADES = ['学前','小一','小二','小三','小四','小五','小六','初一','初二','初三','高一','高二','高三'];
export function chineseGradeLabel(grade:string) {
 const label=CHINESE_GRADES[Number(grade)]||grade;
 return label.replace(/^小([一二三四五六])$/, '小学$1年级');
}
export const ENGLISH_GRADES = ['KET', ...Array.from({ length: 9 }, (_, i) => String(i + 1))];
export const DEFAULT_CHINESE_COMMENT='3'; // 通用型，产品固定使用，不向学生展示选择。
export const newInput = (language: Language): Input => ({mode:'image',photos:[],urls:'',text:'',grade:language==='chinese'?'3':'KET',comment:language==='chinese'?DEFAULT_CHINESE_COMMENT:'1',preprocess:true,sampleId:null});
export function validateCompositionInput(input:Input,language:Language):string {
 const limit=COMPOSITION_PHOTO_LIMIT;
 if(input.mode==='text'&&!input.text.trim())return '请先输入作文正文，每行或空行分隔一段。';
 if(input.mode==='image'){
  if(!input.photos.length)return '请先拍摄、上传图片，或选择一篇示例作文。';
  if(input.photos.length>limit)return `同一篇作文最多 ${limit} 张图片。`;
 }
 if(input.mode==='url'){
  const urls=input.urls.split('\n').map(s=>s.trim()).filter(Boolean);
  if(!urls.length)return '请填写图片 URL，每行一张。';
  if(urls.length>limit)return `同一篇作文最多 ${limit} 个图片 URL。`;
  if(urls.some(u=>{try{return !['http:','https:'].includes(new URL(u).protocol);}catch{return true;}}))return '请填写有效的 http 或 https 图片 URL，每行一张。';
 }
 return '';
}

// Public images are used only for short, manually verified excerpts. These are authored
// demonstration fixtures, never service responses or assessments of the original authors.
const pillowText = '门口还放着一盆向日葵，朝正美着太阳公公眯眯笑呢。';
const pillow = structuredClone(CHINESE_SAMPLE_RESPONSE.data);
pillow.original_essay_info = {answer_title:'我的抱枕 · 片段',original_paragraph_list:[pillowText],original_sentence_list:sentences([pillowText],'cn'),original_paragraph_location:[],font_size:[],page_font_size:[],page_rotate:[0]};
pillow.overall_result = {total_score:82,total_comment:'这个片段把图案里的向日葵写成会微笑的伙伴，让静态的抱枕有了生气。读者能感受到作者对它的喜爱。',total_suggestion:'先核对“朝正美着”的字词，再保留向日葵的拟人描写。这里仅展示一个已核对的片段，评分为交互演示值。',category_score:{theme:{score:4,comment:'片段围绕抱枕图案展开。'},organization:{score:4,comment:'由门口的图案写到向日葵；全文结构未作核验。'},content:{score:4,comment:'选取向日葵的细节，画面具体。'},expression:{score:4,comment:'拟人富有童趣；个别字词需要核对。'}},paragraph_comment:[{paragraph_id:0,comment:'让向日葵“笑”起来，表达了喜爱。先改准字词，再读一遍句子是否顺畅。'}]};
pillow.features_result = {total_char_num:pillowText.replace(/[，。]/g,'').length,total_sentence_num:1,text_length_type:-1};
pillow.gec_result = {theme_info:{theme_type:1,theme_word_list:[{word:'向日葵',info:[{sentence_id:0,start_index:7,end_index:10}]}]},grammar_mistake_info:{grammar_mistake_statistic:{spell_errors:1,pinyin_nums:0},info:[{sentence_id:0,details:[{type:'spell_errors',origin:'朝正美着',corrected:'朝着',start_index:11,end_index:15,location_info:locations([{x:707,y:547,width:194,height:48}])}]}],correction_result:[pillowText.replace('朝正美着','朝着')]},grammar_sentence_mistake_info:{missing_component:[]}};
pillow.writing_highlight={idiom:{num:0,info:[]},allegorical:{num:0,info:[]},quote:{num:0,info:[]},rhetorical:{num:1,info:{personification:[{sentence_id:0,sentence_comment:'把向日葵当成人来写，让图案充满童趣。',location_info:locations([{x:40,y:609,width:380,height:44}])}]}},description:{num:0,info:{}}};
delete pillow.article_neatness;
const picnicText = 'The last weak I went on a Picnic with my friend.';
const picnic = structuredClone(ENGLISH_SAMPLE_RESPONSE.data);
picnic.original_essay_info={title:'A picnic · 片段',original_paragraph_list:[picnicText],original_sentence_list:sentences([picnicText],'en')};
picnic.overall_result={total_score:10,total_comment:'开头交代了野餐的时间、事件和同行者。可以先检查时间短语、拼写与普通名词的大小写。本报告仅演示已核对的开头句，分数为模拟值。',category_score:{organization:{score:3.5,comment:'时间、事件、人物依次展开，开头容易理解。'},language:{score:3,comment:'检查 week 与 weak 的区别，以及 picnic 的大小写。',category_comment:{num_words:'片段使用了描述日常活动的基本词汇。',spell:'weak 表示“虚弱的”，这里要用 week。',gec:'last week 作时间状语时通常不加 the。',sentence:'可以在后续句中补充地点和感受。'}},content:{score:3.5,comment:'片段交代了事件；全文内容未作评价。'}}};
picnic.features_result={num_words:11,num_words_unique:11,num_sentences:1,avg_sentence_length:11};
picnic.gec_result=[{sentence_id:0,corrected_text:'Last week I went on a picnic with my friend.',error_info:[{start_pos:0,end_pos:13,wrong_words:'The last weak',corrected_words:'Last week',error_type_level_one:'语言规范',error_type_level_two:'时间表达与拼写',error_description:'表示“上周”使用 last week；week 是“星期”，weak 是“虚弱的”。',prob:1,location_info:locations([{x:103,y:501,width:401,height:79}],true)},{start_pos:26,end_pos:32,wrong_words:'Picnic',corrected_words:'picnic',error_type_level_one:'书写规范',error_type_level_two:'大小写',error_description:'picnic 是普通名词，出现在句中时使用小写。',prob:1,location_info:locations([{x:91,y:573,width:208,height:57}],true)}]}];
picnic.writing_highlight={clause_info:{attributive_clause:{descriptions:'定语从句',info:[]},object_clause:{descriptions:'宾语从句',info:[]},adverbial_clause:{descriptions:'状语从句',info:[]}},conjunctions_info:{conjunctions_descriptions:{},conjunction_list:[]},sentence_patterns:[],phrases:[{sentence_id:0,sentence:'went on a Picnic',meaning:'go on a picnic 是描述野餐活动的常用搭配；picnic 的大小写应另行订正。',start_pos:16,end_pos:32,location_info:locations([{x:550,y:525,width:344,height:59},{x:91,y:573,width:208,height:57}],true)}]};
picnic.suggestion=[];

// Full fixtures demonstrate optional response sections; every value remains simulated.
// Public-image excerpts intentionally omit these fields to exercise missing-data states.
const chineseFull=structuredClone(CHINESE_SAMPLE_RESPONSE.data);
chineseFull.features_result={...chineseFull.features_result,total_term_num:336,term_type:{noun_num:79,verb_num:96,adj_num:24,adv_num:31,conjunction_num:18}};
chineseFull.article_neatness={total_score:{score:4,confidence:.91},writing_score:{score:4,confidence:.94},scribbling_score:{score:5,confidence:.9,weighted_score:1,candidate:0},layout_score:{score:4,confidence:.92},position_score:{score:4,confidence:.89}};
const englishFull=structuredClone(ENGLISH_SAMPLE_RESPONSE.data);
englishFull.features_result={...englishFull.features_result,level_words_and_ratio:{KET:'77.4%',PET:'15.5%',over_PET:'7.1%'},readability:{score:68.2,avg_sentence_length:englishFull.features_result.avg_sentence_length,word_length:1.4}};
englishFull.writing_highlight.sentence_patterns=englishFull.writing_highlight.sentence_patterns.map(({sentence,...item})=>({...item,content:sentence,description:'使用被动语态，把表达重点放在学生获得的学习机会。'}));
englishFull.writing_highlight.phrases=englishFull.writing_highlight.phrases.map(({sentence,...item})=>({...item,content:sentence}));

export const SAMPLES: Sample[] = [
 ...RECORDED_COMPOSITIONS.map(item=>({id:item.id,language:item.language as Language,title:item.title,photo:item.metadata.images[0],data:normalizeCompositionData(item.language as Language,item.response.data as unknown as ChineseData|EnglishData),recording:item.metadata,recordedReviews:Object.fromEntries(Object.entries(item.reviews).map(([name,r])=>[name,r.text])),responsePath:`./essay-samples/real/${item.language}/response.json`})),
 {id:'cn-full',language:'chinese',title:CHINESE_TITLE,photo:{id:'cn-full',src:CHINESE_SAMPLE_IMAGE,width:CHINESE_WIDTH,height:CHINESE_HEIGHT,name:'完整作文样张'},data:chineseFull},
 {id:'cn-web',language:'chinese',title:'我的抱枕',photo:{id:'cn-web',src:'./essay-samples/chinese-pillow.jpg',width:939,height:1354,name:'网上手写例图'},data:pillow,source:'https://www.sohu.com/a/350259250_301769',sourceLabel:'公开作文展示 · 大行教育',excerpt:true},
 {id:'en-full',language:'english',title:'英语学习经验分享',photo:{id:'en-full',src:englishImage,width:600,height:800,name:'完整作文样张'},data:englishFull},
 {id:'en-web',language:'english',title:'A picnic',photo:{id:'en-web',src:'./essay-samples/english-picnic.jpg',width:1024,height:1820,name:'网上手写例图'},data:picnic,source:'https://askfilo.com/user-question-answers-english/4-a-picnic-the-last-weak-i-went-on-a-picnic-wirh-my-friend-33323131383231',sourceLabel:'Filo · 公开习作图片',excerpt:true},
];
export const sampleFor = (input: Input) => SAMPLES.find(s=>s.id===input.sampleId)||SAMPLES.find(s=>s.recording&&input.mode==='image'&&input.photos.length===1&&!!input.photos[0].sha256&&[s.photo.sha256,s.photo.sourceSha256].includes(input.photos[0].sha256));
// Mirror demo's `.get(...) or {}` handling without turning absent scores into zero.
export function normalizeCompositionData(language:Language,raw:ChineseData|EnglishData):ChineseData|EnglishData {
 const dim={comment:''},clause={descriptions:'',info:[]},group={info:[]};
 const common={original_essay_info:{original_paragraph_list:[],original_sentence_list:[]},overall_result:{total_comment:'',category_score:language==='chinese'?{theme:dim,organization:dim,content:dim,expression:dim}:{organization:dim,language:{...dim,category_comment:{num_words:'',spell:'',gec:'',sentence:''}},content:dim}},features_result:{}};
 const specific=language==='chinese'?{overall_result:{...common.overall_result,total_suggestion:'',paragraph_comment:[]},gec_result:{theme_info:{theme_word_list:[]},grammar_mistake_info:{grammar_mistake_statistic:{},info:[],correction_result:[]},grammar_sentence_mistake_info:{missing_component:[]}},writing_highlight:{idiom:group,allegorical:group,quote:group,rhetorical:{info:{}},description:{info:{}}}}:{gec_result:[],suggestion:[],writing_highlight:{clause_info:{attributive_clause:clause,object_clause:clause,adverbial_clause:clause},conjunctions_info:{conjunctions_descriptions:{},conjunction_list:[]},sentence_patterns:[],phrases:[]}};
 const merge=(base:any,value:any):any=>{if(Array.isArray(base))return Array.isArray(value)?value:[];if(base&&typeof base==='object'){const result={...base,...(value&&typeof value==='object'?value:{})};for(const key of Object.keys(base))result[key]=merge(base[key],value?.[key]);return result;}return value??base;};
 const clean=(value:any):any=>Array.isArray(value)?value.map(clean):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([key])=>key!=='path_id').map(([key,v])=>[key,clean(v)])):value;
 const data=merge({...common,...specific},clean(raw));
 data.original_essay_info.original_sentence_list=data.original_essay_info.original_sentence_list.map((s:any)=>({...s,paragraph_id:Number.isInteger(s.paragraph_id)?s.paragraph_id:Math.max(0,data.original_essay_info.original_paragraph_list.findIndex((p:string)=>p.includes(s.original_text)))}));
 if(data.article_neatness)data.article_neatness={...data.article_neatness,...Object.fromEntries(['total_score','writing_score','scribbling_score','layout_score','position_score'].map(key=>[key,data.article_neatness[key]??{}]))};
 if(language==='english')data.suggestion=data.suggestion.map((s:any)=>({...s,candidates:Array.isArray(s.candidates)?s.candidates:[]}));
 return data;
}
export function isSampleInput(input: Input) {
 const sample=sampleFor(input); if(!sample)return false;
 // Offline fixtures retain their captured comment mode; the fixed generic product default can replay the same saved evidence.
 if(sample.recording&&(input.grade!==sample.recording.grade||(sample.language==='chinese'&&input.comment!==sample.recording.comment&&input.comment!==DEFAULT_CHINESE_COMMENT)||input.preprocess!==sample.recording.preprocess))return false;
 if(input.mode==='text')return input.text.trim()===sample.data.original_essay_info.original_paragraph_list.join('\n\n');
 if(input.mode==='url')return false;
 return input.photos.length===1 && (input.photos[0].src===sample.photo.src||Boolean(sample.recording&&input.photos[0].sha256&&[sample.photo.sha256,sample.photo.sourceSha256].includes(input.photos[0].sha256)));
}
export function notesFor(report: CompositionReport): Note[] {
 const data=normalizeCompositionData(report.language,report.data), ss=data.original_essay_info.original_sentence_list, notes:Note[]=[];
 const sentence=(id:number|string)=>ss.find(s=>String(s.sentence_id)===String(id));
 const add=(kind:Note['kind'],label:string,quote:string,comment:string,sid:number|string,location:Location[]=[],after?:string,correctedSentence?:string,start?:number)=>notes.push({id:`${kind}-${notes.length}`,kind,label,quote,comment,paragraph:sentence(sid)?.paragraph_id??0,sentenceOrder:ss.findIndex(s=>String(s.sentence_id)===String(sid)),location:location||[],after,correctedSentence,start});
 if(report.language==='chinese') {
  const d=data as ChineseData;
  d.gec_result.grammar_mistake_info.info.forEach(g=>(g.details||[]).forEach(e=>{const wire=e as typeof e&{location?:Location['location'];page?:number};add('error',['pinyin_nums','pinyin_span'].includes(e.type)?'拼音':'错别字',e.origin,'',g.sentence_id,e.location_info?.length?e.location_info:wire.location?[{page:wire.page??1,location:wire.location}]:[],e.corrected);}));
  d.gec_result.grammar_sentence_mistake_info.missing_component.forEach(g=>add('error','成分残缺',ss.find(s=>s.sentence_id===g.sentence_id)?.original_text||'',g.sentence_comment,g.sentence_id,g.location_info));
  for(const [key,label] of [['idiom','成语'],['allegorical','俗语'],['quote','佳句']] as const)d.writing_highlight[key].info.forEach(g=>(g.details||[]).forEach(e=>add('highlight',label,e.content,g.sentence_comment,g.sentence_id,e.location_info)));
  const names:Record<string,string>={fanwen:'反问',parallelism:'排比',analogy:'比喻',metaphor:'比喻',personification:'拟人',shewen:'设问',taste:'味觉',psychology:'心理',smell:'嗅觉',appearance:'外貌',enviroment:'环境',environment:'环境',shentai:'神态',language:'语言',hearing:'听觉',action:'动作',scenery:'景物',see:'视觉',touch:'触觉'};
  for(const group of [d.writing_highlight.rhetorical,d.writing_highlight.description])Object.entries(group.info).forEach(([key,items])=>(items||[]).forEach(g=>add('highlight',names[key]||key,sentence(g.sentence_id)?.original_text||'',g.sentence_comment,g.sentence_id,g.location_info)));
 } else {
  const d=data as EnglishData;
  d.gec_result.forEach(g=>(g.error_info||[]).forEach(e=>{const offset=sentenceParagraphOffset(data,g.sentence_id),start=offset>=0?offset+e.start_pos:undefined;add('error',`${e.error_type_level_one||'未返回'} / ${e.error_type_level_two||'未返回'}`,e.wrong_words,e.error_description,g.sentence_id,e.location_info,e.corrected_words,g.corrected_text,start);}));
  Object.entries(d.writing_highlight.clause_info).forEach(([key,g])=>(g?.info||[]).forEach(e=>add('highlight',({attributive_clause:'定语从句',object_clause:'宾语从句',adverbial_clause:'状语从句'} as Record<string,string>)[key],sentence(e.sentence_id)?.original_text||'',g.descriptions,e.sentence_id,e.location_info)));
  d.writing_highlight.conjunctions_info.conjunction_list.forEach(g=>(g.conjunctions||[]).forEach(e=>add('highlight','连词',sentence(g.sentence_id)?.original_text||e.word,[e.word,d.writing_highlight.conjunctions_info.conjunctions_descriptions[e.type]].filter(Boolean).join(' · '),g.sentence_id,e.location_info)));
  d.writing_highlight.sentence_patterns.forEach(e=>add('highlight','特殊句式',e.content||e.sentence||sentence(e.sentence_id)?.original_text||'',e.description||'',e.sentence_id,e.location_info));
  d.writing_highlight.phrases.forEach(e=>{add('highlight','词组短语',e.content||e.sentence||sentence(e.sentence_id)?.original_text||'',e.meaning||'',e.sentence_id,e.location_info);const s=sentence(e.sentence_id),offset=sentenceParagraphOffset(data,e.sentence_id);if(s&&offset>=0&&Number.isInteger(e.start_pos)&&Number.isInteger(e.end_pos)){const n=notes.at(-1)!;n.start=offset+e.start_pos;n.sourceQuote=s.original_text.slice(e.start_pos,e.end_pos);}});
 }
 return [...notes].sort(compareReadingNotes);
}
export function compareReadingNotes(a:Note,b:Note) {
 const order=(n:Note)=>n.sentenceOrder!==undefined&&n.sentenceOrder>=0?n.sentenceOrder:Number.MAX_SAFE_INTEGER;
 return a.paragraph-b.paragraph||order(a)-order(b)||(a.start??Number.MAX_SAFE_INTEGER)-(b.start??Number.MAX_SAFE_INTEGER);
}
export function notePage(note:Note) {return Math.max(0,(note.location[0]?.page??1)-1);}
export function sentenceParagraphOffset(data:ChineseData|EnglishData,id:number|string) {
 const info=data.original_essay_info,target=info.original_sentence_list.find(s=>String(s.sentence_id)===String(id));if(!target)return -1;
 const paragraph=info.original_paragraph_list[target.paragraph_id];if(typeof paragraph!=='string')return -1;let cursor=0;
 for(const s of info.original_sentence_list.filter(s=>s.paragraph_id===target.paragraph_id)){
  const text=s.original_text.trimEnd(),index=paragraph.indexOf(text,cursor);if(index<0)continue;
  if(String(s.sentence_id)===String(id))return index;cursor=index+text.length;
 }
 return -1;
}
export function suggestionDraftChange(report:CompositionReport,index:number,word:string):DraftChange|null {
 if(report.language!=='english')return null;
 const d=report.data as EnglishData,s=d.suggestion[index],info=s?.word_info;
 if(!info||!s.word||!s.candidates?.includes(word))return null;
 const sentence=d.original_essay_info.original_sentence_list.find(p=>String(p.sentence_id)===String(info.sentence_id)),offset=sentenceParagraphOffset(d,info.sentence_id);
 if(!sentence||offset<0||!Number.isInteger(info.start_pos))return null;
 const start=offset+info.start_pos,paragraph=sentence.paragraph_id;
 if(d.original_essay_info.original_paragraph_list[paragraph]?.slice(start,start+s.word.length)!==s.word)return null;
 return {id:`suggestion-${index}`,paragraph,start,before:s.word,after:word};
}
export function draftParagraphParts(report:CompositionReport) {
 return report.data.original_essay_info.original_paragraph_list.map((text,paragraph)=>{
  const parts:{text:string;change?:DraftChange}[]=[];let cursor=0;
  for(const change of (report.draftChanges||[]).filter(c=>c.paragraph===paragraph).sort((a,b)=>a.start-b.start||a.before.length-b.before.length)){
   // Ignore stale or overlapping saved edits instead of changing the wrong words.
   if(!Number.isInteger(change.start)||change.start<cursor||change.start>text.length||text.slice(change.start,change.start+change.before.length)!==change.before)continue;
   parts.push({text:text.slice(cursor,change.start)},{text:change.after,change});cursor=change.start+change.before.length;
  }
  parts.push({text:text.slice(cursor)});return parts;
 });
}
export function draftParagraphs(report:CompositionReport) {
 return draftParagraphParts(report).map(parts=>parts.map(part=>part.text).join(''));
}
export function toggleDraftChange(report:CompositionReport,change:DraftChange) {
 const previous=report.draftChanges||[],existing=previous.find(c=>c.id===change.id);
 return {...report,draftChanges:existing?.after===change.after?previous.filter(c=>c.id!==change.id):[...previous.filter(c=>c.id!==change.id&&(c.paragraph!==change.paragraph||c.start+c.before.length<=change.start||c.start>=change.start+change.before.length)),change]};
}
export function noteDraftChange(report:CompositionReport,note:Note):DraftChange|null {
 if(note.after===undefined||note.after==='UNK')return null;
 const paragraph=report.data.original_essay_info.original_paragraph_list[note.paragraph],start=note.start??paragraph?.indexOf(note.quote);
 if(!paragraph||!Number.isInteger(start)||start<0||paragraph.slice(start,start+note.quote.length)!==note.quote)return null;
 let after=note.after;
 // Returned insertions carry no whitespace; keep adjacent English words separated in the draft.
 if(!note.quote&&after){if(/[\p{L}\p{N}]$/u.test(paragraph.slice(0,start))&&/^[\p{L}\p{N}]/u.test(after))after=' '+after;if(/[\p{L}\p{N}]$/u.test(after)&&/^[\p{L}\p{N}]/u.test(paragraph.slice(start)))after+=' ';}
 return {id:note.id,paragraph:note.paragraph,start,before:note.quote,after};
}
export { locationBoxes };
export const PRESET_NAMES=['分段点评','鼓励型评语','建议型评语','好词好句赏析'] as const;
export function presets(language:Language):Record<string,string> {return language==='chinese'?{
 '分段点评':'你的角色是一名语文老师，我是一位小学生，请对用户输入的作文的每个段落进行分别点评。要求：1、知识范围：小学；2、对话风格：鼓励型；3、每个段落的点评请以「作文第一段点评」「作文第二段点评」等格式开头；4、一句话说明优点，一句话说明缺点，一句话给出建议，三句话连成一段；5、不要举例子，不要引用原文，忽略错别字。参考格式：「你的作文……部分，因为……，写得很好！不过，……，建议你……。」\n用户输入的作文如下：\n',
 '鼓励型评语':'你是一位温柔的语文老师，请用鼓励的语气点评这篇作文：先说两个具体的优点，再给一条可操作的建议。作文：\n',
 '建议型评语':'你是严格的语文老师，请指出这篇作文的两个优点和两条具体的修改建议，条理清晰。作文：\n',
 '好词好句赏析':'请找出这篇作文中的好词好句并赏析，列出3-5处，说明好在哪里。作文：\n',
 }:{'分段点评':"You are an English teacher. Comment on each paragraph of the student's essay. For each paragraph, give one strength, one weakness, and one suggestion in one paragraph. Start each with 'Paragraph 1:', 'Paragraph 2:', etc. Ignore minor spelling errors.\nThe essay:\n",'鼓励型评语':'You are a kind English teacher. Praise this essay: mention two specific strengths, then give one actionable suggestion. The essay:\n','建议型评语':'As a strict English teacher, point out two strengths and two concrete revision suggestions for this essay. The essay:\n','好词好句赏析':'Pick 3-5 good words/phrases or sentence patterns from this essay and explain why they are effective. The essay:\n'};}
export function demoReview(report:CompositionReport,name:string):string {
 if(report.recording)return report.reviews?.[name]||SAMPLES.find(s=>s.recording?.requestId===report.recording?.requestId)?.recordedReviews?.[name]||'';
 const d=report.data, notes=notesFor(report), highlights=notes.filter(n=>n.kind==='highlight');
 if(report.language==='english') {
  const excerpt=report.sampleId==='en-web';
  if(name==='分段点评')return excerpt?'Paragraph 1:\nYour opening makes the event and companion clear. The time expression and one capital letter need attention. Check the spelling of the word for a seven-day period, then read the opening aloud.':[
   'Paragraph 1:\nYou explain several useful learning habits and use a clear comparison. The opening and some common expressions need checking. Correct these expressions, then add a brief example of how one habit helped you.',
   'Paragraph 2:\nThe suggestions follow a clear order and explain what students need. Some recommendations are still rather general. Describe one practical classroom activity and explain its purpose.',
   'Paragraph 3:\nThe final paragraph gives concrete activity ideas. The ending could connect more strongly to your main message. Finish by explaining how these activities would help classmates learn.'
  ].join('\n\n');
  if(name==='好词好句赏析')return excerpt?'Useful phrase\nThe opening uses the familiar expression for taking part in a picnic. Keep this everyday phrasing and check the capital letter in the noun. This is a short excerpt, so no additional examples have been invented.':[
   '1. A comparison\nComparing vocabulary to building materials makes an abstract learning idea easy to understand.',
   '2. An object clause\nThe clause about using learned knowledge explains what students should put into practice.',
   '3. Sequencing words\nThe ordered linking words help listeners follow the recommendations.',
   '4. Passive voice\nThe passive construction puts the focus on opportunities for students.'
  ].join('\n\n');
  return excerpt?`Strength 1\nThe opening identifies a clear everyday event.\n\nStrength 2\nThe reader knows who accompanied the writer.\n\nSuggestion 1\nCheck the time expression and spelling in the opening.${name==='建议型评语'?'\n\nSuggestion 2\nUse a lowercase letter for the ordinary noun naming the activity.':''}`:`Strength 1\nYou describe specific learning habits instead of only saying that English is important.\n\nStrength 2\nThe comparison and ordered recommendations make the speech easy to follow.\n\nSuggestion 1\nCheck the missing place expression, articles and spelling before reading the speech aloud.${name==='建议型评语'?'\n\nSuggestion 2\nAdd one short example showing how a learning habit helped you.':''}`;
 }
 if(name==='好词好句赏析')return highlights.length?highlights.map((n,i)=>`${i+1}. ${n.label}\n${n.quote}\n${n.comment}`).join('\n\n'):'当前片段未返回可供赏析的写作亮点。可以先从具体动作或感受入手，补充一句自己的表达。';
 if(name==='分段点评')return d.original_essay_info.original_paragraph_list.map((_,i)=>{
  const c=report.language==='chinese'?(d as ChineseData).overall_result.paragraph_comment.find(p=>p.paragraph_id===i)?.comment:undefined;
  const local=notes.filter(n=>n.paragraph===i),good=local.find(n=>n.kind==='highlight'),bad=local.find(n=>n.kind==='error');
  return `${report.language==='chinese'?`作文第${i+1}段点评`:`Paragraph ${i+1}:`}\n${c||`${good?.comment||'本段表达围绕写作主题展开。'} ${bad?.comment||'还可以进一步写清具体的经历与感受。'} 建议${bad?.after?`先核对“${bad.quote}”与“${bad.after}”的区别。`:'补充一个与主题相关的细节，再读一遍句子是否顺畅。'}`}`;
 }).join('\n\n');
 const dims=Object.values(d.overall_result.category_score),changes=notes.filter(n=>n.kind==='error');
 return `优点一\n${dims[0]?.comment||d.overall_result.total_comment}\n\n优点二\n${highlights[0]?.comment||dims[1]?.comment}\n\n修改建议\n${report.language==='chinese'?(d as ChineseData).overall_result.total_suggestion:changes[0]?.comment||'补充一个具体的经历，让观点更有依据。'}${name==='建议型评语'?`\n\n再进一步\n${changes[1]?.comment||'修改后通读全文，检查段落衔接是否自然。'}`:''}`;
}
