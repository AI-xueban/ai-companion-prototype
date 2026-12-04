// API contracts used by the demo fixtures and UI adapters. See 100tal docs 186 / 103.
// Fixtures are locally authored examples, not responses received from the service.
export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };
export type Location = { page: number; location: Point[] | Point[][] };
export type Sentence = { paragraph_id: number; sentence_id: number; original_text: string };
export type Dimension = { score: number; comment: string };
export type AlgorithmResponse<T> = { code: number; msg: string; requestId: string; data: T };
export type SentenceComment = { sentence_id: number; sentence_comment: string; location_info: Location[] };
export type Quotation = SentenceComment & { details: { content: string; start_index: number; end_index: number; location_info: Location[] }[] };
export type ChineseData = {
  original_essay_info: { answer_title: string; original_paragraph_list: string[]; original_sentence_list: Sentence[]; original_paragraph_location: Location[][]; font_size: number[]; page_font_size: { w: number; h: number }[]; page_rotate: number[] };
  overall_result: { total_score: number; total_comment: string; total_suggestion: string; category_score: Record<'theme' | 'organization' | 'content' | 'expression', Dimension>; paragraph_comment: { paragraph_id: number; comment: string }[] };
  features_result: { total_char_num: number; total_sentence_num: number; text_length_type: number; total_term_num?: number; term_type?: Record<string, number> };
  gec_result: { theme_info: { theme_type: number; theme_word_list: { word: string; info: { sentence_id: number; start_index: number; end_index: number }[] }[] }; grammar_mistake_info: { grammar_mistake_statistic: { spell_errors: number; pinyin_nums: number }; info: { sentence_id: number; details: { type: string; origin: string; corrected: string; start_index: number; end_index: number; location_info: Location[] }[] }[]; correction_result: string[] }; grammar_sentence_mistake_info: { missing_component: SentenceComment[] } };
  writing_highlight: { idiom: { num: number; info: Quotation[] }; allegorical: { num: number; info: Quotation[] }; quote: { num: number; info: Quotation[] }; rhetorical: { num: number; info: Record<string, SentenceComment[]> }; description: { num: number; info: Record<string, SentenceComment[]> } };
  article_neatness?: { total_score: { score: number; confidence: number }; writing_score: { score: number; confidence: number }; scribbling_score: { score: number; confidence: number; weighted_score: number; candidate: number }; layout_score: { score: number; confidence: number }; position_score: { score: number; confidence: number } };
};
export type EnglishData = {
  original_essay_info: { title: string; original_paragraph_list: string[]; original_sentence_list: Sentence[] };
  overall_result: { total_score: number; total_comment: string; category_score: { organization: Dimension; content: Dimension; language: Dimension & { category_comment: { num_words: string; spell: string; gec: string; sentence: string } } } };
  features_result: { num_words: number; num_words_unique: number; num_sentences: number; avg_sentence_length: number; level_words_and_ratio?: { KET: string; PET: string; over_PET: string }; readability?: { avg_sentence_length: number; word_length: number; score: number } };
  rotate_angle: number[];
  gec_result: { sentence_id: number; corrected_text: string; error_info: { start_pos: number; end_pos: number; wrong_words: string; corrected_words: string; error_type_level_one: string; error_type_level_two: string; error_description: string; prob: number; location_info: Location[] }[] }[];
  writing_highlight: { clause_info: Record<'attributive_clause' | 'object_clause' | 'adverbial_clause', { descriptions: string; info: { sentence_id: number | string; location_info: Location[] }[] }>; conjunctions_info: { conjunctions_descriptions: Record<string, string>; conjunction_list: { sentence_id: number | string; conjunctions: { word: string; start_pos: number; end_pos: number; type: string; location_info: Location[] }[] }[] }; sentence_patterns: { sentence_id: number | string; sentence?: string; content?: string; description?: string; location_info: Location[] }[]; phrases: { sentence_id: number | string; sentence?: string; content?: string; meaning?: string; start_pos: number; end_pos: number; location_info: Location[] }[] };
  suggestion: { word: string; word_info: { sentence_id: number; start_pos: number; end_pos: number; location_info: Location[] }; candidates: string[] }[];
};
export function sentences(paragraphs: string[], language: 'cn' | 'en'): Sentence[] {
  let id = 0;
  return paragraphs.flatMap((paragraph, paragraph_id) => (paragraph.match(language === 'cn' ? /[^。！？]+[。！？]?[”]?/g : /[^.!?]+[.!?]?/g) || []).map(text => ({ paragraph_id, sentence_id: id++, original_text: text.trim() })).filter(s => s.original_text));
}
export function locations(boxes: Box[], nested = false): Location[] {
  return boxes.map(b => {
    const points = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }, { x: b.x, y: b.y }, { x: b.x + b.width, y: b.y }, { x: b.x + b.width, y: b.y + b.height }, { x: b.x, y: b.y + b.height }];
    return { page: 1, location: nested ? [points] : points };
  });
}
export function locationBoxes(info: Location[] = [], page = 1): Box[] {
  return info.filter(l => l.page === page).flatMap(l => {
    const groups = Array.isArray(l.location[0]) ? l.location as Point[][] : [l.location as Point[]];
    return groups.filter(points => points.length > 1).map(points => {
      const xs = points.map(p => p.x), ys = points.map(p => p.y);
      return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
    });
  });
}
