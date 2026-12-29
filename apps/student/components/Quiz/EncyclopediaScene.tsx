import React, { useEffect, useRef } from 'react';
import cover from '../../assets/encyclopedia/globe.png';
import pilot from '../../assets/encyclopedia/pilot.png';
import { createGlobe } from './encyclopediaGlobe';

export function EncyclopediaScene({ intro, paused }: { intro: boolean; paused: boolean }) {
  const surface = useRef<HTMLCanvasElement>(null);
  const still = useRef(paused);
  still.current = paused;

  useEffect(() => {
    const canvas = surface.current!;
    const world = canvas.closest<HTMLElement>('.enc-world')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const image = new Image();
    let ready = false;
    let disposed = false;
    let globe: ReturnType<typeof createGlobe> = null;
    let frame = 0;
    let elapsed = 0;
    let previous = 0;

    function animate(now: number) {
      const dt = Math.min(50, now - previous);
      previous = now;
      if (!still.current) {
        elapsed += dt / 1000;
        const turn = .175 * Math.sin(elapsed * .63);
        globe?.draw(turn);
        // 与地标处的球面深度匹配，点击区域和水花跟随球面移动。
        world.style.setProperty('--enc-turn', Math.sin(turn).toFixed(4));
      }
      frame = requestAnimationFrame(animate);
    }

    function sync() {
      cancelAnimationFrame(frame);
      if (!ready || reduced.matches || document.hidden || !image.naturalWidth) return;
      globe ??= createGlobe(canvas, image);
      // 首帧与封面底图对齐，绘制完成后再显示，避免空白画布闪现。
      if (globe && canvas.hidden) {
        globe.draw(0);
        canvas.hidden = false;
      }
      world.classList.toggle('enc-flat', !globe);
      previous = performance.now();
      frame = requestAnimationFrame(animate);
    }
    // 镜头拉远时使用原图，等镜头停稳再编译着色器、上传纹理。
    // 只等待场景本身的入场动画，不等待子元素的循环动画。
    image.src = cover;
    const landing = intro ? canvas.parentElement!.getAnimations() : [];
    Promise.allSettled([image.decode(), ...landing.map(animation => animation.finished)]).then(() => {
      if (disposed) return;
      ready = true;
      sync();
    });
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(frame);
      disposed = true;
      reduced.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      globe?.dispose();
    };
  }, [intro]);

  return <div className="enc-scene" aria-hidden="true">
    <div className="enc-globe-fallback"/>
    <canvas hidden className="enc-sphere" ref={surface} width="604" height="604"/>
    <svg className="enc-skyline" viewBox="0 0 1536 1024" preserveAspectRatio="none">
      <defs>
        <linearGradient id="enc-blue" x2="0" y2="1">
          <stop stopColor="#39aafd"/>
          <stop offset=".54" stopColor="#58c8ff"/>
          <stop offset="1" stopColor="#73e4ff"/>
        </linearGradient>
        <linearGradient id="enc-sky-edge" gradientUnits="userSpaceOnUse" x1="516" x2="542">
          <stop stopColor="white" stopOpacity="0"/>
          <stop offset="1" stopColor="white"/>
        </linearGradient>
        <mask id="enc-blend">
          <rect width="1536" height="610" fill="url(#enc-sky-edge)"/>
        </mask>
        <linearGradient id="enc-coast" x1=".2" y1=".9" x2=".8" y2=".1">
          <stop stopColor="#15bbfb"/>
          <stop offset=".48" stopColor="#43cfff"/>
          <stop offset="1" stopColor="#c0f5ff"/>
        </linearGradient>
        <linearGradient id="enc-horizon" x2="0" y2="1">
          <stop offset=".78" stopColor="white"/>
          <stop offset="1" stopColor="white" stopOpacity="0"/>
        </linearGradient>
        <mask id="enc-fade">
          <rect width="1536" height="610" fill="url(#enc-horizon)"/>
        </mask>
        <clipPath id="enc-logo">
          <path d="M824 308 Q815 262 865 252 Q960 221 986 231 L1000 241 Q1013 225 1032 234 L1061 244 L1061 220 L1030 219 Q1033 205 1062 200 Q1078 159 1130 152 L1138 129 L1147 152 Q1198 161 1213 200 Q1239 203 1246 219 L1215 219 L1214 235 Q1289 229 1290 261 Q1298 243 1326 244 L1386 240 Q1406 222 1439 242 Q1460 254 1446 325 Q1485 326 1459 374 L1441 391 Q1440 452 1413 456 L1377 454 L1358 434 Q1342 456 1320 447 Q1302 440 1287 427 Q1272 448 1225 439 L1105 438 Q1073 436 1074 407 L1046 429 L1007 436 L992 416 Q981 447 932 448 L869 457 Q830 453 831 407 L833 325Z"/>
        </clipPath>
      </defs>
      {/* 沿地球仪上缘分出天空，为飞机和标题保留独立运动空间。 */}
      <g mask="url(#enc-blend)">
        <path fill="url(#enc-blue)" mask="url(#enc-fade)" d="M516 0H1536V610H707V430 Q681 355 640 316 L586 295 L536 265 L516 219Z"/>
        <path fill="url(#enc-coast)" d="M519 234 Q595 263 644 327 Q620 310 583 300 Q533 276 519 234Z"/>
        <path fill="none" stroke="#dbf7ff" strokeWidth="3" d="M521 235 Q595 263 644 327"/>
        <path fill="none" stroke="white" strokeWidth="10" strokeLinecap="round" d="M606 311 L609 303"/>
      </g>
      <g className="enc-logo">
        <image href={cover} width="1536" height="1024" clipPath="url(#enc-logo)"/>
        <path className="enc-twinkle" fill="white" d="M1138 104 Q1144 148 1188 155 Q1144 160 1138 205 Q1132 160 1088 155 Q1132 148 1138 104"/>
      </g>
    </svg>
    <div className="enc-fly-in">
      <div className="enc-aviator">
        <img src={pilot} alt=""/>
        <i className="enc-propeller"/>
        <i className="enc-slipstream"/>
      </div>
    </div>
    <div className="enc-cloudbank"/>
  </div>;
}
