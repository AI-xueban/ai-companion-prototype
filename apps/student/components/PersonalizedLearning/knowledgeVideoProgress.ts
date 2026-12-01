import { describeWatchStatus, loadSyncLessonProgress, makeSectionVideoProgressId } from '../../services/syncMicroLessonProgress';
import { readBookPointProgress } from '../../services/bookKnowledgeProgress';

export const knowledgeVideoProgressId = (textId: string, videoId: string) => `knowledge-video:${encodeURIComponent(textId)}:${encodeURIComponent(videoId)}`;
export const knowledgeVideoItemId = (context: string, videoId: string) => `knowledge:${context}:${videoId}`;

export function getKnowledgeVideoWatch(context: string, textId: string, video: { id: string; durationSec: number }, index: number) {
  const saved = loadSyncLessonProgress(makeSectionVideoProgressId(knowledgeVideoItemId(context, video.id), index));
  if (!saved && readBookPointProgress(context, knowledgeVideoProgressId(textId, video.id)).watched) {
    return { status: '已学完', tone: 'done' as const, ratio: 100, updatedAt: 0 };
  }
  return { ...describeWatchStatus(saved, video.durationSec), updatedAt: Number.isFinite(saved?.updatedAt) ? saved!.updatedAt : 0 };
}

/** The displayed video and playback entry must select the same most recently watched video. */
export function getKnowledgeVideoEntry<T extends { id: string; durationSec: number }>(context: string, textId: string, source: T[]) {
  const videos = [...new Map(source.map(video => [video.id, video])).values()];
  const watches = videos.map((video, index) => getKnowledgeVideoWatch(context, textId, video, index));
  let index = 0;
  let hasHistory = false;
  watches.forEach((watch, candidate) => {
    if (watch.ratio > 0 && (!hasHistory || watch.updatedAt > watches[index].updatedAt)) {
      index = candidate;
      hasHistory = true;
    }
  });
  return { videos, video: videos[index], watch: watches[index], hasHistory, watchedCount: watches.filter(watch => watch.status === '已学完').length };
}
