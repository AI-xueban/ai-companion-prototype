/** Local dialogue fixtures for prototype review; not a model, assessment or student profile. */
export interface CompanionTurn {
  topic: 'recent' | 'magic' | 'equation' | 'life' | 'writing' | 'imagination';
  stage: string;
  expression: string;
  understanding: string;
  unknown: string;
  paused?: boolean;
  method?: string;
  number?: number;
  target?: number;
  sourceDisputed?: boolean;
}
export interface CompanionReply { text: string; state: CompanionTurn }
export const createCompanionTurn = (topic: CompanionTurn['topic'] = 'recent'): CompanionTurn => ({
  topic, stage: 'opening', expression: '', understanding: '只带入相关经历，等待孩子解释。', unknown: '当前意愿、具体问题与帮助效果未知。',
});

export function replyToCompanion(text: string, previous: CompanionTurn, opener: string): CompanionReply | undefined {
  // Explicit resource/data requests keep using the existing query and generation flows.
  if (/(查|搜|找).{0,12}(题|视频|学情|记录)|题库|优学派|生成试题|试卷|组卷|打印|PDF|生成图片|画一|学得怎么样|这周.*学了什么|学习情况|心愿.*怎么样|作品.*怎么样|我的帮助偏好|依据|为什么.*建议/.test(text)) return undefined;
  if (/视频|微课/.test(text) && !/不想|不要|先不|不看|别看/.test(text)) return undefined;
  const s = { ...previous, expression: text };
  const reply = (message: string, patch: Partial<CompanionTurn> = {}): CompanionReply => ({text: message, state: {...s, ...patch}});
  if (/不是我|没看过|记录错|不是我的|记错人/.test(text)) return reply('谢谢你告诉我，这条记录先不拿来描述你。\n你现在想聊什么，或者有什么想一起看的问题？', {stage:'corrected', sourceDisputed:true, understanding:'孩子否认这条记录的归属，暂停据此描述本人。', unknown:'实际操作者与当前需要尚未核实。'});
  if (/想静静|安静一会|先不说|想歇会/.test(text)) return reply('好，你先歇一会儿。想说的时候再跟我说。', {stage:'quiet', paused:true, understanding:'孩子当前希望暂停，不推断长期情绪或态度。'});
  if (/不想学|不聊这个|不感兴趣|没意思|不想玩|聊点别的|换个话题|别讲题|不讲题|先不聊|先不看|不看视频|不想看视频/.test(text)) return reply(s.topic==='magic'?'好，这个魔术先放一边。\n现在有什么小事想跟我说？':'好，这件事先放一放。\n今天有什么想跟我分享的？', {topic:'life', stage:'sharing', paused:true, understanding:'孩子当前想换话题，不据此判断学习态度。', unknown:'等待本人选择想分享的经历。'});
  if (/今天先到这里|聊到这里|今天就这样|先结束/.test(text)) return reply('好，今天先聊到这里。下次想说什么，再来跟我讲。', {stage:'finished'});

  if (s.topic==='magic' && /^(?:最后|结果|留下|变成|我想让|我希望)/.test(text) && /-?\d+/.test(text) && !/不是|算出|等于/.test(text)) {
    const target=Number(text.match(/-?\d+/)![0]);
    if(Number.isSafeInteger(target)&&Math.abs(target)<=10000) return reply(`那把“加10”换成“加${target*2}”就行。\n你的魔术：想个数 → 乘2 → 加${target*2} → 除以2 → 减去原数。最后会剩${target}。\n你想拿去给朋友试试，还是再琢磨它为什么行？`, {target, stage:'created', understanding:`孩子本次想让结果变成${target}，尚未观察到实际分享或效果。`});
  }
  if (s.topic==='magic' && /我想[了的]|我选[了的]/.test(text)) {
    const m=text.match(/(?:我想[了的]?|我选[了的]?)\s*(?:的是|是|一个)?\s*(-?\d+)/),n=m?Number(m[1]):NaN,target=s.target??5;
    if(Number.isSafeInteger(n)&&Math.abs(n)<=10000) return reply(`就用你选的${n}：\n乘2是${n*2}，加${target*2}是${n*2+target*2}，除以2是${n+target}，最后减去${n}，剩${target}。\n${s.stage==='checking'?'你算的过程，从哪一步开始和这里不一样？':'你觉得机关藏在哪一步？'}`, {number:n, stage:s.stage==='checking'?'checking':'guessing', understanding:s.stage==='checking'?`孩子明确选择了${n}，尚不知出现差异的具体步骤。`:`孩子明确选择了${n}，没有声称算出了不同结果。`, unknown:s.stage==='checking'?'等待孩子说明中间过程。':'等待孩子对机关的猜想与当前感受。'});
  }
  if (s.topic==='magic' && /漏了|忘了.*除|忘记.*除/.test(text)) {
    const n=s.number??8,t=s.target??5;
    return reply(`原来是那一步漏了，刚才一口气说得有点长。\n还用${n}来看：乘2得${2*n}，加${2*t}得${2*n+2*t}；先停在这里，再除以2得${n+t}。最后减去${n}，才剩${t}。`, {stage:'explaining', understanding:'孩子说漏了除以2；只是本次过程说明，不标为长期粗心。', unknown:'拆开步骤是否更清楚，等待本人反馈。'});
  }
  if (s.topic==='magic' && /不是5|不是7|不是9|没算出|不一样|不等于/.test(text)) return reply('那我们先找找是哪一步不一样。\n你想的数和算到的那一步，还记得吗？', {stage:'checking', understanding:'孩子说结果不同，原因未知，先核对过程。', unknown:'具体数字与中间过程未说明。'});
  if (s.topic==='magic' && /设计|改.*魔术|我来变/.test(text)) return reply('这回你来当魔术师。\n最后想留下哪个数？你定，我和你一起改规则。', {stage:'creating', understanding:'孩子这次愿意一起改玩法，不扩大为能力或长期偏好。'});
  if (s.topic==='magic' && /给朋友|给同学|去试试/.test(text)) return reply('好呀，轮到你藏机关了。朋友如果猜到了，也可以听听他从哪一步看出来的。\n下次你愿意的话，再讲给我听。', {stage:'sharing', understanding:'孩子表达分享意愿，尚未实际发生。'});
  if (s.topic==='magic' && /不用字母|不想算|用例子|用数字|没懂|不明白/.test(text)) {
    const n=s.number??8,t=s.target??5;
    return reply(`不用你算，我拿${n}来示范：\n${n} → ${n*2} → ${n*2+t*2} → ${n+t} → ${t}。\n到${n+t}时，其实是“原来的${n}，再多${t}”。最后把原数减掉，就只剩${t}。`, {stage:'explaining', method:'具体数字示范', understanding:'孩子希望换成具体数字，不再重复字母表达。'});
  }
  if (s.topic==='magic' && /为什么|机关|原理|抵消|消掉|怎么做到/.test(text) && !/变号|移项/.test(text)) {
    const t=s.target??5;
    return reply(`机关在“还原，再减去原数”。\n原数叫n，乘2、加${t*2}、除以2后，就变成 n＋${t}；再减去n，只剩${t}。\n并不是读心术。你想改改这个魔术，还是换件事聊？`, {stage:'explaining', method:'还原与抵消', understanding:'正在解释本次魔术，不把体验记为测评或掌握证据。'});
  }
  if (/魔术|猜数|读心|让我试试|试试看/.test(text)) return reply('那你心里想一个整数，先别告诉我。\n把它乘2、加10，再除以2，最后减去一开始的数。\n我猜，最后剩下的是5。对上了吗？', {topic:'magic',stage:'trying',target:5,paused:false,understanding:'孩子愿意体验猜数魔术，尚不知自己的想法与结果。',unknown:'结果是否一致、是否还想继续。'});
  if (s.topic==='magic' && /是5|等于5|真的.*5|^5[！!。]?$/.test(text)) return reply('对上了！不过我猜不到你一开始想的数。\n你觉得，是哪一步把原来的数“藏”没了？', {stage:'guessing',understanding:'孩子自述本次结果为5，不计为独立测评。'});

  if (/被叫走|有事离开|被打断/.test(text)) return reply('原来是被叫走了。\n那次没看完不等于没听懂。现在想接着聊，还是已经有别的安排？', {stage:'interrupted',understanding:'中断原因由本人说明，不再沿用学习受阻的猜测。',unknown:'当前意愿与可用时间。'});
  if (/已经会|我会了|太简单|讲得太慢/.test(text)) return reply('那段对你来说可能有些重复，我就不催你接着看。\n现在想聊点新的，还是自己试一小步？', {topic:'equation',stage:'known',paused:false,understanding:'孩子自述已经会了；没有独立作答证据，不认定掌握。'});
  if (/为什么.*变号|变号.*为什么|变号.*没懂|不懂.*变号/.test(text)) return reply('原来想弄清的是“为什么会变号”。\n先不套规则：2x＋5＝15，两边同时减5，会留下什么？', {topic:'equation',stage:'concept',paused:false,method:'等式两边做同一动作',understanding:'孩子明确提出变号的理由，不再泛指整段课没懂。',unknown:'能否说明本步、能否独立迁移尚未知。'});
  if (s.topic==='equation' && /没懂|不明白|绕不过|没帮助|没用/.test(text)) {
    if(['visual','clarify','explaining','feedback'].includes(s.stage)) return reply('看来刚才的说法还没帮上忙。\n你更想弄清：为什么两边要一起动，还是“＋5”怎么成了“－5”？', {stage:'clarify',understanding:'重复反馈无效，先问具体卡点，不重放相同图示。'});
    return reply('换个看法：2x＋5－5＝15－5。\n左边去掉“＋5”，右边也减5，才保持相等。你想先聊为什么两边要一起做，还是符号怎么变化？', {stage:'visual',method:'拆开抵消动作',understanding:'孩子反馈没懂，换成显式抵消表达。'});
  }
  if (s.topic==='equation' && /两边.*一起|为什么.*两边/.test(text)) return reply('先不看x：左边和右边各有15颗珠子。只从左边拿走5颗，就成了10和15，不相等了；两边各拿走5颗，才还是相等。\n“两边一起做”，就是在保住这个相等。这样想有没有顺一点？', {stage:'explaining',method:'具体相等数量',understanding:'孩子的具体卡点是相等关系，改用数量解释。',unknown:'这次解释是否有帮助。'});
  if (s.topic==='equation' && /加5|＋5|\+5|怎么.*减5/.test(text)) return reply('“＋5”不是搬到右边就自动变号。我们让两边都减5：左边的＋5和－5抵消，右边本来是15，留下15－5。\n右边的“－5”，来自减法这一步。', {stage:'explaining',method:'区分减法与抵消',understanding:'孩子卡在符号来源，拆开解释操作。'});
  if (s.topic==='equation' && /有用|有帮助|这样好懂|明白了/.test(text)) return reply(`那这次先沿着“${s.method??'两边一起做同一动作'}”来想。\n今天先到这里也可以，不用马上再做一组题。`, {stage:'feedback',understanding:`孩子反馈本次“${s.method??'这次的讲法'}”有帮助，不概括为永久偏好。`});
  if (/只有.*分钟|5分钟|五分钟|时间不多/.test(text)) return reply('那我们只聊一个最想弄清的小地方。\n你现在更想说哪一步？也可以今天先停下。', {stage:'short-time',understanding:'按本人可用时间缩小帮助，不强推完整任务。'});
  if (/篮球|比赛/.test(text)) return reply('听起来是件想分享的事。\n这场比赛里，你最想跟我讲的是哪一刻？', {topic:'life',stage:'basketball',paused:true,understanding:'孩子主动聊本次比赛，不推断长期兴趣。'});
  if (s.stage==='basketball' && /投进|最后|队友|赢/.test(text)) return reply('我想听听那个瞬间。\n当时发生了什么，你脑海里第一个念头是什么？', {stage:'story',understanding:'跟随本人具体经历，保持分享，不转为学习任务。'});
  if (/作文|校园的一角/.test(text)) return reply('你可以讲最想分享的一句。\n是想让我听你说说，还是有一处想一起想办法？', {topic:'writing',stage:'sharing',understanding:'只知道孩子提到作品，尚未读取正文。'});
  if (s.topic==='writing' && /结尾|开头|怎么改/.test(text)) return reply('把开头或者你最想保留的一句发给我看看。\n知道你想留下什么感觉，才好一起想结尾。', {stage:'help',understanding:'孩子明确求助结尾，先补会改变建议的正文内容。'});
  if (/^(好[啊呀的]?|可以|嗯嗯?|来吧)[！!。～~\s]*$/.test(text) && s.stage==='opening') return reply('你想先聊刚才的近况，还是玩猜数魔术？\n听你的。', {stage:'clarify-opening',understanding:'孩子愿意接话，但没有明确选择方向。'});
  if(s.topic==='magic') return reply(`我想接住你刚才说的“${text}”。\n你是想接着拆这个机关，还是有另外的想法？`, {understanding:'当前表达没有接准，围绕本话题先澄清。'});
  if(s.topic==='recent' && /心愿/.test(opener) && !/[？?]|什么是|为什么/.test(text)) return reply(`你想从“${text}”开始。\n最想先弄明白其中哪件事？`, {topic:'imagination',stage:'sharing',understanding:'听到孩子本次想探索的方向，不扩大为长期兴趣。'});
  if(s.paused||s.topic==='life'||s.topic==='imagination') return reply(`你说“${text}”，我想多听一点。\n是哪一部分让你最想跟我讲？`, {stage:'story',understanding:'继续听孩子本人经历，不恢复暂停的学习议程。'});
  return undefined;
}
