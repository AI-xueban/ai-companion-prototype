import { locations, sentences, type AlgorithmResponse, type Box, type EnglishData } from '../EssayShared/algorithmTypes';
export const ENGLISH_SAMPLE_TITLE = '英语学习经验分享';
export const ENGLISH_PARAGRAPHS = [
  "it's a great pleasure for me to be today and share my experience of learning English with you. I'm interested in English and hope to be an interpreter in future. Naturally it's very important for me to learn English well. As every body knows vocabulary is an important part of language, just like bricks in a building. I usually memorize twenty new words a day and put them to use whenever possible. After class, I often listen to English programs on TV and on the radio. Besides, I've learned a lot from the Internet and other sources.",
  "Now I'd like to make some suggestions on English teaching and learning in our school. Firstly, we should be given more opportunities to use what we've learned in order to have a better grasp of it. Secondly, I hope our teachers can recommend more interesting books and magazines and give us more free time to read them.",
  'Finally, I suggest we have more English activities, such as English contests and festivals.',
];
export const ENGLISH_SAMPLE_TEXT = ENGLISH_PARAGRAPHS.join('\n\n');
export const ENGLISH_TRANSCRIPTION_NOTE = '图中未写标题，此处为演示标题。正文已排除称呼“Dear teacher and schoolmates”和结束语“Thank you for listening”；第二段开头涂掉的字不计入正文。';
export const ENGLISH_RULES: { before: string; after: string; label: string; explanation: string; kind: 'error' | 'suggestion'; boxes: Box[]; candidates?: string[] }[] = [
  { before: 'to be today', after: 'to be here today', label: '缺少地点表达', explanation: '这里要表达“今天很高兴来到这里”，补充 here，成为 to be here today。', kind: 'error', boxes: [{ x: 36, y: 109, width: 110, height: 29 }] },
  { before: 'in future', after: 'in the future', label: '冠词使用', explanation: '表达“将来想成为口译员”时，使用 in the future 更合适。in future 通常表示“从今以后”。', kind: 'error', boxes: [{ x: 34, y: 174, width: 79, height: 29 }] },
  { before: 'every body', after: 'everybody', label: '单词拼写', explanation: '这里指“每个人、大家”，应使用一个单词 everybody；every body 指每一个身体或物体。', kind: 'error', boxes: [{ x: 193, y: 207, width: 117, height: 30 }] },
  { before: 'knows vocabulary', after: 'knows, vocabulary', label: '句间标点', explanation: 'As everybody knows 是放在句首的插入性从句，用逗号与后面的主句分开。', kind: 'error', boxes: [{ x: 309, y: 207, width: 165, height: 30 }] },
  { before: 'very important', after: 'essential', label: '更简洁的表达', explanation: 'essential 可以表达“至关重要”，减少 very 的使用；important 也没有语法错误，可以按自己的语气选择。', kind: 'suggestion', candidates: ['essential', 'crucial'], boxes: [{ x: 266, y: 174, width: 158, height: 29 }] },
  { before: 'interesting books', after: 'engaging books', label: '更具体的用词', explanation: 'engaging 强调书籍能吸引读者投入阅读，比 interesting 更具体。这是可选的表达建议。', kind: 'suggestion', candidates: ['engaging books', 'appealing books'], boxes: [{ x: 347, y: 552, width: 180, height: 31 }] },
];
export const englishWords = (text: string) => text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
export function isEnglishSample(text: string) {
  const normalize = (value: string) => ENGLISH_RULES.reduce((v, r, i) => [r.before, r.after, ...(r.candidates || [])].reduce((str, word) => str.replaceAll(word, `{{${i}}}`), v), value).replace(/\s+/g, ' ').trim();
  return normalize(text) === normalize(ENGLISH_SAMPLE_TEXT);
}
export function createEnglishSampleResponse(text = ENGLISH_SAMPLE_TEXT): AlgorithmResponse<EnglishData> {
  const paragraphs = text.split(/\n\s*\n/), sentenceList = sentences(paragraphs, 'en');
  const originalImage = text === ENGLISH_SAMPLE_TEXT;
  const ruleLocation = (boxes: Box[]) => originalImage ? locations(boxes, true) : [];
  const find = (quote: string) => sentenceList.find(s => s.original_text.includes(quote));
  const errors: EnglishData['gec_result'] = [];
  ENGLISH_RULES.filter(r => r.kind === 'error').forEach(rule => {
    const sentence = find(rule.before); if (!sentence) return;
    let entry = errors.find(e => e.sentence_id === sentence.sentence_id);
    if (!entry) { entry = { sentence_id: sentence.sentence_id, corrected_text: sentence.original_text, error_info: [] }; errors.push(entry); }
    entry.corrected_text = entry.corrected_text.replace(rule.before, rule.after);
    const start = sentence.original_text.indexOf(rule.before);
    entry.error_info.push({ start_pos: start, end_pos: start + rule.before.length, wrong_words: rule.before, corrected_words: rule.after, error_type_level_one: '语言规范', error_type_level_two: rule.label, error_description: rule.explanation, prob: .95, location_info: ruleLocation(rule.boxes) });
  });
  const suggestions: EnglishData['suggestion'] = ENGLISH_RULES.filter(r => r.kind === 'suggestion').flatMap(rule => {
    const sentence = find(rule.before); if (!sentence) return [];
    const start = sentence.original_text.indexOf(rule.before);
    return [{ word: rule.before, word_info: { sentence_id: sentence.sentence_id, start_pos: start, end_pos: start + rule.before.length, location_info: ruleLocation(rule.boxes) }, candidates: rule.candidates || [rule.after] }];
  });
  const count = errors.reduce((sum, e) => sum + e.error_info.length, 0), words = englishWords(text);
  const objectSentence = find("what we've learned")!, passiveSentence = find('we should be given')!, metaphorSentence = find('just like bricks')!;
  return { code: 20000, msg: 'success', requestId: 'demo-english-learning-v1', data: {
    original_essay_info: { title: '', original_paragraph_list: paragraphs, original_sentence_list: sentenceList },
    overall_result: { total_score: 13.5 - count * .5, total_comment: '演讲先分享词汇积累和听力学习的方法，再提出增加实践、阅读和活动的建议，内容充实、层次清楚。建筑砖块的比喻很形象。注意开头的地点表达、冠词、单词拼写及句间标点。', category_score: { content: { score: 4, comment: '学习经验具体，学校建议明确；可以用一个小例子说明某种学习方法带来的进步。' }, organization: { score: 4.5, comment: '经验分享与建议分段清晰，Firstly、Secondly、Finally 帮助听众跟上思路。' }, language: { score: count ? 3 : 4.5, comment: count ? '能使用从句、被动语态和比喻，仍有少量拼写、冠词与标点问题。' : '示例中的语言问题已修正，表达更准确。', category_comment: { num_words: '词汇覆盖学习方法与校园建议，内容较为丰富。', spell: text.includes('every body') ? '注意 everybody 的连写。' : '示例中的拼写问题已修正。', gec: '留意 to be here today、in the future 等常用表达。', sentence: '被动语态和宾语从句的运用较自然，适合演讲表达。' } } } },
    features_result: { num_words: words.length, num_words_unique: new Set(words.map(w => w.toLowerCase())).size, num_sentences: sentenceList.length, avg_sentence_length: Number((words.length / sentenceList.length).toFixed(1)) },
    rotate_angle: [0], gec_result: errors,
    writing_highlight: {
      clause_info: { attributive_clause: { descriptions: '定语从句', info: [] }, object_clause: { descriptions: 'what 引导宾语从句，明确指出“运用我们所学的内容”。', info: [{ sentence_id: objectSentence.sentence_id, location_info: ruleLocation([{ x: 345, y: 477, width: 211, height: 29 }]) }] }, adverbial_clause: { descriptions: '状语从句', info: [] } },
      conjunctions_info: { conjunctions_descriptions: { sequence: '用顺序连接词组织建议，让演讲更有条理。', addition: '用递进连接词补充学习经验。' }, conjunction_list: ['Firstly', 'Secondly', 'Finally', 'Besides'].flatMap(word => { const s = find(word); if (!s) return []; const start = s.original_text.indexOf(word); return [{ sentence_id: s.sentence_id, conjunctions: [{ word, start_pos: start, end_pos: start + word.length, type: word === 'Besides' ? 'addition' : 'sequence', location_info: [] }] }]; }) },
      sentence_patterns: [{ sentence_id: passiveSentence.sentence_id, sentence: passiveSentence.original_text, location_info: ruleLocation([{ x: 59, y: 477, width: 289, height: 29 }]) }],
      phrases: [{ sentence_id: metaphorSentence.sentence_id, sentence: 'just like bricks in a building', meaning: '把词汇比作建筑中的砖块，形象地说明词汇的重要性。', start_pos: metaphorSentence.original_text.indexOf('just like bricks'), end_pos: metaphorSentence.original_text.indexOf('just like bricks') + 'just like bricks in a building'.length, location_info: ruleLocation([{ x: 217, y: 243, width: 292, height: 30 }]) }],
    }, suggestion: suggestions,
  } };
}
export const ENGLISH_SAMPLE_RESPONSE = createEnglishSampleResponse();
