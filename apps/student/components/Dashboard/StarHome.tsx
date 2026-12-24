import React, { useEffect, useState } from 'react';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import homeTileEarth from '@/assets/home-tile-earth.jpg';
import homeTileNebula from '@/assets/home-tile-nebula.jpg';
import homeTileEarthrise from '@/assets/home-tile-earthrise.jpg';
import { HomeToolIcon, type HomeTool } from './HomeToolIcon';
import './starHome.css';
const HORIZON_CAROUSEL_SLIDES = [
  { title: '从太空看地球的夜晚', image: homeTileEarth },
  { title: '银河深处：我们从哪里来', image: homeTileNebula },
  { title: '晨昏线上：地球的日出时刻', image: homeTileEarthrise },
];

function DiscoveryCard({ locked, onOpen }: { locked: boolean; onOpen: () => void }) {
  const [slide, setSlide] = useState(0);
  const current = HORIZON_CAROUSEL_SLIDES[slide];

  useEffect(() => {
    if (locked) return;
    const timer = window.setTimeout(() => setSlide((slide + 1) % HORIZON_CAROUSEL_SLIDES.length), 4000);
    return () => window.clearTimeout(timer);
  }, [slide, locked]);

  return (
    <section className="star-discovery">
      <button type="button" onClick={onOpen} aria-label={`万象视界，${current.title}`}>
        <img key={current.image} src={current.image} alt="" />
        <strong>万象视界</strong>
        <span>{current.title}</span>
        <ArrowRight aria-hidden="true" />
      </button>
      <div className="star-pager">
        {HORIZON_CAROUSEL_SLIDES.map(({ title }, index) => (
          <button type="button" key={title} aria-label={title} aria-current={index === slide}
            onClick={() => setSlide(index)} disabled={locked} />
        ))}
      </div>
    </section>
  );
}

const tileActions = {
  homework: '批改作业', tutor: '拍照讲题', knowledge: '去突破', practice: '开始练习',
};

interface TileProps {
  kind: keyof typeof tileActions;
  title: string;
  subtitle?: string;
  onClick: () => void;
}

function Tile({ kind, title, subtitle, onClick }: TileProps) {

  const action = tileActions[kind];
  return (
    <button type="button" className={`star-tile star-${kind}`} onClick={onClick} aria-label={title}>
      <strong>{title}</strong>
      {subtitle && <span>{subtitle}</span>}
      <span className="desk-action">{action}<ArrowRight size={11} strokeWidth={2.6} aria-hidden="true" /></span>
    </button>
  );
}

interface StarHomeProps {
  showMore: boolean;
  junior: boolean;
  locked: boolean;
  onDiscovery: () => void;
  onHomework: () => void;
  onTutor: () => void;
  onKnowledge: () => void;
  onPractice: () => void;
  onSync: () => void;
  onEssay: () => void;
  onSpeaking: () => void;
  onIdioms: () => void;
  onPrepareIdioms: () => void;
  onSpeedMath: () => void;
  onEncyclopedia: () => void;
  onMore: () => void;
}

export function StarHome(props: StarHomeProps) {
  const tools: { title: HomeTool; open: () => void }[] = [
    { title: '同步课堂', open: props.onSync },
    { title: '作文批改', open: props.onEssay },
    { title: '口语对练', open: props.onSpeaking },
    { title: '成语闯关', open: props.onIdioms },
    { title: '百问百科', open: props.onEncyclopedia },
    { title: '速算闯关', open: props.onSpeedMath },
  ];
  return (
    <main className="learning-desk">
      <DiscoveryCard locked={props.locked} onOpen={props.onDiscovery} />
      <Tile kind="homework" title="智阅作业" subtitle="拍照批改，查看解析" onClick={props.onHomework} />
      <Tile kind="tutor" title="灵镜讲题" subtitle="拍照提问，分步讲解" onClick={props.onTutor} />
      <Tile kind="knowledge" title="知识雷达" subtitle="扫描薄弱知识点，定向补齐" onClick={props.onKnowledge} />
      <Tile kind="practice" title={props.junior ? '精准练习' : '一课一练'}
        subtitle={props.junior ? '多维选练，精准匹配' : '随堂巩固，课时专练'} onClick={props.onPractice} />
      <div className="star-tools">
        {tools.map(({ title, open }) => (
          <button type="button" key={title} onClick={open}
            title={title === '口语对练' ? 'AI情景对话，实时纠音' : undefined}
            onPointerEnter={title==='成语闯关'?props.onPrepareIdioms:undefined}
            onFocus={title==='成语闯关'?props.onPrepareIdioms:undefined}>
            <HomeToolIcon title={title} />
            {title}
          </button>
        ))}
        {props.showMore && (
          <button type="button" className="star-more" onClick={props.onMore}>
            <LayoutGrid size={34} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            更多应用
          </button>
        )}
      </div>
    </main>
  );
}
