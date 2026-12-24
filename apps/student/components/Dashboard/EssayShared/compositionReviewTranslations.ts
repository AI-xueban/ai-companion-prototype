import englishReviews from '../../../public/essay-samples/real/english/reviews.json';
import englishMetadata from '../../../public/essay-samples/real/english/metadata.json';
import type {CompositionReport} from './compositionModel';

// Chinese presentation translations of the captured reviews, not new provider output.
// Match both the recorded essay and the exact source text; never translate another essay by key alone.
export const ENGLISH_REVIEW_ZH:Record<string,string>={
 '分段点评':`### 第1段点评
这一段的优点是把词汇比作“bricks in a building”（建筑中的砖块），形象地说明了词汇对语言学习的基础作用。不过，句子结构存在碎片化的问题，尤其是“After class”和“Besides”后误用了句号，打断了意思的衔接。建议用逗号或连词把这些片段与前后句连接起来，让句子更流畅、语法更完整。

### 第2段点评
这一段使用“Firstly”和“Secondly”等衔接词，有条理地组织建议，结构清楚。不足之处是没有进一步说明这些改变具体会怎样帮助学生，论述显得有些笼统。建议为每条建议补充一句解释或一个例子，例如说明阅读有趣的杂志怎样提高学习动力，并帮助学生在语境中理解英语。

### 第3段点评
这一小段直接提出英语比赛、节日活动等具体例子，表达清楚。但与前面的段落相比，内容较短，衔接略显突然，也没有解释这些活动为什么有帮助。建议补充一句，说明参加这些活动怎样增强自信、锻炼实际口语能力。

### 第4段点评
这一结尾礼貌、简洁，能让听众知道演讲即将结束。不过，表达比较常规，没有进一步强化主旨，也较难留下鲜明印象。建议增加一句鼓励或行动倡议，例如表达希望大家共同努力、改善学校英语学习的愿望。`,
 '建议型评语':`早上好，请坐。作为你的英语老师，我看过了这篇演讲稿。你的写作意图明确，结构也有条理，不过还存在一些基础语言错误和表达问题，需要继续修改，才能让文章更成熟。

下面是两个优点和两条具体修改建议。

### 优点

1. **结构清楚，衔接有条理**
你把演讲组织成了几个明确的部分：带有个人背景的开头、具体的教学与学习建议、补充的活动建议，以及结尾。“开头→个人经历→建议→结尾”的顺序容易理解。“Firstly”“Secondly”“Finally”等衔接词也能帮助听众跟上你的思路。

2. **比喻运用有效**
把词汇比作“bricks in a building”，是一种有效的修辞表达。这个具体、直观的画面能帮助听众理解词汇在语言学习中的基础作用，也说明你在尝试吸引听众，而不只是罗列事实。

### 具体修改建议

1. **改正标点和句子不完整的问题**
文中有几处标点错误，造成了句子片段，影响阅读：
- 原表达：“After class. I often listen...”和“Besides. I've learned...”。
- 修改原因：“After class”和“Besides”是句首引导成分，并不是完整的句子，因此后面应使用逗号。
- 修改示例：“After class, I often listen...”和“Besides, I've learned...”。
- 另外，“every body”应合写为“everybody”，“when ever”应合写为“whenever”。

2. **让演讲语气更正式，语法更准确**
有些表达对学校演讲来说略显随意，或不够准确：
- “it's a great pleasure for me to be today”不够自然，也不完整。这里需要表达“今天站在这里”或“今天在这里发言”，而不只是“be”。
- 修改示例：“It is a great pleasure to **stand here today** and share my experience...”。
- “in future”缺少定冠词，可改为“in **the** future”。
- “Now I'd like & to make...”中多了符号“&”，语气也稍显随意。
- 修改示例：“Now, I would like to offer some suggestions...”。正式演讲中可避免“I'd”这样的缩写，使用“I would”。

### 最后提醒
请根据这些建议修改演讲稿，重点检查句首引导成分后面的标点，并保持尊重、正式的语气。希望下次课能看到你修改后的稿子。`,
 '好词好句赏析':`下面选出文中值得学习的词语、短语和句式，并说明它们的表达效果。

### 1. “Just like bricks in a building”——形象的比喻
- 所在位置：第1段，“...vocabulary is an important part of language, just like bricks in a building.”。
- 表达效果：把词汇比作“砖块”，让“词汇对语言学习很重要”这个抽象观点变得具体、直观。没有一块块砖，就无法建起楼房；同样，没有一个个单词，也难以完成有意义的交流。这个比喻让观点更清楚，也更容易被记住。

### 2. “Put them to use whenever possible”——自然的词组搭配
- 所在位置：第1段，“I usually memorize twenty new words a day and put them to use whenever possible.”。
- 表达效果：“put to use”表示“加以运用”，比简单的“use them”更能体现主动应用和练习的意思。与“whenever possible”（只要有机会）结合，表现出积极、投入的学习态度，也体现了较自然的英语搭配，而不是生硬直译。

### 3. “In order to have a better grasp of it”——清楚地表达目的
- 所在位置：第2段，“...we should be given more opportunities to use what we've learned in order to have a better grasp of it.”。
- 表达效果：“in order to”明确说明目的，让建议的逻辑更清楚。“grasp”比“understand”或“know”更强调深入、牢固地掌握；“have a better grasp of”是一种较丰富的搭配，让表达不局限于基础词汇。

### 4. “Firstly,... Secondly,... Finally,...”——有条理的衔接词
- 所在位置：第2段和第3段。
- 表达效果：这些衔接词按照顺序组织建议，结构清楚，能帮助听众理解演讲的推进。在演讲或说理文章中，它们能引导听众跟上论证，也让内容更连贯。

### 补充赏析：“It's a great pleasure for me to...”——礼貌的演讲开场
- 所在位置：第1段。
- 表达效果：这是礼貌、正式的开场表达，能营造尊重、积极的语气，帮助演讲者从一开始就与老师和同学建立联系。虽然是常见句式，但在公开演讲中仍然有效。`,
};

export function localizeCompositionReview(report:CompositionReport,key:string,text:string):string {
 const source=englishReviews[key as keyof typeof englishReviews];
 const sameRecording=report.recording?.requestId===englishMetadata.requestId||(!report.recording&&report.sampleId==='en-recorded');
 return report.language==='english'&&sameRecording&&source?.text===text?ENGLISH_REVIEW_ZH[key]||text:text;
}
