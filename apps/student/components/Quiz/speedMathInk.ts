// Each pair is an x/y point on a 10 × 10 grid. Spaces separate pen strokes.
const shapes = [
  ['4010220507294969899692806040','50112305072949899794918050'],
  ['5059','326069','236069 2999','225049','6049'],
  ['02114070919365570999','023070919374190999','013060819354170928487899'],
  ['01307091937435959789492908','009044759698694909','01307092835434959779692908'],
  ['600494 7079','600595 8089','000595 7079','700565956569','600494 6069'],
  ['9010044474959779491908','9000043474959779491908','1090 100424648597794909'],
  ['8012230507295989978574350617','700204072959899784541405','7001230507295989978574350617'],
  ['009039','009059','009039 2484','0100907229'],
  ['4011032554759789592907245383917040','509182644425031140 4406275988977454','40100324548698793907063573917040'],
  ['9481713010032565849179','840544240200508193977929','90401103245585939099','504010022455849271509499'],
];
export type Point = [number, number];
export type Ink = Point[][];

function normalize(strokes: Ink) {
  const all = strokes.flat();
  if (all.length < 2) return null;
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  if (height < 5 || width > 2 * height) return null;
  const points: Point[] = [];
  for (const stroke of strokes) {
    for (let i = 1; i < stroke.length; i++) {
      const [x, y] = stroke[i - 1];
      const dx = stroke[i][0] - x, dy = stroke[i][1] - y;
      const n = Math.ceil(Math.hypot(dx, dy) * 16 / height);
      for (let j = 0; j < n; j++) {
        points.push([(x - left - width / 2 + dx * j / n) / Math.max(width, height * .55), (y - top + dy * j / n) / height]);
      }
    }
  }
  return points.length ? { points, ratio: width / height } : null;
}

const samples = shapes.flatMap((forms, digit) => forms.map(form => {
  const ink = form.split(' ').map(s => s.match(/../g)!.map(pair => [+pair[0], +pair[1]] as Point));
  return { digit: String(digit), ...normalize(ink)! };
}));

// Compare both directions so an extra line or a missing loop carries a penalty.
function distance(from: Point[], to: Point[]) {
  let total = 0;
  for (const [x, y] of from) {
    let nearest = Infinity;
    for (const [a, b] of to) nearest = Math.min(nearest, (a - x) ** 2 + (b - y) ** 2);
    total += nearest;
  }
  return total / from.length;
}

export function recognizeDigit(ink: Ink) {
  const shape = normalize(ink);
  if (!shape) return '';
  if (shape.ratio < .2) return '1';
  let best = .055, digit = '';
  for (const sample of samples) {
    const cost = distance(shape.points, sample.points) + distance(sample.points, shape.points)
      + .008 * (shape.ratio - sample.ratio) ** 2;
    if (cost < best) { best = cost; digit = sample.digit; }
  }
  return digit;
}

// Group strokes by horizontal extent, regardless of where the answer starts.
// A crossbar or a vertical stem may be added after the rest of a digit.
export function recognizeAnswer(ink: Ink): string {
  const strokes = ink.map(stroke => {
    const xs = stroke.map(p => p[0]), ys = stroke.map(p => p[1]);
    return {
      stroke, left: Math.min(...xs), right: Math.max(...xs),
      height: Math.max(...ys) - Math.min(...ys),
    };
  }).filter(s => Math.max(s.right - s.left, s.height) >= 4)
    .sort((a, b) => a.left - b.left || b.right - a.right);

  const groups: { right: number; ink: Ink }[] = [];
  for (const s of strokes) {
    const last = groups[groups.length - 1];
    if (!last || s.left > last.right + 1) {
      groups.push({ right: s.right, ink: [s.stroke] });
    } else {
      last.right = Math.max(last.right, s.right);
      last.ink.push(s.stroke);
    }
  }
  const digits = groups.map(g => recognizeDigit(g.ink));
  return digits.every(Boolean) ? digits.join('') : '';
}
