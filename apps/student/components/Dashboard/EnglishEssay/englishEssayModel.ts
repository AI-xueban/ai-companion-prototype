import type { WritingRequirement } from '../EssayShared/EssayCaptureWizard';
import { createEnglishSampleResponse, ENGLISH_RULES, ENGLISH_SAMPLE_TEXT, ENGLISH_SAMPLE_TITLE, englishWords, isEnglishSample } from './englishSampleResponse';
import { type AlgorithmResponse, type EnglishData, type Location } from '../EssayShared/algorithmTypes';
export const SAMPLE_TITLE = ENGLISH_SAMPLE_TITLE;
export const SAMPLE_TEXT = ENGLISH_SAMPLE_TEXT;
export const GRADE_LABELS = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '七年级', '八年级', '九年级'];
export type EssayPhoto = { id: string; src: string; name: string; rotation: number; sample?: boolean };
export type EssayDraft = { title: string; text: string; grade: string; questionType: '0' | '1'; prompt: string; keypoints: string; minWords: string };
export type EssayNote = { id: string; start: number; end: number; before: string; after: string; label: string; explanation: string; kind: 'error' | 'suggestion' | 'highlight'; location: Location[]; candidates?: string[] };
export type EssayReport = { id: string; groupId: string; version: number; createdAt: number; draft: EssayDraft; requirement?: WritingRequirement; demo: boolean; notes: EssayNote[]; highlights: EssayNote[]; score: number | null; dimensions: { label: string; score: number; comment: string }[]; response?: AlgorithmResponse<EnglishData> };
export const emptyDraft = (grade = 'KET'): EssayDraft => ({ title: '', text: '', grade, questionType: '0', prompt: '', keypoints: '', minWords: '' });
export const wordCount = (text: string) => englishWords(text).length;
export const isSampleText = isEnglishSample;
export function validateDraft(draft: EssayDraft, hasPhotos = false): string {
  if (!draft.text.trim() && !hasPhotos) return '请先拍摄作文，或输入英文正文。';
  if (draft.text.length > 3000) return '正文不能超过 3000 个字符，请精简后再试。';
  if (draft.text.trim() && (!/[A-Za-z]/.test(draft.text) || /[\u3400-\u9fff]/.test(draft.text))) return '当前仅支持英文正文，请移除正文中的中文内容。';
  const instructions = draft.questionType === '1' ? draft.keypoints : draft.prompt;
  if (instructions.trim() && (!/[A-Za-z]/.test(instructions) || /[\u3400-\u9fff]/.test(instructions))) return '写作题目与要点请使用英文填写。';
  if (!['KET', ...GRADE_LABELS.map((_, i) => String(i + 1))].includes(draft.grade)) return '请选择有效的批改年级。';
  if (draft.minWords && (!Number.isInteger(Number(draft.minWords)) || Number(draft.minWords) < 1 || Number(draft.minWords) > 1500)) return '最少词数请填写 1—1500 之间的整数。';
  return '';
}

export function makeReport(draft: EssayDraft, groupId: string, version: number): EssayReport {
  const demo = isSampleText(draft.text), response = demo ? createEnglishSampleResponse(draft.text) : undefined;
  const notes: EssayNote[] = [], highlights: EssayNote[] = [];
  if (response) {
    const data = response.data, sentenceList = data.original_essay_info.original_sentence_list;
    const sentenceOffset = (sentenceId: number | string) => {
      const sentence = sentenceList.find(s => String(s.sentence_id) === String(sentenceId))!;
      const paragraph = data.original_essay_info.original_paragraph_list[sentence.paragraph_id];
      let cursor = 0, paragraphOffset = 0;
      data.original_essay_info.original_paragraph_list.slice(0, sentence.paragraph_id + 1).forEach(p => { paragraphOffset = draft.text.indexOf(p, cursor); cursor = paragraphOffset + p.length; });
      return paragraphOffset + paragraph.indexOf(sentence.original_text);
    };
    data.gec_result.forEach(item => item.error_info.forEach((e, i) => notes.push({ id: 'error-' + item.sentence_id + '-' + i, start: sentenceOffset(item.sentence_id) + e.start_pos, end: sentenceOffset(item.sentence_id) + e.end_pos, before: e.wrong_words, after: e.corrected_words, label: e.error_type_level_two, explanation: e.error_description, kind: 'error', location: e.location_info })));
    data.suggestion.forEach((item, i) => notes.push({ id: 'suggestion-' + i, start: sentenceOffset(item.word_info.sentence_id) + item.word_info.start_pos, end: sentenceOffset(item.word_info.sentence_id) + item.word_info.end_pos, before: item.word, after: item.candidates[0], candidates: item.candidates, label: '用词建议', explanation: ENGLISH_RULES.find(r => r.before === item.word)?.explanation || '结合句子语境选择合适的替换表达。', kind: 'suggestion', location: item.word_info.location_info }));
    const addHighlight = (id: string, sentenceId: number | string, quote: string | undefined, label: string, explanation: string | undefined, location: Location[]) => { const s = sentenceList.find(s => String(s.sentence_id) === String(sentenceId)); if (!s || !quote) return; const start = sentenceOffset(sentenceId) + s.original_text.indexOf(quote); highlights.push({ id, start, end: start + quote.length, before: quote, after: quote, label, explanation: explanation || '', kind: 'highlight', location }); };
    Object.entries(data.writing_highlight.clause_info).forEach(([key, group]) => group.info.forEach((item, i) => addHighlight('clause-' + key + i, item.sentence_id, sentenceList.find(s => s.sentence_id === item.sentence_id)!.original_text, key === 'object_clause' ? '宾语从句' : '从句表达', group.descriptions, item.location_info)));
    data.writing_highlight.conjunctions_info.conjunction_list.forEach(item => item.conjunctions.forEach(word => addHighlight('conjunction-' + item.sentence_id, item.sentence_id, word.word, '连接词', data.writing_highlight.conjunctions_info.conjunctions_descriptions[word.type], word.location_info)));
    data.writing_highlight.sentence_patterns.forEach((item, i) => addHighlight('pattern-' + i, item.sentence_id, item.sentence, '被动语态', '用 should be given 表达希望获得更多实践机会，语气自然，也能把重点放在机会本身。', item.location_info));
    data.writing_highlight.phrases.forEach((item, i) => addHighlight('phrase-' + i, item.sentence_id, item.sentence, '形象表达', item.meaning, item.location_info));
  }
  return { id: crypto.randomUUID(), groupId, version, createdAt: Date.now(), draft: { ...draft }, demo, notes, highlights, response, score: response?.data.overall_result.total_score ?? null,
    dimensions: response ? Object.entries(response.data.overall_result.category_score).map(([key, value]) => ({ label: ({ content: '内容', language: '语言', organization: '组织' } as Record<string,string>)[key], ...value })) : [],
  };
}
export function reviseText(report: EssayReport, accepted: string[], choices: Record<string,string> = {}): string {
  return report.notes.filter(n => accepted.includes(n.id)).sort((a, b) => b.start - a.start).reduce((text, note) => text.slice(0, note.start) + (note.candidates?.includes(choices[note.id]) ? choices[note.id] : note.after) + text.slice(note.end), report.draft.text);
}
export function readReports(raw: string | null): EssayReport[] {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((r): r is EssayReport => !!r && typeof r.id === 'string' && typeof r.groupId === 'string' && Number.isInteger(r.version) && typeof r.createdAt === 'number' && typeof r.draft?.text === 'string' && typeof r.draft?.title === 'string' && Array.isArray(r.notes) && Array.isArray(r.highlights) && Array.isArray(r.dimensions)).slice(0, 20);
  } catch { return []; }
}
