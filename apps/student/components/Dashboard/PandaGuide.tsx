import React from 'react';
import './pandaGuide.css';

// 与封面共用 1536 × 1024 坐标。每一段从原画取色，关节的重叠区藏在领口和袖口下。
const pieces={
  capBack:'M123 507L163 419L289 401L310 454L324 485L174 526Z',
  earBack:'M317 472L330 441L396 437L395 499L433 530L435 580L403 618L344 631Z',
  cheekBack:'M150 519L192 498L278 629L234 654L198 680L186 653L147 608L165 559Z',
  lake:'M366 612L440 561L586 513L592 531L553 582L494 598L474 626Q480 698 438 737L412 744L395 737L392 673Z',
  head:`M128 505L156 444Q161 430 178 428L256 411Q279 405 294 447Q311 447 321 469
    C341 449 354 444 374 446Q394 458 391 502L401 503L394 506L409 524L433 521L410 527
    L437 536L416 535L428 548L424 568L421 562Q421 589 387 611L362 624L345 634L323 631
    Q282 644 242 649L216 651L222 647L201 646L207 643L187 640L191 637L174 633L183 631
    L165 621L174 621L154 606L161 606Q167 596 168 570Q145 547 150 520L160 510Z`,
  coat:'M184 741Q188 677 251 641L355 604Q399 653 395 704L355 721L292 729Q251 780 209 775Q189 772 184 741Z',
  sleeve:'M350 626Q404 608 437 587L451 601L465 616C476 659 462 705 437 725Q415 747 400 732L381 699L361 665Z',
  paw:'M433 611Q432 594 443 587Q457 560 480 573L502 562Q503 556 516 554C535 524 568 538 584 523Q565 582 523 573L507 579L489 588Q488 611 463 620L444 640Z'
};

function Eyes({uid}:{uid:string}){
  return <>
    <defs>
      <radialGradient id={uid+'iris'} cx=".5" cy=".26" r=".74">
        <stop stopColor="#1a1013"/><stop offset=".72" stopColor="#422021"/><stop offset="1" stopColor="#b45621"/>
      </radialGradient>
      <g id={uid+'eye'}>
        <ellipse cy="1" rx="17" ry="18.5" fill="#51251b"/>
        <ellipse cy="2" rx="16" ry="16.5" fill="#fff3db"/>
        <g className="pg-gaze">
          <ellipse rx="14.5" ry="17.5" fill={'url(#'+uid+'iris)'} stroke="#351610" strokeWidth="1.5"/>
          <ellipse cy="-2" rx="10" ry="12.5" fill="#1b1014"/>
          <circle cx="5" cy="-8" r="5" fill="#fffef5"/>
          <circle cx="-6" cy="5" r="2.4" fill="#ffdfa8"/>
          <path d="M-7 12Q0 15 8 10Q1 17 -7 12" fill="#ffb246"/>
        </g>
      </g>
    </defs>
    <g transform="translate(292 557) rotate(-17)">
      <g className="pg-lids"><use href={'#'+uid+'eye'}/></g>
    </g>
    <g transform="translate(365 532) rotate(-17) scale(.78 .86)">
      <g className="pg-lids"><use href={'#'+uid+'eye'}/></g>
    </g>
    {/* 笑起来时露出原画的舌尖，安静注视时下颌微收。 */}
    <g className="pg-smile">
      <path d="M317 575Q337 575 346 561Q352 567 363 564L365 583Q362 614 340 610Q322 606 317 575" fill={'url(#'+uid+'muzzle)'}/>
      <path d="M313 572Q338 577 346 561Q352 567 362 562Q360 588 344 591Q330 593 313 572" fill="#692219"/>
      <path d="M328 584Q344 572 355 584Q345 597 328 584" fill="#fa9072"/>
      <path d="M354 565L358 564Q357 574 354 565" fill="#fffde7"/>
    </g>
  </>;
}

export const PandaGuide=React.memo(function PandaGuide({src,uid,writing}:{src:string;uid:string;writing:boolean}){
  const part=(name:keyof typeof pieces,dx=0,dy=0)=>
    <g clipPath={'url(#'+uid+name+')'}><use href={'#'+uid+'art'} x={dx} y={dy}/></g>;
  return <g className={writing?'pg-writing':undefined}>
    <defs>
      <image id={uid+'art'} href={src} width="1536" height="1024"/>
      {Object.entries(pieces).map(([name,d])=><clipPath key={name} id={uid+name}><path d={d}/></clipPath>)}
      <linearGradient id={uid+'muzzle'} x2=".2" y2="1">
        <stop stopColor="#fff4e1"/><stop offset=".8" stopColor="#ffe9cc"/><stop offset="1" stopColor="#f5d6af"/>
      </linearGradient>
      <linearGradient id={uid+'fold'}>
        <stop stopColor="#164b36"/><stop offset=".7" stopColor="#51954e"/><stop offset="1" stopColor="#9ec67b"/>
      </linearGradient>
    </defs>
    {/* 在帽顶、脸侧和抬笔后露出的位置补邻近的远岸和水面。 */}
    {part('capBack',0,36)}
    {part('earBack',-310)}
    {part('cheekBack',-466)}
    {part('lake',-248)}
    <path fill={'url(#'+uid+'fold)'} d="M245 633L347 595L389 635L394 692L348 661L238 662Z"/>
    <g className="pg-breath">
      <g className="pg-weight">
        <g className="pg-shoulder">
          <path fill={'url(#'+uid+'fold)'} d="M347 638L397 620Q395 685 412 735Q369 716 347 678Z"/>
          {part('sleeve')}
          <g className="pg-wrist">
            {part('paw')}
            <path className="pg-tip" fill="#fff4b4" d="M583 499Q585 521 607 524Q585 526 583 549Q581 526 559 524Q581 521 583 499"/>
          </g>
        </g>
        {part('coat')}
        <g className="pg-nod">
          <g className="pg-look">
            {part('head')}
            <Eyes uid={uid}/>
          </g>
        </g>
      </g>
    </g>
  </g>;
});
