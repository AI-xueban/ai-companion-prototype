import { sentences, type AlgorithmResponse, type ChineseData } from '../EssayShared/algorithmTypes';
import { CHINESE_TITLE, CHINESE_PARAGRAPHS, chineseQuoteLocations } from './chineseDemoCase';
export { CHINESE_TITLE, CHINESE_PARAGRAPHS } from './chineseDemoCase';
const original_sentence_list=sentences(CHINESE_PARAGRAPHS,'cn');
const find=(text:string)=>original_sentence_list.find(s=>s.original_text.includes(text))!;
const corrections=[{origin:'以经',corrected:'已经'},{origin:'慢慢的',corrected:'慢慢地'}];
const grammar=find('通过这次跑步');
const metaphor=find('双腿像灌了铅');
const action=find('我握紧拳头');
export const CHINESE_SAMPLE_RESPONSE:AlgorithmResponse<ChineseData>={
  code:20000,msg:'success',requestId:'demo-chinese-persistence-v1',
  data:{
    original_essay_info:{answer_title:CHINESE_TITLE,original_paragraph_list:CHINESE_PARAGRAPHS,original_sentence_list,original_paragraph_location:CHINESE_PARAGRAPHS.map((p,i)=>chineseQuoteLocations(i,p)),font_size:[23,30],page_font_size:[{w:30,h:30}],page_rotate:[0]},
    overall_result:{total_score:82,total_comment:'文章围绕一次跑步经历展开，从害怕测试到坚持跑完，心理变化清楚。白线、小树和报名表等细节让主题有了具体的依托。跑步过程有画面感，但冲过终点的部分略显仓促，个别字词和句式还需修改。',total_suggestion:'先改正“以经”“慢慢的”和结尾的病句，再补写冲过终点时的动作、呼吸和心情，用细节替代反复说“特别高兴”。保留报名表的前后照应，让成长从一个具体动作中自然显现。',category_score:{theme:{score:5,comment:'紧扣“没有放弃”，用真实感较强的小事表现成长。'},organization:{score:4,comment:'起因、经过、结果完整，报名表首尾照应；冲线部分可以放慢叙述。'},content:{score:4,comment:'同桌陪跑和分段目标具体可信，但最后一圈的困难还可以展开。'},expression:{score:3,comment:'比喻和动作描写生动，有两处字词问题、一处成分残缺，并存在“特别”的重复。'}},paragraph_comment:[{paragraph_id:4,comment:'“特别高兴，也特别激动”比较笼统。可以补写冲过白线时的脚步、喘息，以及接过水时手的动作，让读者看到你终于坚持下来的样子。'},{paragraph_id:5,comment:'结尾的“铺平报名表”回应开头，值得保留。“坚持的重要”较概括，可以联系“把目标分成一小段”的经历，把自己的收获说得更具体。'}]},
    features_result:{total_char_num:CHINESE_PARAGRAPHS.join('').replace(/[^\u3400-\u9fff]/g,'').length,total_sentence_num:original_sentence_list.length,text_length_type:1},
    gec_result:{theme_info:{theme_type:1,theme_word_list:[{word:'坚持',info:original_sentence_list.filter(s=>s.original_text.includes('坚持')).map(s=>({sentence_id:s.sentence_id,start_index:s.original_text.indexOf('坚持'),end_index:s.original_text.indexOf('坚持')+2}))}]},grammar_mistake_info:{grammar_mistake_statistic:{spell_errors:2,pinyin_nums:0},info:corrections.map(c=>{const sentence=find(c.origin),start=sentence.original_text.indexOf(c.origin);return{sentence_id:sentence.sentence_id,details:[{type:'spell_errors',...c,start_index:start,end_index:start+c.origin.length,location_info:chineseQuoteLocations(sentence.paragraph_id,c.origin)}]};}),correction_result:CHINESE_PARAGRAPHS.map(p=>p.replace('以经','已经').replace('慢慢的','慢慢地').replace('通过这次跑步，让我明白了坚持的重要。','这次跑步，让我明白了坚持的重要。'))},grammar_sentence_mistake_info:{missing_component:[{sentence_id:grammar.sentence_id,sentence_comment:'“通过……”与“让……”连用，使句子缺少主语。删去“通过”，可改为“这次跑步，让我明白了坚持的重要。”',location_info:chineseQuoteLocations(grammar.paragraph_id,grammar.original_text)}]}},
    writing_highlight:{idiom:{num:0,info:[]},allegorical:{num:0,info:[]},quote:{num:0,info:[]},rhetorical:{num:1,info:{metaphor:[{sentence_id:metaphor.sentence_id,sentence_comment:'用“灌了铅”比喻双腿的沉重，把疲惫写得具体可感，也为后文的坚持作铺垫。',location_info:chineseQuoteLocations(metaphor.paragraph_id,'双腿像灌了铅一样沉重')}]}},description:{num:1,info:{action:[{sentence_id:action.sentence_id,sentence_comment:'“握紧”“数着”“滴”等动作，把从想放弃到继续跑的变化落在具体细节上。',location_info:chineseQuoteLocations(action.paragraph_id,action.original_text)}]}}},
  },
};
