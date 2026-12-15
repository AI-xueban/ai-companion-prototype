import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Task } from '../../types';
import { isKgScopeMicroLessonTask, isSectionPracticeTask, SECTION_PRACTICE_DIFFICULTY, SECTION_PRACTICE_QUESTION_COUNT } from '../../utils/kgMicroLesson';
import { UniversalQuizView, UniversalQuizQuestion, normalizeQuizSubmitPayload } from './UniversalQuizView';
import { UniversalQuizResult, QuizSessionResult, enrichQuizResultWithPracticeStates } from './UniversalQuizResult';
import { getQuestionsBySubject, allQuestions } from '../../data/questionBank';
import { pickUnseenQuestions, markQuestionsPracticed, getPracticedQuestionIds } from '../../services/practicedQuestionStore';
import { markSyncPracticeDone, markSyncPracticeStarted } from '../../services/syncProgressStore';
import { grantQuizSessionReward, grantTaskCompleteReward, mergeRewardResults } from '../../services/rewardService';
import { RewardGrantResult } from '../../types/reward';
import { UserStats } from '../../types';
import { isExpeditionNodeId } from '../PersonalizedLearning/expeditionMapNodes';
import type { LearningExitReason } from '../../types/learningReturn';
import { resolveQuestionCorrectness } from '../../utils/manualGrade';
import type { PracticeCoverageSnapshot } from '../../services/questionStock';
import { PracticeShortageDialog } from '../SubjectMap/PracticeShortageDialog';
import { KG_SCOPE_SELF_TEST, KG_SCOPE_UNIT_TEST } from '../../utils/kgMicroLesson';
import { PRACTICE_DIFFICULTIES } from '../../data/juniorSyncAssessment';

interface QuizPageProps {
  onSessionResult?: (result: QuizSessionResult) => void;
  onExit: (reason?: LearningExitReason) => void;
  onResultExit?: () => void;
  onReview?: () => void;
  task?: Task | null;
  overrideQuestions?: UniversalQuizQuestion[];
  onStartRemedial?: (qs: UniversalQuizQuestion[]) => void;
  onRewardGranted?: (result: RewardGrantResult) => void;
  onTaskComplete?: (task: Task) => void;
  todayTaskIds?: string[];
  isDailyConquer?: boolean;
  userStats?: UserStats;
}

export const QuizPage: React.FC<QuizPageProps> = ({
  onSessionResult,
  onExit,
  onResultExit,
  onReview,
  task,
  overrideQuestions,
  onStartRemedial,
  onRewardGranted,
  onTaskComplete,
  todayTaskIds,
  isDailyConquer = false,
  userStats,
}) => {
  const isBossLevel = task?.levelType === 'boss';
  const isChapterMiniQuiz = isKgScopeMicroLessonTask(task);
  const isSectionPractice = isSectionPracticeTask(task);
  const [questions, setQuestions] = useState<UniversalQuizQuestion[]>([]);
  const submittedRef = useRef(false);
  const [showResult, setShowResult] = useState(false);
  const [resultData, setResultData] = useState<QuizSessionResult | null>(null);
  const coverage = task?.practiceRequest?.coverage as PracticeCoverageSnapshot | undefined;
  const isTextbookPractice = task?.aiReasoning === KG_SCOPE_SELF_TEST || task?.aiReasoning === KG_SCOPE_UNIT_TEST;
  const [questionsReady, setQuestionsReady] = useState(false);
  const [candidateCount, setCandidateCount] = useState(0);
  const [acceptedShortage, setAcceptedShortage] = useState(false);

  // Load Data
  useEffect(() => {
    setQuestionsReady(false);
    setAcceptedShortage(false);
    if (overrideQuestions?.length) {
      setQuestions(overrideQuestions);
      return;
    }
    let rawQuestions: any[] = [];

    if (task?.subject) {
      const subject =
        task.subject === '语文'
          ? 'chinese'
          : task.subject === '数学'
            ? 'math'
            : 'english';
      rawQuestions = getQuestionsBySubject(subject);
    } else {
      // 没有任务时取前 6 道题兜底
      rawQuestions = allQuestions.slice(0, 6);
    }

    const adaptedQuestions: UniversalQuizQuestion[] = rawQuestions.map((q) => ({
      id: q.id,
      type: q.type,
      content: {
        stem: q.content.stem,
        stemImages: q.content.stemImages,
        htmlStem: q.content.htmlStem,
        htmlExplanation: q.content.htmlExplanation,
        options: q.content.options,
        audioUrl: q.content.audioUrl,
        transcript: q.content.transcript,
        examRules: q.content.examRules,
        subQuestions: q.content.subQuestions,
      },
      result: q.result,
      tags: q.tags,
      difficulty: q.difficulty,
      category: q.category,
      knowledgePoints: q.knowledgePoints,
      subject: q.subject,
    }));

    const requestedCount = isSectionPractice
      ? (task?.questionCount ?? SECTION_PRACTICE_QUESTION_COUNT)
      : task?.questionCount;
    const targetDifficulty = isSectionPractice
      ? (task?.practiceDifficulty ?? SECTION_PRACTICE_DIFFICULTY)
      : task?.practiceDifficulty;
    let pool = adaptedQuestions;
    if (targetDifficulty) {
      const matched = pool.filter((q) => q.difficulty === targetDifficulty);
      const nearby = pool
        .filter((q) => q.difficulty !== targetDifficulty)
        .sort((a, b) => Math.abs((a.difficulty || 3) - targetDifficulty) - Math.abs((b.difficulty || 3) - targetDifficulty));
      pool = isTextbookPractice ? matched : matched.length ? [...matched, ...nearby] : nearby;
    }

    if (isChapterMiniQuiz || isSectionPractice) {
      setQuestions(pickUnseenQuestions(pool, requestedCount ?? 5));
      return;
    }
    if (requestedCount) {
      const repeatExplicitly = isTextbookPractice && task?.practiceRequest?.allowPracticed === true;
      if (repeatExplicitly) { const seen = getPracticedQuestionIds(); pool = pool.filter(question => seen.has(question.id)); }
      const selected = pickUnseenQuestions(pool, requestedCount, isTextbookPractice ? { allowRepeat: repeatExplicitly } : undefined);
      setCandidateCount(pool.length);
      const request = task?.practiceRequest && {
        ...task.practiceRequest,
        requestId: crypto.randomUUID?.() ?? `pick-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        sessionId: task.id,
        returnedQuestionIds: selected.map((question) => question.id),
        requestedQuestionCount: requestedCount,
        questionCount: selected.length,
      };
      setQuestions(request ? selected.map((question, index) => ({
        ...question, practiceRequest: { ...request, questionPosition: index + 1 },
      })) : selected);
      setQuestionsReady(true);
      return;
    }
    setQuestions(pickUnseenQuestions(pool, pool.length));
  }, [task, overrideQuestions, isChapterMiniQuiz, isSectionPractice, isTextbookPractice]);

  const quizSetId = useMemo(
    () => task?.id ?? `set_${questions.map((q) => q.id).join('_')}`,
    [task?.id, questions],
  );

  const normalizeAnswer = (val: any): string => {
      if (Array.isArray(val)) {
          return val
            .map((v) => (v ?? '').toString().trim())
            .filter(Boolean)
            .sort()
            .join('|');
      }
      return (val ?? '').toString().trim();
  };

  const formatDisplayAnswer = (val: any): string => {
      if (Array.isArray(val)) {
          return val.map((v) => (v ?? '').toString().trim()).filter(Boolean).join(', ');
      }
      return (val ?? '').toString();
  };

  const handleQuizSubmit = (payload: any) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const { answers: userAnswers, questionTimesSec, totalTimeSec, paperSelfGrades, paperDraftSnapshots } = normalizeQuizSubmitPayload(payload);
      // 1. Process answers to detailed result format
      const processedQuestions = questions.map((q, index) => {
          const userAnsRaw = userAnswers[q.id];
          const correctValRaw = q.result?.correctAnswer;

          const isCorrect = q.content.manualGradeBlankIndex !== undefined
            ? resolveQuestionCorrectness(q.content.manualGradeBlankIndex, correctValRaw, userAnsRaw, paperSelfGrades?.[q.id])
            : userAnsRaw !== undefined && userAnsRaw !== null && correctValRaw !== undefined && correctValRaw !== null && normalizeAnswer(userAnsRaw) !== '' && normalizeAnswer(userAnsRaw) === normalizeAnswer(correctValRaw);

          return {
              questionId: q.id,
              question: q.practiceRequest ? q : undefined,
              index: index + 1,
              isCorrect,
              timeSpentSec: Math.round(questionTimesSec?.[q.id] ?? 0),
              difficulty: q.difficulty || 3,
              stemSummary: q.content.stem,
              correctAnswer: formatDisplayAnswer(correctValRaw),
              userAnswer: formatDisplayAnswer(userAnsRaw),
              subject: (q.subject || task?.subject || 'math') as any,
              knowledgePoint: q.knowledgePoints?.[0] || q.tags?.[0] || '综合',
              // Extra fields for richer result view
              questionType: q.type,
              options: q.content.options,
              explanation: q.result?.explanation,
              knowledgePoints: q.knowledgePoints,
              rawCorrectAnswer: correctValRaw,
              rawUserAnswer: userAnsRaw,
              paperSelfGrade: paperSelfGrades?.[q.id],
              paperDraftImageUrl: paperDraftSnapshots?.[q.id],
          };
      });
      // Commit practice progress after checking validity.


      // 2. Calculate stats
      const correctCount = processedQuestions.filter(q => q.isCorrect).length;
      const score = Math.round((correctCount / questions.length) * 100);

      let grantResult = grantQuizSessionReward({
        sessionId: `sess_${Date.now()}`,
        quizSetId,
        taskId: task?.id,
        isDailyTask: todayTaskIds?.includes(task?.id || ""),
        title: task?.title || "答题练习",
        questionTimesSec: questionTimesSec ? questions.map(q => questionTimesSec[q.id] ?? 0) : undefined,
        dailyTaskOrdinal: todayTaskIds?.includes(task?.id || "") ? todayTaskIds.indexOf(task!.id) + 1 : undefined,
        correctCount,
        totalCount: questions.length,
        questions: processedQuestions.map((q) => ({
          questionId: q.questionId,
          difficulty: q.difficulty,
          isCorrect: q.isCorrect,
        })),
        totalTimeSec: totalTimeSec ?? processedQuestions.reduce((sum,q) => sum + q.timeSpentSec, 0),
        isDailyConquer,
      });

      if (!grantResult.invalidLearning && task && todayTaskIds?.includes(task.id)) {
        const taskResult = grantTaskCompleteReward({
          taskId: task.id,
          isPerfect: score === 100,
          durationMinutes: task.durationMinutes,
          dayPlanTaskIds: todayTaskIds,
        });
        grantResult = mergeRewardResults(grantResult, taskResult);
        onTaskComplete?.(task);
      }

      if (!grantResult.invalidLearning) {
        markQuestionsPracticed(processedQuestions.map(q => q.questionId));
        if ((isSectionPractice || isTextbookPractice) && task?.syncPracticeMark && (!isTextbookPractice || !coverage?.omitted.length && !acceptedShortage)) markSyncPracticeDone(task.syncPracticeMark.bookKey, task.syncPracticeMark.practiceKey);
      }
      if (grantResult.xp > 0 || grantResult.coins > 0 || grantResult.skippedReasons.length > 0) {
        onRewardGranted?.(grantResult);
      }

      // 3. Construct session result
      const sessionResult: QuizSessionResult = {
          sessionId: `sess_${Date.now()}`,
          timestamp: Date.now(),
          totalTimeSec: totalTimeSec ?? processedQuestions.reduce((sum,q) => sum + q.timeSpentSec, 0),
          score,
          correctCount,
          totalCount: questions.length,
          questions: task?.id.startsWith('book-knowledge-') ? processedQuestions.map(q => ({ ...q, attemptMeta: { total: 1, correct: q.isCorrect ? 1 : 0, wrong: q.isCorrect ? 0 : 1 } })) : enrichQuizResultWithPracticeStates(processedQuestions),
          rewards: {
              baseXp: grantResult.xp,
              bonusXp: 0,
              coins: grantResult.coins,
          },
          grantResult,
          skillChanges: task?.id.startsWith('book-knowledge-') ? [] : [
              { skillId: 'sk1', skillName: '代数思维', oldLevel: 40, newLevel: 45 },
              { skillId: 'sk2', skillName: '逻辑推理', oldLevel: 60, newLevel: 62 }
          ],
          aiComment: task?.id.startsWith('book-knowledge-') ? `本次${task.title.includes('流程模拟') ? '流程模拟' : ''}练习答对 ${correctCount}/${questions.length} 题。${task.title.includes('流程模拟') ? '模拟结果不参与学科掌握评估。' : '已按逐题掌握状态更新知识点健康分，返回图谱查看。'}` : score === 100
              ? "太棒了！你的表现无可挑剔，知识掌握得非常牢固。" 
              : score >= 60 
                  ? "整体表现不错，但在细节上还有提升空间，建议复盘错题。" 
                  : "别灰心，这次遇到了一些困难，我们可以通过针对性练习来攻克它。"
      };

      setResultData(sessionResult);
      onSessionResult?.(sessionResult);
      setShowResult(true);
  };

  if (isTextbookPractice && questionsReady && (questions.length === 0 || !acceptedShortage && questions.length < (task?.questionCount ?? 0))) {
    return <div className="absolute inset-0 z-50 bg-slate-100"><PracticeShortageDialog
      open variant={questions.length ? 'below_count' : candidateCount ? 'no_new' : 'empty_bank'}
      scopeLabel="所选范围" difficulty={PRACTICE_DIFFICULTIES.find(item => item.level === task?.practiceDifficulty)?.label ?? '中等'} scenarioLabel=""
      availableCount={questions.length} requestedCount={task?.questionCount ?? 0}
      canLower={false} canRaise={false} cancelLabel="返回选题"
      onLower={() => {}} onRaise={() => {}}
      onUseAvailable={questions.length ? () => setAcceptedShortage(true) : undefined}
      onCancel={() => onExit('abort')}
    /></div>;
  }
  if (questions.length === 0) return <div className="p-10 text-center">正在准备题目…</div>;

  return (
    <div className="absolute inset-0 z-50 bg-white">
        {isChapterMiniQuiz && !showResult ? (
          <div className="absolute top-0 left-0 right-0 z-[60] px-4 pt-3 pb-2 bg-gradient-to-b from-indigo-50 to-transparent pointer-events-none">
            <p className="text-[10px] font-bold text-indigo-500">章节小测试</p>
            <p className="text-sm font-black text-slate-900 truncate">
              {task?.syncLesson?.scopeLabel ?? task?.title ?? '本章巩固'}
            </p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">共 {questions.length} 题 · 检验本章掌握</p>
          </div>
        ) : null}
        {showResult && resultData ? (
            <UniversalQuizResult 
                scopeNotice={coverage?.omitted.length ? `本次仅${task?.aiReasoning === '同步单元测试' ? '测试' : '练习'}${coverage.included.length}个有题的知识点，${coverage.omitted.length}个缺题知识点未参与。` : undefined}
                hideKnowledgeHealth={Boolean(task?.id.startsWith('book-knowledge-'))}
                allowSimilarPractice={!task?.id.startsWith('book-knowledge-')}
                hideRewardDetails={Boolean(task?.id && isExpeditionNodeId(task.id))}
                initialData={resultData}
                userStats={userStats}
                onClose={() => onResultExit ? onResultExit() : onExit(resultData.grantResult?.invalidLearning ? 'abort' : 'complete')}
                onNext={() => {
                    if (onReview) onReview();
                    else onExit('complete');
                }}
                onRestart={() => {
                    submittedRef.current = false;
                    setShowResult(false);
                    setResultData(null);
                    // Reset UniversalQuizView state would be needed here, 
                    // but since we unmount it below, it should reset automatically when re-mounted.
                }}
                onStartRemedial={onStartRemedial}
            />
        ) : (
            <UniversalQuizView 
                mode={isBossLevel ? 'exam' : 'practice'}
                questions={questions}
                onClose={(meta) => {
                    if (isSectionPractice && task?.syncPracticeMark && meta?.hasAnswered) {
                        markSyncPracticeStarted(task.syncPracticeMark.bookKey, task.syncPracticeMark.practiceKey);
                    }
                    onExit('abort');
                }}
                onSubmit={handleQuizSubmit}
                themeColor={isBossLevel ? 'violet' : 'indigo'}
            />
        )}
    </div>
  );
};
