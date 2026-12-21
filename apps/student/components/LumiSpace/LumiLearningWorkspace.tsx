import React, { useRef } from 'react';
import { UniversalQuizView, normalizeQuizSubmitPayload, type QuizViewDraft, type UniversalQuizQuestion } from '../Quiz/UniversalQuizView';
import { VideoLesson } from '../Learning/VideoLesson';
import { gradeLearningDemo, type LearningVideo, type LearningVideoVisit } from '../../services/lumiLearningQueryDemo';
import type { LumiDemoPracticeOutcome } from './LumiLearningQueryCard';

export type LumiLearningSelection =
  | { kind: 'practice'; id: string; questions: UniversalQuizQuestion[]; review?: LumiDemoPracticeOutcome }
  | { kind: 'video'; id: string; conversationId: string; video: LearningVideo; resume: boolean };

interface Props {
  selection: LumiLearningSelection | null;
  onClose: () => void;
  onFinish: (outcome: LumiDemoPracticeOutcome) => void;
  onVideoReturn: (visit: LearningVideoVisit) => void;
  onVideoPractice: (visit: LearningVideoVisit) => void;
}

export const LumiLearningWorkspace: React.FC<Props> = ({ selection, onClose, onFinish, onVideoReturn, onVideoPractice }) => {
  const drafts = useRef<Record<string, QuizViewDraft>>({});
  const videoPositions = useRef<Record<string, number>>({});
  const videoStarts = useRef<Record<string, number>>({});
  if (!selection) return null;
  const videoKey = selection.kind === 'video' ? `${selection.conversationId}:${selection.video.id}` : '';
  const initialSeconds = selection.kind === 'video' && selection.resume ? (videoPositions.current[videoKey] ?? 80) : 0;
  if (selection.kind === 'video' && videoStarts.current[selection.id] === undefined) videoStarts.current[selection.id] = initialSeconds;
  const reportVideoVisit = (): LearningVideoVisit => {
    if (selection.kind !== 'video') throw new Error('Video selection required');
    const positionSeconds = videoPositions.current[videoKey] ?? videoStarts.current[selection.id];
    return { id: selection.id, video: selection.video, positionSeconds, advanced: positionSeconds > videoStarts.current[selection.id] };
  };
  return <div className="absolute inset-0 z-[160] bg-white text-slate-800" role="dialog" aria-modal="true" aria-label={selection.kind === 'video' ? '视频观看演示' : selection.review ? '本次作答回看' : '题库练习演示'} data-testid="learning-query-workspace">
    <span className="pointer-events-none absolute left-16 top-1 z-[200] rounded-b-lg bg-slate-100/95 px-2 py-0.5 text-xs text-slate-500">{selection.kind === 'video' ? '播放交互示例，非优学派原片' : '示例练习，不写入正式学情'}</span>
    {selection.kind === 'practice' ? <UniversalQuizView
      key={`${selection.id}-${selection.review ? 'review' : 'practice'}`}
      mode={selection.review ? 'analysis' : 'practice'}
      questions={selection.questions}
      allowSimilarPractice={false}
      readOnlyReview
      initialDraft={drafts.current[selection.id]}
      onDraftChange={selection.review ? undefined : draft => { drafts.current[selection.id] = draft; }}
      sessionReview={selection.review ? Object.fromEntries(gradeLearningDemo(selection.questions, selection.review.answers).map(item => [item.question.id, { isCorrect: item.correct === true, userAnswer: item.answer as string | undefined }])) : undefined}
      onClose={onClose}
      onSubmit={raw => {
        const payload = normalizeQuizSubmitPayload(raw);
        const results = gradeLearningDemo(selection.questions, payload.answers);
        delete drafts.current[selection.id];
        onFinish({ id: `${selection.id}-${Date.now()}`, questions: selection.questions, answers: payload.answers, correct: results.filter(item => item.correct === true).length, attempted: results.filter(item => item.correct !== null).length, total: results.length });
      }}
    /> : <VideoLesson
      key={selection.id}
      preview={{ title: selection.video.title, initialSeconds: initialSeconds, onProgress: seconds => { videoPositions.current[videoKey] = seconds; } }}
      onExit={() => onVideoReturn(reportVideoVisit())}
      onComplete={() => onVideoPractice(reportVideoVisit())}
    />}
  </div>;
};
