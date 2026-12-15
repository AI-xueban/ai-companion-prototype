import type { UniversalQuizQuestion } from '../components/Quiz/UniversalQuizView';

/** Local prototype fixtures. No student service, vendor endpoint or account is queried. */
export type LearningQueryKind = 'learning' | 'questions' | 'videos' | 'tasks' | 'mistakes' | 'memory' | 'messages' | 'growth' | 'works' | 'context';
export type LearningQueryScenario = 'ready' | 'empty' | 'error' | 'no-access';
export interface LearningEvidence {
  id: string;
  title: string;
  source: string;
  time: string;
  summary: string;
  facts: Array<[string, string]>;
}
export interface LearningVideo {
  id: string;
  title: string;
  topic: string;
  seconds: number;
  source: string;
}
export interface LearningVideoVisit {
  id: string;
  video: LearningVideo;
  positionSeconds: number;
  advanced: boolean;
}
export interface LearningConversationContext {
  practice?: { id: string; total: number; attempted: number; correct: number };
  video?: LearningVideoVisit;
}
export interface LearningQueryResult {
  kind: LearningQueryKind;
  state: LearningQueryScenario | 'clarify';
  query: string;
  answer: string;
  scope: string;
  evidence: LearningEvidence[];
  questions: UniversalQuizQuestion[];
  videos: LearningVideo[];
  suggestions: string[];
}

export const LEARNING_QUERY_PROMPTS = ['我这周学了什么？', '找三道移项的基础题', '找优学派的移项讲解视频'];
export const LEARNING_QUERY_SCOPE = '示例学生 · 人教版七年级数学上册 · 11月30日—12月4日';
export const LEARNING_CHAT_OPENER = '科普书的心愿通过审核啦！\n你最想先探索什么？';
export const LEARNING_CHAT_REPLIES = ['我的心愿怎么样了？', '我最近数学学得怎么样？', '今天先不聊学习'];
export const formatLearningTime = (seconds: number) => `${Math.floor(seconds / 60)}分${Math.floor(seconds % 60)}秒`;

const evidence: Record<Exclude<LearningQueryKind, 'questions' | 'videos'>, LearningEvidence[]> = {
  learning: [
    { id: 'demo-practice-1203', title: '一元一次方程练习', source: '练习记录', time: '12月3日', summary: '提交8题，其中6题正确、2题错误；帮助条件未记录。', facts: [['活动', '一元一次方程'], ['提交状态', '已提交并判定'], ['题次', '8次'], ['结果', '6正确、2错误'], ['帮助条件', '未知，不能据此认定独立完成']] },
    { id: 'demo-video-1202', title: '移项与合并', source: '同步课堂', time: '12月2日', summary: '上次播放到1分20秒，视频共3分钟。', facts: [['播放位置', '01:20 / 03:00'], ['学习状态', '进行中'], ['含义', '播放进度不代表掌握']] },
    { id: 'demo-writing-1201', title: '校园的一角', source: '作文作品', time: '12月1日', summary: '保留初稿与一次修改，已收到结构方面的评语。', facts: [['作品版本', '第2版'], ['教师反馈', '开头更具体了，结尾可呼应主题'], ['结果', '已保存修改稿，未形成能力评分']] },
  ],
  tasks: [{ id: 'demo-homework-1204', title: '方程课后订正', source: '小程序教师作业', time: '12月4日', summary: '2题待订正，今晚20:00截止；当前尚未提交。', facts: [['所属学生', '当前示例学生'], ['要求', '写出移项后的方程并说明符号变化'], ['任务状态', '有效'], ['本人提交', '未提交'], ['截止', '12月4日20:00']] }],
  mistakes: [{ id: 'demo-mistake-01', title: '2x + 5 = 15', source: '错题与订正记录', time: '12月3日', summary: '首答错误；提示后订正正确，独立完成情况仍需观察。', facts: [['首答', 'x = 10，判定错误'], ['订正', 'x = 5，判定正确'], ['帮助条件', '看过移项提示'], ['观察', '可再试一道基础题，不据此认定掌握']] }],
  memory: [{ id: 'demo-memory-01', title: '喜欢先看图示，再分步讲', source: '允许保留的聊天偏好', time: '12月2日', summary: '你明确说过，讲题时想先看一个例子，不要一次讲太多。', facts: [['依据', '学生明确表达并允许保留'], ['适用范围', '讲题方式'], ['可调整', '可以说“以后直接讲重点”或“忘记这个偏好”']] }],
  messages: [{ id: 'demo-notice-01', title: '心愿审核通过', source: '消息提醒 / 许愿池', time: '12月4日', summary: '心愿已通过审核，尚无核销或收到的记录。', facts: [['提醒类型', '许愿池审核通过'], ['最新业务状态', '审核通过，待后续处理'], ['阅读状态', '未知'], ['注意', '不等于已经收到礼物']] }, { id: 'demo-notice-02', title: '错题复习提醒', source: '消息提醒 / 错题', time: '12月4日', summary: '关联上面的方程题，提醒本身不新增一次学习记录。', facts: [['业务对象', 'demo-mistake-01'], ['当前状态', '提示后已订正'], ['后续', '是否再练由你决定']] }],
  growth: [{ id: 'demo-growth-01', title: '我的心愿', source: '成长与激励', time: '12月4日', summary: '一本科普书的心愿已通过审核，尚未领取。', facts: [['心愿', '一本科普书'], ['阶段', '审核通过'], ['领取结果', '暂无记录'], ['依据边界', '奖励不作为学习能力证据']] }],
  works: [{ id: 'demo-work-01', title: '校园的一角 · 修改稿', source: '作文 / 我的文件', time: '12月1日', summary: '已保存第2版；评语建议结尾呼应开头，尚未打印。', facts: [['类型', '作文'], ['版本', '第2版'], ['教师指导', '结尾呼应开头'], ['保存', '已保存'], ['打印', '未打印']] }],
  context: [{ id: 'demo-context-01', title: '当前学习背景', source: '我的课本 / 当前会话', time: '本次演示', summary: '七年级数学上册，人教版；本次关注一元一次方程。', facts: [['学生', '示例学生'], ['教材', '人教版七年级数学上册'], ['当前内容', '一元一次方程'], ['历史与权限', '仅展示当前示例学生，不查询其他孩子']] }],
};

const questions: UniversalQuizQuestion[] = [
  { id: 'lumi-demo-equation-1', type: 'single_choice', subject: 'math', difficulty: 1, knowledgePoints: ['移项'], content: { stem: '方程 2x + 5 = 15 移项后，正确的是（ ）。', options: ['2x = 15 − 5', '2x = 15 + 5', '2x = 5 − 15', 'x = 15 − 5'] }, result: { correctAnswer: 'A', explanation: '两边同时减去5，得到2x = 15 − 5。' } },
  { id: 'lumi-demo-equation-2', type: 'single_choice', subject: 'math', difficulty: 1, knowledgePoints: ['移项'], content: { stem: '解方程 x − 3 = 7，x 的值是（ ）。', options: ['4', '10', '−4', '−10'] }, result: { correctAnswer: 'B', explanation: '两边同时加3，得到x = 7 + 3 = 10。' } },
  { id: 'lumi-demo-equation-3', type: 'single_choice', subject: 'math', difficulty: 2, knowledgePoints: ['移项', '合并同类项'], content: { stem: '解方程 3x − 2 = x + 6，x 的值是（ ）。', options: ['2', '3', '4', '8'] }, result: { correctAnswer: 'C', explanation: '移项得3x − x = 6 + 2，合并得2x = 8，所以x = 4。' } },
];
const videos: LearningVideo[] = [
  { id: 'lumi-demo-yxp-1', title: '一元一次方程：移项与合并', topic: '先理解移项为什么要变号', seconds: 180, source: '优学派 · 示例资源' },
];

export function classifyLearningQuery(query: string, followupKind?: LearningQueryKind): LearningQueryKind | null {
  const q = query.replace(/\s/g, '');
  if (/^(不要|别|不用|不想).*(查|搜|找|视频|题)/.test(q) || /(?:做了|练了|刚做完|已经完成).*(题|练习)/.test(q)) return null;
  if (/试卷|组卷|打印|PDF|生成试题|生成图片|画一/.test(q)) return null;
  if (/词汇|口语|语法|数学提高/.test(q)) return null;
  if (/为什么.*(建议|推荐)|依据|哪些记录|刚才.*(练|做|看)|这次.*(练|做)|学得怎么样/.test(q)) return 'learning';
  if (/视频|微课|优学派|接着看|上次看/.test(q)) return /上次看.*(哪|哪里|到)|看到哪/.test(q) ? 'learning' : 'videos';
  if (/(找|搜|查|来|给我|做|练).{0,12}(题|练习)|题库/.test(q)) return 'questions';
  if (/作业|打卡|老师.*(要求|布置)|截止/.test(q)) return 'tasks';
  if (/错题|错在哪|哪里错|订正/.test(q)) return 'mistakes';
  if (/喜欢什么|帮助偏好|我的偏好|记得我|记住|忘记|我的兴趣|我.*说过/.test(q)) return 'memory';
  if (/消息|提醒|通知/.test(q)) return 'messages';
  if (/心愿|奖励|金币|成就/.test(q)) return 'growth';
  if (/作文|作品|稿件|文件/.test(q)) return 'works';
  if (/我的课本|教材|几年级|学习背景/.test(q)) return 'context';
  if (/学情|学了什么|学习情况|最近.*(学习|数学|怎么样)|这周.*(学|做)|进步|哪里需要|学得怎么样/.test(q)) return 'learning';
  if (followupKind && /简单一点|难一点|换一批|短一点|只看数学|继续查|重新查询/.test(q)) return followupKind;
  return null;
}

const answers: Record<Exclude<LearningQueryKind, 'questions' | 'videos'>, string> = {
  learning: '这周的示例记录里，你做了方程练习、看过移项讲解，也修改了一篇作文。方程练习8题中6题正确；有一道题在提示后订正正确，还不能据此说已经独立掌握。想先看看记录，还是找题试试？',
  tasks: '这份订正作业还有2题待提交，老师要求写清移项后的方程。可以先看原题，找出符号变化这一步。',
  mistakes: '这道题的首答有误，提示后订正为x = 5。可以试一道移项基础题，看看不看提示时能否自己完成。',
  memory: '示例中你明确说过，喜欢先看一个例子、再分步讲。我会按这个方式帮助，也可以随时改。',
  messages: '有一条心愿通过的消息和一条错题提醒。心愿尚未领取；错题已在提示后订正，提醒不代表你没处理。',
  growth: '示例中，你想要的科普书已通过审核，尚无领取记录。你最期待读里面的什么内容？',
  works: '找到《校园的一角》的第2版。老师建议让结尾呼应开头；已保存修改稿，尚未打印。',
  context: '本次演示使用人教版七年级数学上册，话题是一元一次方程。这里只读背景，不修改你的教材配置。',
};

export function buildLearningQueryResult(query: string, kind: LearningQueryKind, scenario: LearningQueryScenario = 'ready', context: LearningConversationContext = {}): LearningQueryResult {
  const base: LearningQueryResult = { query, kind, state: scenario, scope: LEARNING_QUERY_SCOPE, answer: '', evidence: [], questions: [], videos: [], suggestions: [] };
  if (scenario === 'error') return { ...base, answer: '这次查询没有成功。你的问题还在，可以重试。' };
  if (scenario === 'no-access' || /同学|别人|全班|其他孩子/.test(query)) return { ...base, state: 'no-access', answer: '这里只能查询当前学生允许查看的记录，不能读取其他同学的信息。' };
  if (scenario === 'empty') return { ...base, answer: '这次没有找到匹配结果。可以换个关键词，或缩小到具体课节。' };
  if (/上周|上个月|去年|昨天|明天/.test(query)) return { ...base, state: 'empty', answer: '当前样例只提供11月30日至12月4日这一周的记录，尚不能回答这个时间范围。', suggestions: [LEARNING_QUERY_PROMPTS[0]] };
  if (kind === 'questions' || kind === 'videos') {
    const offScope = /通分|分数|几何|函数|三角|英语|语文|物理|化学|五年级|八年级|九年级|上周/.test(query);
    if (offScope) return { ...base, state: 'empty', answer: '当前演示样例只有七年级“一元一次方程”。这次没有匹配结果，可以改查移项。', suggestions: [kind === 'questions' ? LEARNING_QUERY_PROMPTS[1] : LEARNING_QUERY_PROMPTS[2]] };
    if (/难一点|压轴|竞赛|困难/.test(query)) return { ...base, state: 'empty', answer: '没有匹配的高难度样例，当前可查移项基础题和基础讲解。', suggestions: [kind === 'questions' ? LEARNING_QUERY_PROMPTS[1] : LEARNING_QUERY_PROMPTS[2]] };
    const requested = query.match(/(\d+|一|两|二|三|四|五|六|七|八|九|十)道/);
    const numbers: Record<string, number> = { 一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
    const count = requested ? (numbers[requested[1]] ?? Number(requested[1])) : 3;
    if (kind === 'questions' && count <= 0) return { ...base, state: 'clarify', answer: '你想练几道？当前演示可以选择1至3道移项基础题。', suggestions: [LEARNING_QUERY_PROMPTS[1]] };
    if (kind === 'questions') return { ...base, answer: `找到${Math.min(count, 3)}道移项基础题${count > 3 ? '，当前样例仅有3道' : ''}。先预览，再开始练习。`, questions: questions.slice(0, count), suggestions: ['找优学派的移项讲解视频'] };
    return { ...base, answer: `找到同一知识点的讲解，适用于你的人教版七年级数学上册。${context.video ? `这次播放停在${formatLearningTime(context.video.positionSeconds)}，可以接着看。` : '上次停在1分20秒，可以接着看。'}`, videos, suggestions: ['找三道移项的基础题'] };
  }
  if (kind === 'memory' && /忘记|不要记|别记/.test(query)) return { ...base, state: 'clarify', answer: '这条是演示偏好，没有写入真实记忆。正式使用时可在允许的记忆中纠正或删除。' };
  if (kind === 'growth' && /金币|余额|多少/.test(query)) return { ...base, state: 'clarify', answer: '当前样例只有心愿审核记录，没有金币余额记录，不能据此报出余额。', suggestions: ['我的心愿怎么样了？'] };
  const liveEvidence: LearningEvidence[] = [];
  if (context.practice) {
    const p = context.practice;
    liveEvidence.push({ id: p.id, title: '刚才的移项练习', source: '本轮练习', time: '本次对话', summary: `${p.total}题中作答${p.attempted}题，答对${p.correct}题。`, facts: [['状态', '已提交'], ['未作答', `${p.total - p.attempted}题`], ['答错', `${p.attempted - p.correct}题`], ['范围', '本轮示例，不汇入历史统计或认定掌握']] });
  }
  if (context.video) {
    const v = context.video;
    liveEvidence.push({ id: v.id, title: v.video.title, source: '本轮观看', time: '本次对话', summary: `播放位置${formatLearningTime(v.positionSeconds)} / ${formatLearningTime(v.video.seconds)}。`, facts: [['播放位置', formatLearningTime(v.positionSeconds)], ['状态', v.positionSeconds >= v.video.seconds ? '播放至结尾' : '尚未播放至结尾'], ['范围', '播放交互示例，进度不代表掌握']] });
  }
  const why = /为什么.*(建议|推荐)|依据|哪些记录/.test(query);
  const answer = kind === 'learning' && why
    ? liveEvidence.length
      ? `我参考了这次${context.practice ? `练习的作答结果（${context.practice.attempted}题已答、${context.practice.correct}题正确）` : ''}${context.practice && context.video ? '和' : ''}${context.video ? `视频播放位置（${formatLearningTime(context.video.positionSeconds)}）` : ''}，也沿用你喜欢先看例子、再分步讲的偏好。${context.practice && context.practice.attempted > context.practice.correct ? '所以建议先回看答错题的符号变化，再看对应例子。' : '可以先试一道题，再根据实际卡住的位置决定要不要继续讲。'}这些依据不能直接证明已经掌握。`
      : '建议先看一个移项例子、再试基础题：之前有一道题在提示后才订正正确，你也说过喜欢先看例子再分步讲。这是可尝试的学习方法，不是对能力的定论。'
    : kind === 'learning' && liveEvidence.length
      ? `${context.practice ? `刚才${context.practice.total}题中作答${context.practice.attempted}题，答对${context.practice.correct}题。${context.practice.attempted === 0 ? '还没有实际作答，可以先选一道试试。' : context.practice.correct < context.practice.attempted ? '先回看答错题的符号变化，再看对应讲解。' : context.practice.attempted < context.practice.total ? `已答的题这次都做对了，还有${context.practice.total - context.practice.attempted}题未答，可以继续选一道试试。` : '已作答的题这次都做对了；可以隔一段时间再试，看看能否稳定完成。'}` : ''}${context.video ? `这次视频播放到${formatLearningTime(context.video.positionSeconds)}。${context.video.positionSeconds >= context.video.video.seconds ? '已经播到结尾，可以试一道题检验理解。' : '下次可以从这里继续。'}` : ''}这次结果单独列出，不改写之前8题的历史记录。`
      : answers[kind];
  return { ...base, answer, evidence: kind === 'learning' ? [...liveEvidence, ...(why ? [...(liveEvidence.length ? [] : evidence.mistakes), ...evidence.memory] : evidence[kind])] : evidence[kind], suggestions: ['learning', 'mistakes', 'tasks'].includes(kind) ? ['找三道移项的基础题', '找优学派的移项讲解视频', ...(why ? [] : ['为什么这样建议？'])] : [] };
}

export function gradeLearningDemo(questionsToGrade: UniversalQuizQuestion[], answersToGrade: Record<string, unknown>) {
  return questionsToGrade.map(question => {
    const answer = answersToGrade[question.id];
    const optionIndex = typeof answer === 'string' ? question.content.options?.indexOf(answer) ?? -1 : -1;
    const normalized = optionIndex >= 0 ? String.fromCharCode(65 + optionIndex) : typeof answer === 'string' ? (answer.match(/^([A-D])(?:[.．、\s]|$)/)?.[1] ?? answer.trim()) : answer;
    return { question, answer, correct: answer == null || answer === '' ? null : normalized === question.result?.correctAnswer };
  });
}
