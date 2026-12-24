// 封面地球仪的球心 (392, 477)，半径 302，原图尺寸 1536 × 1024。
// 从屏幕投射到球面后绕倾斜的地轴反向旋转，越靠近轮廓，地标移动越慢。
const fragment = `
precision highp float;
uniform sampler2D cover;
uniform float angle;
varying vec2 point;
void main() {
  vec2 pixel = vec2(392.,477.) + 302. * point;
  float z = sqrt(max(0., 1. - dot(point, point)));
  vec2 axis = vec2(.95534,-.29552);
  // 固定两极的山顶、飞机航线终点和地球仪底座。
  float weight = smoothstep(.0,.52,z) * smoothstep(255.,355.,pixel.y)
    * (1. - smoothstep(680.,766.,pixel.y));
  weight *= 1. - smoothstep(480.,535.,pixel.x) * (1. - smoothstep(304.,410.,pixel.y));
  float a = angle * weight;
  float offset = (cos(a)-1.) * dot(point,axis) - sin(a) * z;
  vec2 uv = (pixel + 302. * offset * axis) / vec2(1536.,1024.);
  vec3 color = texture2D(cover,uv).rgb;
  vec3 light = normalize(vec3(-.52 + angle, -.48, 1.));
  float shine = pow(max(0.,dot(vec3(point,z),light)),26.);
  gl_FragColor = vec4(mix(color,vec3(1.),.17*shine*weight),1.);
}`;

export function createGlobe(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  if (!program) return null;
  function compile(type: number, code: string) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER, `
    attribute vec2 pos;
    varying vec2 point;
    void main() {
      point = vec2(pos.x, -pos.y);
      gl_Position = vec4(pos, 0., 1.);
    }`);
  compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, 'pos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  const angle = gl.getUniformLocation(program, 'angle');

  return {
    draw(turn: number) {
      gl.uniform1f(angle, turn);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
    },
  };
}
