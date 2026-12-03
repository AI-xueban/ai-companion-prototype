import type { WritingRequirement } from '../EssayShared/EssayCaptureWizard';
import { CHINESE_SAMPLE_IMAGE as sampleImage, CHINESE_WIDTH, CHINESE_HEIGHT } from './chineseDemoCase';
import { CHINESE_SAMPLE_RESPONSE } from './chineseSampleResponse';
import { locationBoxes, type AlgorithmResponse, type ChineseData, type Location } from '../EssayShared/algorithmTypes';

export type EssayPhoto = { id: string; src: string; paragraphIds: number[]; rotation: number; width: number; height: number };
export type EssayNote = { id: string; kind: 'improve' | 'highlight'; tag: string; paragraph: number; quote: string; title: string; suggestion: string; replacement?: string; noLocation?: boolean; location?: Location[] };
export type EssayMeta = { title: string; grade: string; fragment: boolean; minLength: string; maxLength: string };
export type EssayReport = { id: string; groupId: string; version: number; createdAt: string; meta: EssayMeta; requirement?: WritingRequirement; photos: EssayPhoto[]; response: AlgorithmResponse<ChineseData> };
export const ESSAY_TITLE = CHINESE_SAMPLE_RESPONSE.data.original_essay_info.answer_title;
export const PARAGRAPHS = CHINESE_SAMPLE_RESPONSE.data.original_essay_info.original_paragraph_list;
export const SAMPLE_IMAGE = sampleImage;
export const dimensions = (response = CHINESE_SAMPLE_RESPONSE) => Object.entries(response.data.overall_result.category_score).map(([key, value]) => ({ name: ({ theme: '主题', organization: '结构', content: '内容', expression: '表达' } as Record<string,string>)[key], ...value }));
export function makePhoto(_index = 0): EssayPhoto { return { id: crypto.randomUUID(), paragraphIds: PARAGRAPHS.map((_,i)=>i), rotation: 0, width: CHINESE_WIDTH, height: CHINESE_HEIGHT, src: sampleImage }; }
export function reportNotes(photos: EssayPhoto[], response = CHINESE_SAMPLE_RESPONSE): EssayNote[] {
  const data = response.data, sentences = data.original_essay_info.original_sentence_list;
  const notes: EssayNote[] = [];
  data.gec_result.grammar_mistake_info.info.forEach((item, i) => {
    const sentence = sentences.find(s => s.sentence_id === item.sentence_id); if (!sentence) return;
    item.details.forEach((detail, j) => notes.push({ id: 'word-' + i + '-' + j, kind: 'improve', tag: '字词纠错', paragraph: sentence.paragraph_id, quote: detail.origin, title: '“' + detail.origin + '”建议改为“' + detail.corrected + '”', suggestion: detail.origin === '以经' ? '“已经”表示事情发生在此前，这里应使用“已”，不是“以”。' : detail.origin === '慢慢的' ? '“慢慢”修饰动作“放慢”，这里应使用“地”。也可以精简为“我放慢脚步”。' : '请结合上下文核对字词，并参考建议修改。', replacement: detail.corrected, location: detail.location_info, noLocation: !detail.location_info.length }));
  });
  data.overall_result.paragraph_comment.forEach(item => notes.push({ id: 'paragraph-' + item.paragraph_id, kind: 'improve', tag: '段落建议', paragraph: item.paragraph_id, quote: data.original_essay_info.original_paragraph_list[item.paragraph_id], title: '第 ' + (item.paragraph_id + 1) + ' 段：内容与表达建议', suggestion: item.comment, noLocation: true }));
  for (const [key, group] of Object.entries({ idiom: data.writing_highlight.idiom, allegorical: data.writing_highlight.allegorical, quote: data.writing_highlight.quote })) {
    group.info.forEach((item, i) => { const s = sentences.find(s => s.sentence_id === item.sentence_id); if (!s) return; item.details.forEach((detail, j) => notes.push({ id: key + '-' + i + '-' + j, kind: 'highlight', tag: key === 'quote' ? '佳句引用' : key === 'idiom' ? '成语' : '俗语', paragraph: s.paragraph_id, quote: detail.content, title: '恰当引用，帮助表达', suggestion: item.sentence_comment, location: detail.location_info, noLocation: !detail.location_info.length })); });
  }
  Object.entries(data.writing_highlight.rhetorical.info).forEach(([key, items]) => items.forEach((item, i) => { const s = sentences.find(s => s.sentence_id === item.sentence_id); if (!s) return; notes.push({ id: 'rhetorical-' + key + i, kind: 'highlight', tag: key === 'personification' ? '拟人' : key === 'metaphor' ? '比喻' : '修辞', paragraph: s.paragraph_id, quote: s.original_text, title: '让表达更生动可感', suggestion: item.sentence_comment, location: item.location_info, noLocation: !item.location_info.length }); }));
  data.gec_result.grammar_sentence_mistake_info.missing_component.forEach((item,i)=>{const s=sentences.find(s=>s.sentence_id===item.sentence_id);if(s)notes.push({id:'grammar-'+i,kind:'improve',tag:'病句修改',paragraph:s.paragraph_id,quote:s.original_text,title:'检查句子成分是否完整',suggestion:item.sentence_comment,location:item.location_info,noLocation:!item.location_info.length});});
  Object.entries(data.writing_highlight.description.info).forEach(([key,items])=>items.forEach((item,i)=>{const s=sentences.find(s=>s.sentence_id===item.sentence_id);if(s)notes.push({id:'description-'+key+i,kind:'highlight',tag:key==='action'?'动作描写':'细节描写',paragraph:s.paragraph_id,quote:s.original_text,title:'用细节呈现人物变化',suggestion:item.sentence_comment,location:item.location_info,noLocation:!item.location_info.length});}));
  return notes.filter(n => photos.some(p => p.paragraphIds.includes(n.paragraph)));
}
export function noteRects(note: EssayNote, _photo: EssayPhoto) { return locationBoxes(note.location); }
export const wordCount = (photos: EssayPhoto[]) => [...new Set(photos.flatMap(p => p.paragraphIds))].reduce((sum, id) => sum + (PARAGRAPHS[id] || '').replace(/[^\u3400-\u9fff]/g, '').length, 0);
