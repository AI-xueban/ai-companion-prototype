// 只沿连通的浅灰背景向内查找。毛色再浅，只要在轮廓内就保留原像素。
export function maskWalkerBackground({ data, width, height }: ImageData) {
  const count = width * height;
  const outside = new Uint8Array(count);
  const queue = new Uint32Array(count);
  let end = 0;

  function visit(p: number) {
    if (outside[p]) return;
    const i = p * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const min = Math.min(r, g, b);
    // 保留暖白的耳朵和衣领。原图背景为接近中性的灰白色。
    if (min < 229 || Math.max(r, g, b) - min > 17) return;
    outside[p] = 1;
    queue[end++] = p;
    data[i + 3] = 0;
  }

  // 八帧共用连续的白底，左上角位于外部。
  visit(0);
  for (let head = 0; head < end; head++) {
    const p = queue[head];
    if (p % width) visit(p - 1);
    if (p % width < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p + width < count) visit(p + width);
  }

  // 只在紧贴背景的一圈还原白底混色，避免处理脸颊、嘴和衣服内部的高光。
  for (let p = 0; p < count; p++) {
    if (outside[p] || !(outside[p - 1] || outside[p + 1] || outside[p - width] || outside[p + width])) continue;
    const i = p * 4;
    const contrast = 255 - Math.min(data[i], data[i + 1], data[i + 2]);
    const alpha = Math.min(1, contrast / 140);
    if (alpha === 1) continue;
    data[i + 3] = Math.round(255 * alpha);
    if (alpha > 0) {
      for (let c = i; c < i + 3; c++) data[c] = 255 - (255 - data[c]) / alpha;
    }
  }
}
