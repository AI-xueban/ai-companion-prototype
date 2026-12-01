import React, { useId } from 'react';
import { Video, PlayCircle, NotebookPen, ChevronRight, Target, Layers, Rocket } from 'lucide-react';
import type { KnowledgeVideo } from '../../data/bookKnowledgeResources';
import { getKnowledgeVideoEntry } from './knowledgeVideoProgress';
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

export function ChapterTrainingPanel({ context, chapterId, knowledgeTitle, videos, onVideo, onTraining }: { context: string; chapterId: string; knowledgeTitle: string; subject: string; videos: KnowledgeVideo[]; onVideo: () => void; onTraining: (difficulty: TextTrainingDifficulty) => void }) {
  const coverId = useId();
  const recommendedDifficulty = getRecommendedStagePractice(readBookPointProgress(context, chapterId));
  const { videos: uniqueVideos, video, watch, hasHistory, watchedCount } = getKnowledgeVideoEntry(context, chapterId, videos);
  const videoAction = hasHistory ? '继续学习' : '开始学习';
  return <div className="bkl-text-modules bkl-learning-modules">
    <section className="bkl-text-video-module" aria-label="知识精讲">
      <div className="bkl-video-module-heading"><h2><Video size={19} />知识精讲</h2><span className="bkl-video-study-count" aria-live="polite">已学习 <strong>{watchedCount}/{uniqueVideos.length}</strong></span></div>
      <button type="button" disabled={!uniqueVideos.length} className="bkl-video-entry" aria-label={`${videoAction}当前知识精讲，直接播放，已学习${watchedCount}/${uniqueVideos.length}`} onClick={onVideo}>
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
        <span className="bkl-video-entry-footer">
          <span className="bkl-video-current-title"><PlayCircle size={22} aria-hidden="true" /><strong>{video?.title ?? '暂无视频'}</strong></span>
          <span className="bkl-video-entry-caption"><span>{uniqueVideos.length ? videoAction : '暂无视频'}</span><ChevronRight size={18} /></span>
        </span>
      </button>
    </section>
    <section className="bkl-chapter-training" aria-label="阶段练习"><h2><NotebookPen size={19} />阶段练习</h2>
      <div className="bkl-practice-options">{options.map((option, index) => {
        const Icon = option.icon;
        const recommended = option.name === recommendedDifficulty;
        return <button type="button" key={option.name} className={`bkl-practice-option bkl-training-level-${index}${recommended ? ' is-recommended' : ''}`} aria-label={`${option.label}${recommended ? '，推荐学习' : ''}`} onClick={() => onTraining(option.name)}>
          {recommended && <span className="bkl-practice-recommend">推荐学习</span>}
          <span className="bkl-practice-icon" aria-hidden="true"><Icon size={27} /></span>
          <span className="bkl-practice-copy"><strong>{option.label}</strong><small>{option.caption}</small></span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>;
      })}</div>
    </section>
  </div>;
}
