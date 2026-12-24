import { PandaGuide } from './PandaGuide';
import React from 'react';
import bareLake from '../../assets/idiom-lake-underpaint-screen.jpg';
import './idiomMotion.css';

// 笔迹沿原画四个字的走向揭开遮罩，保留原有的手写字形和金边。
const strokes=[
  'M442 185L561 148 M469 176Q465 285 397 277 M463 238L509 218L491 279 M506 114Q568 319 604 289L603 242 M571 204L519 277 M563 125L580 147',
  'M627 139L657 161 M605 202L654 187L639 267L669 230 M677 152L741 146 M720 146L690 219 M674 186L738 176L728 209 M668 215L763 201 M678 229L693 276L737 266L752 234L688 241',
  'M794 124L820 157 M796 174L791 261 M843 147L911 144L900 282L865 255 M833 177L860 176L843 219L874 206L862 248L824 224',
  'M983 138L1003 173 M1051 124L1029 167 M964 195L1066 178 M942 239L1078 217 M1010 175Q1011 267 940 291 M1008 223Q1063 303 1130 291'
];
const glints=[[181,794],[297,871],[261,823],[831,475],[855,498],[883,454],[1328,710]];

// 枝条以竹节为支点，叶片在各自的叶柄处跟随。坐标与封面原画一致。
const bamboo=[
  {at:'translate(109 124) rotate(-16) scale(.8)', delay:'-.15s'},
  {at:'translate(163 68) rotate(7)', delay:'-.36s'},
  {at:'translate(359 -12) rotate(3) scale(.9)', delay:'-.62s'},
  {at:'translate(1548 859) rotate(-6) scale(-1.1 1.1)', delay:'-2.4s'},
];
// 近处花瓣掠过廊前，远处沿山脊滑行。轨迹和封面同用 1536 × 1024 坐标。
const flights=[
  {path:'M1330 166 C1190 295 1090 365 828 348 S410 464 160 391',size:.73,time:12,phase:2},
  {path:'M1240 209 C1166 352 1001 329 910 394 S650 415 540 470',size:.95,time:9.6,phase:0},
  {path:'M1430 91 C1130 126 1080 10 815 68 S490 27 318 108',size:.8,time:12.6,phase:4,green:true},
  {path:'M1250 228 C1164 417 950 310 794 382 S446 383 300 300 S136 332 -34 264',size:1.12,time:10.4,phase:6},
  {path:'M1560 655 C1390 823 1165 691 1000 772 S719 760 525 804',size:.82,time:10.2,phase:7.2},
  {path:'M1435 729 C1230 797 1154 678 982 758 S670 825 452 720',size:1.05,time:11.2,phase:2.4,green:true},
  {path:'M1590 886 C1283 735 1090 973 835 906 S452 1050 218 935',size:1.48,time:8.7,phase:1.7},
  {path:'M1442 848 C1285 766 1050 932 884 890 S603 902 436 964',size:1.14,time:10,phase:3.5},
  {path:'M505 37 C408 130 272 118 215 243 S118 316 -38 357',size:.85,time:11.5,phase:8.2,green:true},
  {path:'M1473 194 C1319 324 1212 320 1145 481 S1136 606 1035 653',size:.7,time:10.6,phase:8.3},
];
const ripples=[[1152,508],[1080,464],[994,456],[858,464],[781,454],[690,469],[554,489],
  [1126,731],[1032,701],[943,785],[804,795],[694,790],[620,744],[518,664]];

function SpringAir({uid}:{uid:string}){
  const pink=uid+'pink', lake=uid+'lake', ribbon=uid+'ribbon', petal=uid+'petal';
  return <>
    <defs>
      <linearGradient id={pink} x1="0" y1="1" x2=".75" y2="0">
        <stop stopColor="#ff7284"/><stop offset=".55" stopColor="#ffb4b9"/><stop offset="1" stopColor="#fff3e5"/>
      </linearGradient>
      <linearGradient id={ribbon} x1="0" y1=".6" x2=".99" y2=".32">
        <stop stopColor="#104f48"/><stop offset=".24" stopColor="#2b796a"/>
        <stop offset=".51" stopColor="#114d44"/><stop offset=".78" stopColor="#1b5a51"/><stop offset="1" stopColor="#042e29"/>
      </linearGradient>
      <linearGradient id={lake} x2="0" y2="1">
        <stop stopColor="#9bdad5"/><stop offset=".4" stopColor="#c5e6db"/><stop offset="1" stopColor="#bbe5e0"/>
      </linearGradient>
      <g id={petal}>
        <path d="M-17 0C-8 -3 6 -21 16 -11L13 -7L19 -7C19 4 1 13 -17 0Z" fill={'url(#'+pink+')'} stroke="#fffbeb"/>
        <path d="M-15 0Q3 4 17 -6Q5 8 -15 0" fill="#fff6e6" opacity=".8"/>
      </g>
    </defs>
    {/* 只补帽带背后的湖色，两端分别从耳后起伏，帽檐随头部轻动。 */}
    <g className="ih-ties">
      <path fill={'url(#'+lake+')'} d="M150 520Q127 536 111 532Q38 525 24 592L67 582Q72 545 96 554Q123 556 151 537L154 543C130 577 91 561 72 594L106 603Q110 591 134 583L161 554Z"/>
      <path fill={'url(#'+ribbon+')'} className="ih-tie-top"/>
      <path fill={'url(#'+ribbon+')'} className="ih-tie-low"/>
    </g>
    {/* 从桃枝伸出的细梢先动，再带起花瓣。 */}
    <g transform="translate(1242 217)">
      <g className="ih-sprig">
        <path d="M0 0Q-23 37 -94 51Q-33 45 5 1" fill="#754027"/>
        <use href={'#'+uid+'leaf'} transform="translate(-41 34) rotate(101) scale(.48)" fill={'url(#'+uid+'jade)'}/>
        <use href={'#'+uid+'leaf'} transform="translate(-68 46) rotate(135) scale(.44)" fill={'url(#'+uid+'lime)'}/>
        <g transform="translate(-82 49)">
          {[0,72,144,216,288].map(a=><use key={a} href={'#'+petal} transform={'rotate('+a+') translate(8 0) scale(.6)'}/>)}
          <circle r="5" fill="#ffd066" stroke="#ed8044" strokeWidth="2"/>
        </g>
      </g>
    </g>
    {ripples.map(([x,y],i)=><g key={x} transform={'translate('+x+' '+y+') scale('+(i<7?.68:1)+')'}>
      <path className="ih-ripple" style={{animationDelay:(-4.12+(i%7)*.23+(i<7?0:.18))+'s'}} fill="#fffce2"
        d="M-50 0Q0 -3 50 0Q10 4 -50 0M-9 8Q12 6 33 8Q8 10 -9 8M-36 -6Q-21 -8 -11 -6Q-22 -4 -36 -6"/>
    </g>)}
    {flights.map(({path,size,time,phase,green},i)=><g key={path} opacity="0">
      <animateMotion path={path} begin={-phase+'s'} dur={time+'s'} repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.11;.83;1"
        begin={-phase+'s'} dur={time+'s'} repeatCount="indefinite"/>
      <g transform={'scale('+size+')'}>
        <g className="ih-flutter" style={{animationDelay:-phase+'s',animationDuration:(3.6+i%4*.59)+'s'}}>
          {green?<use href={'#'+uid+'leaf'} transform="translate(-28 -10) scale(.5)" fill={'url(#'+uid+'lime)'}/>
            :<use href={'#'+petal}/>}
        </g>
      </g>
    </g>)}
  </>;
}

const LakeBreeze=React.memo(function LakeBreeze({uid}:{uid:string}){
  const leaf=uid+'leaf', jade=uid+'jade', lime=uid+'lime', cloth=uid+'cloth', silk=uid+'silk';
  return <g className="ih-breeze">
    <defs>
      <linearGradient id={jade} x2="95%" y2="40%">
        <stop stopColor="#18491e"/><stop offset=".52" stopColor="#427715"/><stop offset="1" stopColor="#93ae1b"/>
      </linearGradient>
      <linearGradient id={lime} x2="90%" y2="55%">
        <stop stopColor="#406311"/><stop offset=".6" stopColor="#9aaa0b"/><stop offset="1" stopColor="#ecda39"/>
      </linearGradient>
      <g id={leaf}>
        <path d="M0 0Q57 -18 114 52C72 22 34 37 0 0Z"/>
        <path d="M0 0Q54 9 114 52C72 22 34 37 0 0Z" fill="#183b13" opacity=".2"/>
        <path d="M2 1Q59 9 111 50Q53 10 2 1" fill="#f6e98b" opacity=".8"/>
        <path d="M35 9L54 5 39 10 49 25Z" fill="#ffec73" opacity=".22"/>
      </g>
      <linearGradient id={cloth} x1="0" x2="90%" y2="36%">
        <stop stopColor="#326c43"/><stop offset=".35" stopColor="#79af64"/>
        <stop offset=".79" stopColor="#b3d985"/><stop offset="1" stopColor="#ffe9a6"/>
      </linearGradient>
      <linearGradient id={silk} x1="0" y1="0" x2="45%" y2="100%">
        <stop stopColor="#0c4036"/><stop offset=".48" stopColor="#12655b"/>
        <stop offset=".85" stopColor="#207466"/><stop offset="1" stopColor="#0a493f"/>
      </linearGradient>
    </defs>
    <SpringAir uid={uid}/>
    {bamboo.map(({at,delay})=><g key={at} transform={at}>
      <g className="ih-branch" style={{animationDelay:delay}}>
        <path d="M0 -2Q43 -1 84 15Q46 3 0 2Z" fill="#455b17"/>
        <g transform="translate(27 1) rotate(48) scale(.75 .69)">
          <use href={'#'+leaf} fill={'url(#'+jade+')'} className="ih-blade"/>
        </g>
        <g transform="translate(54 6) rotate(20) scale(.91 .86)">
          <use href={'#'+leaf} fill={'url(#'+jade+')'} className="ih-blade ih-blade-mid"/>
        </g>
        <g transform="translate(69 10) rotate(-7) scale(.77 .57)">
          <use href={'#'+leaf} fill={'url(#'+lime+')'} className="ih-blade ih-blade-tip"/>
        </g>
      </g>
    </g>)}
    {/* 衣褶从腰带下方展开，固定腰线和袖口，只改变下缘的弧度。 */}
    <path className="ih-hem" fill={'url(#'+cloth+')'} stroke="#ffedb2" strokeWidth="1.3"/>
    <path className="ih-sash" fill={'url(#'+silk+')'} stroke="#154835" strokeWidth="1.4"/>
  </g>;
});

export function LakeAnimation({src,intro,gesture,loaded}:{src:string;intro:boolean;gesture:number;loaded:boolean}){
  const uid=React.useId().replace(/:/g,'');
  const [ink,setInk]=React.useState<'loading'|'ready'|'skip'>('loading');
  const [opening,setOpening]=React.useState(intro);
  const [finished,setFinished]=React.useState(0);
  const ready=loaded&&ink!=='loading';
  const writing=(opening&&ready) || gesture>finished;
  // 主图先到时只给遮罩一帧准备时间。错过就只挥笔，不让已显示的标题再次消失。
  React.useEffect(()=>{
    if(!opening || !loaded || ink!=='loading')return;
    const frame=requestAnimationFrame(()=>setInk(state=>state==='loading'?'skip':state));
    return ()=>cancelAnimationFrame(frame);
  },[opening,loaded,ink]);
  const maskId=uid+'ink';
  return <>
    {opening&&<svg aria-hidden="true" onAnimationEnd={e=>{if(e.animationName==='ih-dry')setOpening(false)}} className={'ih-paint '+(ready?'is-ready':'')}
        viewBox="0 0 1536 1024" preserveAspectRatio="xMidYMid slice">
      <defs>
        {ink!=='skip'&&<mask id={maskId} maskUnits="userSpaceOnUse" x="355" y="76" width="805" height="264">
          <rect x="355" y="76" width="805" height="264" fill="white"/>
          {strokes.map((glyph,i)=>glyph.split(' M').map((d,j)=><path key={d} className="ih-ink" d={j?'M'+d:d} pathLength="1" stroke="black"
            strokeWidth="74" strokeLinecap="round" strokeLinejoin="round" fill="none"
            style={{animationDelay:(.69+i*.315+j*.048)+'s'}}/>))}
        </mask>}
      </defs>
      {ink!=='skip'&&<image width="1536" height="1024" href={bareLake} mask={'url(#'+maskId+')'}
        onLoad={()=>setInk('ready')} onError={()=>setInk('skip')}/>}
      <g className="ih-trail" fill="none" strokeLinecap="round">
        <path d="M509 449Q343 368 451 213Q506 125 613 204T789 200T945 200Q1014 244 1132 290" pathLength="1" stroke="#ffc044" strokeWidth="11"/>
        <path d="M509 449Q343 368 451 213Q506 125 613 204T789 200T945 200Q1014 244 1132 290" pathLength="1" stroke="#fffce0" strokeWidth="4"/>
      </g>
    </svg>}
    <svg aria-hidden="true" className="ih-air" viewBox="0 0 1536 1024" preserveAspectRatio="xMidYMid slice">
      {loaded&&<>
        {!opening&&<LakeBreeze uid={uid}/>}
        <g onAnimationEnd={e=>{if(e.animationName==='pg-lean')setFinished(gesture)}}>
          <PandaGuide src={src} uid={uid+'panda-'} writing={writing}/>
        </g>
      </>}
      {!opening&&glints.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
        <path className="ih-glint" style={{animationDelay:-i*.57+'s'}} fill="#fff8ce" d="M0-19Q1-2 12 0Q1 2 0 19Q-1 2-12 0Q-1-2 0-19"/>
      </g>)}
    </svg>
  </>;
}
