import primaryMath from './learning-books/point-trees/math3.json' with { type: 'json' };

export const seconds = 60;

// 准备倒数和归零后都不接收答案。判题只读截止时间。
export function canAnswer(deadline: number, now: number) {
  const remaining = deadline - now;
  return remaining > 0 && remaining <= seconds * 1000;
}

export const phases = ['热身', '加速', '高能', '冲刺'];
export const phaseIndex = (left: number) => left > 40 ? 0 : left > 20 ? 1 : left > 10 ? 2 : 3;
export const milestones = new Set([5, 10, 20]);
export const initialScore = { correct: 0, total: 0, streak: 0, longest: 0 };
export type Score = typeof initialScore;
export function scoreAnswer(prev: Score, right: boolean): Score {
  const streak = right ? prev.streak + 1 : 0;
  return {
    total: prev.total + 1, correct: prev.correct + Number(right), streak,
    longest: Math.max(prev.longest, streak),
  };
}

type PointNode = { id: string; name: string; children: PointNode[] };
type MathPoint = { pointId: string; pointName: string; subjectCode: 'math3' };
type Calculation = MathPoint & { prompt: string; answer: string; opener: boolean; blank: string };

// 菁优网 point2 的叶节点是抽题单位。等阶由下方的速算规则控制。
const mathPoints = new Map<string, MathPoint>();
function indexPoints(nodes: PointNode[], subjectCode: MathPoint['subjectCode']) {
  for (const { id, name, children } of nodes) {
    if (children.length) indexPoints(children, subjectCode);
    else mathPoints.set(id, { pointId: id, pointName: name, subjectCode });
  }
}
indexPoints(primaryMath, 'math3');

type Add = (pointId: string, prompt: string, result: number, opener?: boolean, blank?: string) => void;
type Pattern = (add: Add, a: number, b: number) => void;

// 年级仅供选阶参考。每阶独立生成，答案框只填写问号处的数字。
type SpeedLevel = {
  name: string; grade: string; description: string; example: string; cardExample?: string; generate: Pattern;
};

const curriculum: SpeedLevel[] = [
  {
    name: '10以内加减', grade: '一年级', example: '2 + 3',
    description: '5以内加减、凑十\n连加连减与加减混合',
    generate(add, a, b) {
      const sum = a+b;
      if (sum <= 10) {
        const id = ['1212117','1212119','121211b','121211d','121211f'][sum-6];
        add(sum <= 5 ? '1212115' : id, a+' + '+b, sum, sum <= 5);
        add('121211i', '10 − '+a+' − '+b, 10-sum);
        if (sum < 10) add('121211h', a+' + '+b+' + 1', sum+1);
      }
      if (a >= b) {
        const id = ['1212118','121211a','121211c','121211e'][a-6];
        add(a <= 5 ? '1212116' : id, a+' − '+b, a-b, a <= 5);
        add('121211j', a+' − '+b+' + 1', a-b+1);
      }
      add('121211g', '10 − '+b, 10-b);
      add('121211k', a+' + 0', a);
      add('121211l', a+' − 0', a);
    },
  },
  {
    name: '20以内加减', grade: '一年级', example: '12 + 4', cardExample: '13 − 8',
    description: '凑十进位、破十退位\n两步加减计算',
    generate(add, a, b) {
      if (a+b < 10) add('1212121', (10+a)+' + '+b, 10+a+b, true);
      if (a >= b) add('1212122', (10+a)+' − '+b, 10+a-b);
      if (a >= b && a+b > 10) add(a === 9 ? '1212123' : a === 8 ? '1212124' : '1212125', a+' + '+b, a+b);
      const ids = ['1212128','1212129','121212a','121212b','121212c'];
      if (a+b > 10) add(ids[Math.min(9-b, 4)], (a+b)+' − '+b, a);
      add('121212f', a+' + '+(10-a)+' + '+b, 10+b);
      add('121212h', (10+a)+' − '+a+' + '+b, 10+b);
      add('121212g', (10+a)+' − '+a+' − '+b, 10-b);
    },
  },
  {
    name: '百以内加减', grade: '一至二年级', example: '30 + 4', cardExample: '28 + 7',
    description: '整十数、两位数加减\n进退位与两步凑整',
    generate(add, a, b) {
      add('1212131', 10*a+' + '+b, 10*a+b, true);
      if (a+b <= 10) add('1212132', 10*a+' + '+10*b, 10*(a+b));
      if (a >= b) add('1212132', 10*a+' − '+10*b, 10*(a-b));
      const n = 10*a+b;
      for (let c = 1; c <= 9; c++) {
        if (a+c < 10) add('1212134', n+' + '+10*c, n+10*c);
        if (a >= c) add('1212136', n+' − '+10*c, n-10*c);
        if (b+c < 10) add('1212133', n+' + '+c, n+c);
        if (b >= c) add('1212135', n+' − '+c, n-c);
        const m = 10*(c%4+1)+c;
        if (n+m < 100 && b+c < 10) add('1212137', n+' + '+m, n+m);
        if (n >= m && b >= c) add('1212139', n+' − '+m, n-m);
      }
      for (let c = 1; c <= 9; c++) {
        const n = a*10+b;
        if (n+c < 100 && b+c >= 10) add('121213c', n+' + '+c, n+c);
        if (b < c) add('121213e', n+' − '+c, n-c);
      }
      const x = 10*(a%4+1)+a, y = 10*(b%3+1)+b;
      if (a+b >= 10) {
        add('121213d', x+' + '+y, x+y);
        add('121213f', (x+y)+' − '+y, x);
      }
      add('121213g', x+' + '+(10-a)+' + '+y, x+10-a+y);
      if (a+b <= 10) add('121213i', (10*a+b)+' − '+b+' + '+10*b, 10*(a+b));
      if (a+b <= 9) add('121213h', '90 − '+10*a+' − '+b, 90-10*a-b);
      if (a <= 8) add('124111', (10*a+9)+' + '+(10-b)+' − 9', 10*a+10-b);
    },
  },
  {
    name: '乘法口诀', grade: '二年级', example: '2 × 3',
    description: '从 2 和 5 的口诀起步\n练熟表内乘法',
    generate(add, a, b) {
      if (a < 2 || b < 2) return;
      const factor = Math.max(a,b) >= 7 ? Math.max(a,b) : [2,5,3,4,6].find(n => n === a || n === b)!;
      const id = ['1212154','1212155','1212156','1212157','1212158','1212159','121215a','121215b'][factor-2];
      add(id, a+' × '+b, a*b, factor === 2 || factor === 5);
    },
  },
  {
    name: '口诀求商与混合', grade: '二至三年级', example: '12 ÷ 3',
    description: '口诀求商、乘加乘减\n除加除减与简单括号',
    generate(add, a, b) {
      if (a < 2 || b < 2) return;
      add(Math.max(a,b) <= 6 ? '1212173' : '1212174', a*b+' ÷ '+b, a, a <= 6 && b <= 3);
      add('1212195', a+' × '+b+' ÷ '+a, b);
      if (a+b <= 9) add('1212198', '('+a+' + '+b+') × 3', 3*(a+b));
      const c = (a+b)%9+1;
      add('1212191', a+' × '+b+' + '+c, a*b+c);
      if (a*b > c) add('1212191', a+' × '+b+' − '+c, a*b-c);
      add('1212193', a*b+' ÷ '+b+' + '+c, a+c);
      if (a > c) add('1212193', a*b+' ÷ '+b+' − '+c, a-c);
      add('1212199', '('+(a*b+c)+' − '+c+') ÷ '+b, a);
    },
  },
  {
    name: '整十整百口算', grade: '二至三年级', example: '200 + 300',
    description: '整百加减、千以内凑整\n整十整百数乘除一位数',
    generate(add, a, b) {
      if (a < 9) {
        add('1212142', (100*a+10*b)+' + '+10*(10-b), 100*(a+1));
        add('1212144', 100*a+' + '+10*b+' + '+10*(10-b), 100*(a+1));
      }
      if (a >= 2) add('1212145', 100*a+' − '+10*b+' − '+10*(10-b), 100*(a-1));
      if (b > a) add('1212147', (1000+100*a)+' − '+100*b, 1000+100*a-100*b);
      add('1212146', 100*a+' − '+10*b+' + 10', 100*a-10*b+10);
      add('121218l', '0 '+(a%2 ? '×' : '÷')+' '+10*b, 0);
      if (a+b < 10) add('1212141', a*100+' + '+b*100, (a+b)*100, true);
      if (a >= b) add('1212141', a*100+' − '+b*100, (a-b)*100, true);
      add('1212143', (a*100+50)+' − '+10*b, a*100+50-10*b);
      if (b < 2) return;
      for (const unit of [10,100]) {
        add('1212161', a*unit+' × '+b, a*unit*b);
        if (a*unit*b <= 999) add('1212181', a*unit*b+' ÷ '+b, a*unit);
      }
    },
  },
  {
    name: '多位数乘除', grade: '三至四年级', example: '12 × 3',
    description: '分拆乘除、整十除法\n末尾有零与商不变',
    generate(add, a, b) {
      if (b < 2) return;
      for (let ten = 1; ten <= 4; ten++) {
        const n = 10*ten+a;
        if (ten*b+Math.floor(a*b/10) <= 9) add('1212162', n+' × '+b, n*b, a*b < 10);
        if (a*b < 10 && ten*b < 10) add('1212182', n*b+' ÷ '+b, n);
      }
      add('121218d', 10*a*b+' ÷ '+10*b, a);
      add('1212168', (10+a)+' × '+10*b, (10+a)*10*b);
      if (b <= 4) {
        add('1212163', (100+a)+' × '+b, (100+a)*b);
        add('1212169', (10+a)+' × 11', (10+a)*11);
        if (a*b < 10) add('1212185', (100*b+a*b)+' ÷ '+b, 100+a);
        if (a*b < 10) add('1212186', (100*b+10*a*b)+' ÷ '+b, 100+10*a);
      }
      if (a*b < 10 && a > 1) add('1212166', (100*a+10)+' × '+b, (100*a+10)*b);
      if (a*b >= 10 && a*b <= 18) add('1212188', (a*b*10+b)+' ÷ '+b, a*10+1);
      if (b <= 5 && (10+b)*a >= 100) add('121218f', (10+b)*10*a+' ÷ '+(10+b), 10*a);
      add('121218e', (10+a)*b+' ÷ '+(10+a), b);
      add('121218h', (10+a)*b*10+' ÷ '+(10*b), 10+a);
      add('121216b', 10*(10+a)+' × '+b, 10*(10+a)*b);
      if (a*b >= 10) add('121218b', 100*a*b+' ÷ '+b, 100*a);
    },
  },
  {
    name: '四则巧算', grade: '四年级', example: '34 + 20 + 80',
    description: '四则混合与凑整\n用运算律巧算',
    generate(add, a, b) {
      if (b < 2) return;
      const n = 10*a+b, c = 5*b;
      add('12121a2', n+' + '+c+' + '+(100-c), n+100, true);
      add('12121a4', '25 × 4 × '+b, 100*b);
      if (b <= 8) add('12121a5', n+' × '+b+' + '+n+' × '+(10-b), n*10);
      if (4*b > 10) add('12121a6', '25 × '+4*b, 100*b);
      add('12121a1', n+' + '+a+' + '+(100-n), 100+a);
      add('12121a3', '4 × '+b+' × 25', 100*b);
      add('12121a8', (n+100)+' − '+c+' − '+(100-c), n);
      add('121218m', 12*a+' ÷ 3 ÷ 2', 2*a);
      add('12121a9', 100*a+' ÷ 4 ÷ 25', a);
      add('1212192', n+' × 3 − '+a, n*3-a);
      add('121218a', (100*b)+' ÷ '+b+' − '+n, 100-n);
      add('1212194', n*b+' ÷ '+b+' + '+a, n+a);
      add('1212196', n+' × 4 ÷ 2', 2*n);
      add('1212197', n+' + '+a+' × '+b, n+a*b);
      add('121219a', '('+n+' − '+b+') × 3', 30*a);
      add('121219b', '('+(n*b-a)+' + '+a+') ÷ '+b, n);
      add('121219c', (10*b)+' × ('+a+' + '+(10-a)+') ÷ 5', 20*b);
      add('124112', '125 × '+(8*a)+' ÷ 10', 100*a);
      add('124115', (a*100)+' − '+b+' × 5 − '+(10-b)+' × 5', a*100-50);
    },
  },
  {
    name: '小数加减', grade: '四至五年级', example: '0.4 + 0.6',
    description: '一位小数进退位\n加减混合与凑整',
    generate(add, a, b) {
      const x = (a-1)*10+b, y = 10-b;
      add('1212212', x/10+' + '+y/10, a, a === 1);
      add('1212213', (x+10*b)/10+' − '+x/10, b);
      add('1212213', (10*a+b)/10+' − '+b/10, a);
      if (a+b < 10) add('1212211', a/10+' + '+b/10, a+b, false, '0.?');
      if (a < b) add('1212214', (10+a)/10+' − '+b/10, 10+a-b, false, '0.?');
      add('1212215', (10*a+b)/10+' − '+b/10+' + '+b, a+b);
      add('124113', a/10+' + '+b+' + '+(10-a)/10, b+1);
    },
  },
  {
    name: '小数乘除', grade: '四至五年级', example: '0.5 × 8',
    description: '常用小数乘除\n混合运算与简算',
    generate(add, a, b) {
      add('1212222', '0.5 × '+2*a, a, true);
      add('1212222', '1.25 × '+4*a, 5*a);
      add('1212222', '2.5 × '+2*a, 5*a);
      add('1212222', '0.25 × '+4*a, a);
      add('1212226', (10*a+b)+' ÷ 0.5', 2*(10*a+b));
      add('1212226', (10*a+b)+' ÷ 0.25', 4*(10*a+b));
      add('121222a', '2.5 × '+2*a+' + '+b, 5*a+b);
      if (b >= 2 && a*b < 10) add('1212225', a*b/10+' ÷ '+b, a, false, '0.?');
      if (a*b < 10) add('1212223', a/10+' × '+b/10, a*b, false, '0.0?');
      add('1212229', a+' × 0.5 ÷ 0.25', a*2);
      add('1212221', a+'.5 × '+b+' + '+a+'.5 × '+(10-b), 10*a+5);
      add('121133', a/10+' × 100', 10*a);
    },
  },
  {
    name: '分数加减', grade: '五年级', example: '2/5 + 3/5',
    description: '同分母加减、简单通分\n分数凑整',
    generate(add, a, b) {
      const d = a+1;
      if (b < d) {
        add('1212311', b+'/'+d+' + '+(d-b)+'/'+d, 1, true);
        add('1212311', (b+(b+1)*d)+'/'+d+' − '+(b+d)+'/'+d, b);
      }
      if (d <= 6 && b < d) add('1212313', b+'/'+d+' + '+(2*d-b)+'/'+(2*d)+' + '+(2*d*b-b)+'/'+(2*d), 1+b);
      if (b+1 < d) add('1212311', (b+1)+'/'+d+' − 1/'+d, b, false, '?/'+d);
      if (d <= 6 && b < d) {
        add('1212312', b+'/'+d+' + 1/'+(2*d), 2*b+1, false, '?/'+(2*d));
        add('1212312', b+'/'+d+' − 1/'+(2*d), 2*b-1, false, '?/'+(2*d));
        add('124114', b+'/'+d+' + '+a+' + '+(d-b)+'/'+d, a+1);
      }
    },
  },
  {
    name: '分数与百分数', grade: '六年级', example: '12 × 1/3',
    description: '分数乘除、求比值\n百分数互化与混算',
    generate(add, a, b) {
      const d = a+1;
      for (let n = 1; n < d; n++) {
        add('1212322', d*b+' × '+n+'/'+d, n*b, n === 1);
        if (n*b > 1) add('1212326', n*b+' ÷ '+n+'/'+d, d*b);
        if (n*b > a) add('1212329', d*b+' × '+n+'/'+d+' − '+a, n*b-a);
      }
      add('121241', 10*a+' × 50%', 5*a);
      for (const rate of [10,20,25,50,75]) {
        const whole = 20*a, part = whole*rate/100;
        add('121241', whole+' × '+rate+'%', part);
        add('121241', part+' ÷ '+rate+'%', whole);
        add('121241', whole+' × (1 − '+rate+'%)', whole-part);
      }
      if (b < d) {
        add('1212321', b+'/'+d+' × '+(2*d), b*2);
        add('1212323', b+'/'+d+' × '+d+'/'+(d+1), b, false, '?/'+(d+1));
        add('1212325', b+'/'+d+' ÷ 2', b, false, '?/'+(2*d));
        add('1212328', b+'/'+d+' × '+(2*d)+' ÷ 2', b);
        add('121232a', b+'/'+d+' × '+(a+b)+' + '+(d-b)+'/'+d+' × '+(a+b), a+b);
      }
      add('121515', a*b+' ∶ '+b, a);
      add('121142', String(a/10), a*10, false, '?%');
      add('121262', 4*a+' × (0.5 + 1/4) + '+4*b+' × 25%', 3*a+b);
    },
  },
];

export const levels = curriculum.map((item, i) => ({ ...item, number: i+1 }));
export function levelFor(number: number) {
  return levels.find(item => item.number === number) ?? levels[0];
}

// 单步加法、乘法交换两个数仍算同一道。复合式保留运算顺序。
export function questionKey(prompt: string) {
  const pair = prompt.match(/^(\S+) ([+×]) (\S+)$/);
  return pair && pair[1] > pair[3] ? pair[3] + ' ' + pair[2] + ' ' + pair[1] : prompt;
}

export function makePointPools(number: number) {
  const { generate } = levelFor(number);
  const groups = new Map<string, Calculation[]>();
  const keys = new Set<string>();
  const add: Add = (pointId, prompt, result, opener = false, blank = '?') => {
    const point = mathPoints.get(pointId);
    if (!point) throw new Error('未找到速算知识点 ' + pointId);
    const key = questionKey(prompt);
    if (keys.has(key) || !Number.isInteger(result) || result < 0 || result > 999) return;
    keys.add(key);
    const group = groups.get(pointId) ?? [];
    group.push({ ...point, prompt, answer: String(result), opener, blank });
    groups.set(pointId, group);
  };
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) generate(add, a, b);
  }
  return [...groups.values()];
}

// 每局仅绑定一个等阶。即使题池循环，也不会跨阶补题。
export function createDeck(number: number, previous: string[] = []) {
  const bank = makePointPools(number);
  const history = new Set<string>();
  const used = new Set<string>();
  const avoid = new Set(previous.map(questionKey));
  let last = questionKey(previous[0] ?? '');
  const pick = <T,>(values: T[]) => values[Math.floor(Math.random() * values.length)];

  function available(opening: boolean, skipPrevious: boolean) {
    return bank.map(group => group.filter(item => {
      const key = questionKey(item.prompt);
      return (!opening || item.opener) && key !== last && !used.has(key) && !(skipPrevious && avoid.has(key));
    })).filter(group => group.length);
  }

  function draw() {
    const opening = !history.size;
    let groups = available(opening, true);
    if (!groups.length) groups = available(opening, false);
    if (!groups.length) {
      used.clear();
      groups = available(opening, false);
    }
    if (!groups.length) throw new Error('当前等阶缺少可用题目');
    const item = pick(pick(groups));
    last = questionKey(item.prompt);
    used.add(last);
    history.add(last);
    return item;
  }
  return { draw, history: () => !history.size ? [] : [last, ...Array.from(history).filter(key => key !== last)] };
}
