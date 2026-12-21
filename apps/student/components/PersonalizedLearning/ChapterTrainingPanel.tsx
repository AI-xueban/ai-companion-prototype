import React, { useId, useState, useRef, useEffect } from 'react';
import { Video, PlayCircle, NotebookPen, ChevronRight, Target, Layers, Rocket, ListVideo, ChevronDown, Maximize } from 'lucide-react';
import { knowledgePracticeLevels, type QuestionCounts } from '../../data/knowledgePracticeConfig';
import type { KnowledgeVideo } from '../../data/bookKnowledgeResources';
import { getKnowledgeVideoEntry, getKnowledgeVideoWatch } from './knowledgeVideoProgress';
import knowledgeVideoCover from '../../assets/knowledge-video-point-line-plane-solid-demo.jpg';
import { getRecommendedStagePractice, readBookPointProgress } from '../../services/bookKnowledgeProgress';

export const chapterTrainingId = (chapterId: string, difficulty: string) => `chapter-training:${encodeURIComponent(chapterId)}:${difficulty}`;
const options = [
  { name: '基础', label: '专项攻克', caption: '理解概念，掌握基础方法', icon: Target },
  { name: '进阶', label: '巩固强化', caption: '巩固方法，提升综合应用', icon: Layers },
  { name: '拓展', label: '挑战高阶', caption: '复杂推理，挑战迁移应用', icon: Rocket },
] as const;
export type TextTrainingDifficulty = typeof options[number]['name'];
export const pointTrainingLabels: Record<TextTrainingDifficulty, string> = { 基础: '专项攻克', 进阶: '巩固强化', 拓展: '挑战高阶' };

export function ChapterTrainingPanel({ context, chapterId, knowledgeTitle, videos, questionCounts, onVideo, onTraining, player, playingTitle }: { context: string; chapterId: string; knowledgeTitle: string; subject: string; videos: KnowledgeVideo[]; questionCounts?: QuestionCounts; player?: React.ReactNode; playingTitle?: string; onVideo: (video?: KnowledgeVideo, fullscreen?: boolean) => void; onTraining: (difficulty: TextTrainingDifficulty) => void }) {
  const coverId = useId();
  const available = options.filter(option => knowledgePracticeLevels(option.name, questionCounts).length > 0);
  const preferred = getRecommendedStagePractice(readBookPointProgress(context, chapterId));
  const recommendedDifficulty = available.find(option => option.name === preferred)?.name ?? available.at(-1)?.name;
  const { videos: uniqueVideos, video, watch, hasHistory } = getKnowledgeVideoEntry(context, chapterId, videos);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const playlistAnchor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!playlistOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!playlistAnchor.current?.contains(event.target as Node)) setPlaylistOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setPlaylistOpen(false); };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape); };
  }, [playlistOpen]);
  return <div className={`bkl-text-modules bkl-learning-modules${uniqueVideos.length ? '' : ' bkl-practice-only'}`}>
    {uniqueVideos.length > 0 && <section className="bkl-text-video-module" aria-label="知识精讲">
      <div className="bkl-video-module-heading" ref={playlistAnchor}><h2><Video size={19} />{playingTitle ?? video?.title ?? knowledgeTitle}</h2>{uniqueVideos.length > 0 && <button type="button" className="bkl-video-study-count bkl-playlist-button" aria-expanded={playlistOpen} onClick={() => setPlaylistOpen(!playlistOpen)}><ListVideo size={16} aria-hidden="true" />播放列表<ChevronDown size={14} aria-hidden="true" /></button>}<div className="bkl-video-list-dropdown" role="region" aria-label="视频列表" hidden={!playlistOpen}>
          <div className="bkl-video-list-items">{uniqueVideos.map((item, index) => {
            const watch = getKnowledgeVideoWatch(context, chapterId, item, index);
            const status = watch.status === '已学完' ? '已学完' : watch.ratio > 0 ? '学习中' : '未学习';
            return <button type="button" key={item.id} className="bkl-video-list-item" onClick={() => { setPlaylistOpen(false); onVideo(item); }}><span>{item.title}</span><small className={status === '已学完' ? 'is-done' : status === '未学习' ? '' : 'is-learning'}>{status}</small></button>;
          })}</div>
      </div></div>
      <div className="bkl-video-window">{player ?? <><button type="button" disabled={!uniqueVideos.length} className="bkl-video-entry" aria-label={`播放${video?.title ?? knowledgeTitle}`} onClick={() => onVideo()}>
        <span className="bkl-video-first-frame">
          {video && <svg className="bkl-video-demo-cover" viewBox="0 33 1800 1013" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${knowledgeTitle}视频演示封面`}>
            <defs>
              <image id={`${coverId}-image`} href={knowledgeVideoCover} width="1800" height="1080" />
              <clipPath id={`${coverId}-title`}><rect x="386" y="304" width="670" height="109" rx="10" /></clipPath>
              <filter id={`${coverId}-blur`}><feGaussianBlur stdDeviation="28" /></filter>
            </defs>
            <use href={`#${coverId}-image`} />
            <g clipPath={`url(#${coverId}-title)`}>
              <use href={`#${coverId}-image`} filter={`url(#${coverId}-blur)`} />
            </g>
          </svg>}
          {hasHistory && <span className="bkl-video-resume-progress"><span role="progressbar" aria-label="视频观看进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={watch.ratio}><i style={{ width: `${watch.ratio}%` }} /></span><small>{watch.status === '已学完' ? '已看完' : `已观看 ${watch.ratio}%`}</small></span>}
        </span>
        <span className="bkl-inline-play"><PlayCircle size={54} aria-hidden="true" /></span>
      </button><button type="button" className="bkl-cover-fullscreen" aria-label="全屏观看" title="全屏观看" onClick={() => onVideo(video, true)}><Maximize size={20} aria-hidden="true" /></button></>}</div>
    </section>}
    <section className="bkl-chapter-training" aria-label="阶段练习"><h2><NotebookPen size={19} />阶段练习</h2>
      <div className="bkl-practice-options">{available.map(option => {
        const index = options.indexOf(option);
        const Icon = option.icon;
        const recommended = option.name === recommendedDifficulty;
        return <button type="button" key={option.name} className={`bkl-practice-option bkl-training-level-${index}${recommended ? ' is-recommended' : ''}`} aria-label={`${option.label}${recommended ? '，推荐学习' : ''}`} onClick={() => onTraining(option.name)}>
          {recommended && <span className="bkl-practice-recommend">推荐学习</span>}
          <span className="bkl-practice-icon" aria-hidden="true"><Icon size={27} /></span>
          <span className="bkl-practice-copy"><strong>{option.label}</strong><small>{option.caption}</small></span>
          {uniqueVideos.length > 0 && <ChevronRight size={18} aria-hidden="true" />}
        </button>;
      })}</div>
    </section>
  </div>;
}
