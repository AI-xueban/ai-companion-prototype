import React, { useState } from 'react';
import cover from '../../assets/speed-math-party.png';
import stage from '../../assets/speed-math-party-stage.png';

// 轮廓坐标以 1536 × 1024 原画为准。每个符号携带自己的高光一起运动。
const operators = [
  {
    name: 'plus', shine: [[126,345],[395,433]],
    outline: 'M115 357 Q109 322 145 303 Q155 296 170 294 L224 287 Q263 284 271 321 L287 392 L355 383 Q397 379 405 424 L415 461 Q423 512 370 524 L313 535 L326 591 Q336 638 280 655 L223 668 Q175 677 164 626 L152 566 L84 580 Q32 587 22 538 L14 499 Q6 447 70 430 L128 420Z',
  },
  {
    name: 'minus', shine: [[281,205]],
    outline: 'M238 236 Q231 198 275 191 L429 175 Q460 173 466 207 L469 224 Q473 259 432 265 L282 284 Q247 289 242 259Z',
  },
  {
    name: 'times', shine: [[1165,262],[1371,482]],
    outline: 'M1291 278 L1341 230 Q1371 201 1402 230 L1434 261 Q1458 286 1436 312 L1382 366 L1430 414 Q1456 442 1427 471 L1396 502 Q1364 533 1333 501 L1287 455 L1241 500 Q1210 528 1180 501 L1146 466 Q1123 441 1147 415 L1194 367 L1146 319 Q1122 289 1148 262 L1180 230 Q1209 199 1240 228Z',
  },
  {
    name: 'divide', shine: [[1088,614],[1236,592]],
    outline: 'M1090 558 A44 42 0 1 1 1178 558 A44 42 0 1 1 1090 558Z M1014 653 Q1011 616 1046 609 L1235 575 Q1275 569 1282 605 L1286 626 Q1289 663 1250 672 L1063 706 Q1023 712 1017 676Z M1117 732 A45 43 0 1 1 1207 732 A45 43 0 1 1 1117 732Z',
  },
];

function Sparkles({ points }: { points: number[][] }) {
  return <>{points.map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
    <path className="sm-twinkle" style={{ animationDelay: `-${(x % 33) / 10}s` }}
      fill="white" d="M0 -26 Q3 -3 23 0 Q3 3 0 26 Q-3 3 -23 0 Q-3 -3 0 -26"/>
  </g>)}</>;
}

export function MathPartyScene() {
  const [artReady, setArtReady] = useState(false);
  const [stageReady, setStageReady] = useState(false);
  const [fallback, setFallback] = useState(false);
  return <svg className="sm-sky sm-party" data-fallback={fallback || undefined} aria-hidden="true" viewBox="0 0 1536 1024" preserveAspectRatio="none">
    <defs>
      <image id="sm-art" href={cover} width="1536" height="1024" onError={() => setFallback(true)} onLoad={() => setArtReady(true)}/>
      <image id="sm-stage" href={stage} width="1536" height="1024" onError={() => setFallback(true)} onLoad={() => setStageReady(true)}/>
      {operators.map(({name,outline}) =>
        <clipPath key={name} id={`sm-cut-${name}`}><path d={outline}/></clipPath>)}
      {/* 远云在跑道后，近云经过画面底部。两层都只移动云，不移动跳台和跑道。 */}
      <linearGradient id="sm-cloud-fade">
        <stop stopColor="white" stopOpacity="0"/><stop offset=".18" stopColor="white"/>
        <stop offset=".8" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
      </linearGradient>
      <mask id="sm-far-bank" maskUnits="userSpaceOnUse" x="410" y="740" width="550" height="154">
        <path d="M410 803 L548 791 L575 741 H941 V837 Q652 846 410 881Z" fill="url(#sm-cloud-fade)"/>
      </mask>
      <clipPath id="sm-near-bank">
        <path d="M866 1024 Q880 1007 935 1007 Q948 970 977 969 Q1006 913 1061 944 Q1080 948 1095 972 Q1177 930 1235 1011 Q1293 1003 1320 1024Z"/>
      </clipPath>
    </defs>
    {artReady && stageReady && <g className="sm-scene">
      <use href="#sm-stage"/>
      <g mask="url(#sm-far-bank)"><use href="#sm-stage" className="sm-far-cloud"/></g>
      <g className="sm-near-cloud"><use href="#sm-stage" clipPath="url(#sm-near-bank)"/></g>
      {operators.map(({name,shine}) => <g key={name} className={`sm-operator sm-op-${name}`}>
        <g className="sm-op-enter">
          <use href="#sm-art" clipPath={`url(#sm-cut-${name})`}/>
          <Sparkles points={shine}/>
        </g>
      </g>)}
      <Sparkles points={[[397,882],[1027,864]]}/>
      <path className="sm-trail" d="M80 993 Q270 893 757 877 T1504 726"
        fill="none" stroke="#fffada" strokeLinecap="round" strokeWidth="7" pathLength="1"/>
    </g>}
  </svg>;
}
