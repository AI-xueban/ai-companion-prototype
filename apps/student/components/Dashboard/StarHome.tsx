import React, { useEffect, useState } from 'react';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import homeTileEarth from '@/assets/home-tile-earth.jpg';
import homeTileNebula from '@/assets/home-tile-nebula.jpg';
import homeTileEarthrise from '@/assets/home-tile-earthrise.jpg';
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

type TileKind = 'homework' | 'tutor' | 'sync' | 'knowledge' | 'practice' | 'essay' | 'speaking' | 'more';
const tileActions: Partial<Record<TileKind, string>> = {
  homework: '批改作业', tutor: '拍照讲题', knowledge: '去突破', speaking: '去对练', practice: '开始练习',
};

interface TileProps {
  kind: TileKind;
  title: string;
  subtitle?: string;
  onClick: () => void;
}

function Tile({ kind, title, subtitle, onClick }: TileProps) {

  const action = tileActions[kind];
  return (
    <button type="button" className={`star-tile star-${kind}`} onClick={onClick} aria-label={title}>
      {kind === 'more' && <LayoutGrid size={34} fill="currentColor" strokeWidth={0} aria-hidden="true" />}
      <strong>{title}</strong>
      {subtitle && <span>{subtitle}</span>}
      {kind !== 'more' && <span className="desk-action">{action}<ArrowRight size={11} strokeWidth={2.6} aria-hidden="true" /></span>}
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
  onMore: () => void;
}

export function StarHome(props: StarHomeProps) {
  return (
    <main className="learning-desk">
      <DiscoveryCard locked={props.locked} onOpen={props.onDiscovery} />
      <Tile kind="homework" title="智阅作业" subtitle="拍照批改，查看解析" onClick={props.onHomework} />
      <Tile kind="tutor" title="灵镜讲题" subtitle="拍照提问，分步讲解" onClick={props.onTutor} />
      <Tile kind="knowledge" title="知识雷达" subtitle="扫描薄弱知识点，定向补齐" onClick={props.onKnowledge} />
      <Tile kind="practice" title={props.junior ? '精准练习' : '一课一练'}
        subtitle={props.junior ? '多维选练，精准匹配' : '随堂巩固，课时专练'} onClick={props.onPractice} />
      <div className="star-tools">
        <Tile kind="sync" title="同步课堂" subtitle="按教材章节学习" onClick={props.onSync} />
        <Tile kind="essay" title="作文批改" subtitle="中英文写作指导" onClick={props.onEssay} />
        <Tile kind="speaking" title="口语对练" subtitle="AI情景对话，实时纠音" onClick={props.onSpeaking} />
        {props.showMore && <Tile kind="more" title="更多应用" onClick={props.onMore} />}
      </div>
    </main>
  );
}
