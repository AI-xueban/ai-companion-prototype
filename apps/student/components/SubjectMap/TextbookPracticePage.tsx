import React, { useMemo } from 'react';
import { SyncSelfTestPage } from './SyncSelfTestPage';
import { findJyeooBookByChapter, buildJyeooSelfTestTree } from '../../data/jyeooSelfTest';
import { STOCK_BOOKS } from '../../services/questionStock';
import { KG_SCOPE_SELF_TEST, KG_SCOPE_UNIT_TEST } from '../../utils/kgMicroLesson';
import type { Task } from '../../types';

/** Direct links use the same selection, setting, shortage and quiz components as ordinary entries. */
export function TextbookPracticePage({ open, onBack, onStart }: {
  open: boolean; onBack: () => void; onStart: (task: Partial<Task>) => void;
}) {
  const entry = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('practice') === 'unit' ? 'unit' : 'precision';
    const record = STOCK_BOOKS.find(book => book.bookId === (params.get('book') || '7113af7c-81a0-4912-9a01-89d00ffb28d4'));
    if (!record) return null;
    const book = findJyeooBookByChapter(record.chapterId);
    if (!book) return null;
    const tree = buildJyeooSelfTestTree(book.subject, book.grade, book.term, book.edition, /五四/.test(book.edition) ? '五四制' : '六三制');
    const scope = params.get('scope') || book.chapters[0]?.id;
    const chapter = tree.find(node => node.id === scope);
    if (!chapter) return null;
    return { mode, record, book, scope, tree: mode === 'unit' ? [chapter] : tree } as const;
  }, []);
  if (!entry) return open ? <div className="absolute inset-0 z-[700] flex flex-col items-center justify-center gap-4 bg-white"><p>该教材或章节链接已失效</p><button type="button" onClick={onBack} className="rounded-xl bg-violet-600 px-4 py-2 text-white">返回学科</button></div> : null;
  const unit = entry.mode === 'unit';
  return <SyncSelfTestPage
    open={open}
    subject={entry.book.subject}
    grade={entry.book.grade}
    term={entry.book.term}
    version={entry.book.edition}
    tree={entry.tree}
    initialScopeId={entry.scope}
    initialSetup
    practiceKind={entry.mode}
    layerClassName="z-[650]"
    pageTitle={`${unit ? '单元测试' : '精准练习'} · ${entry.book.subject}`}
    startLabel={unit ? '开始测试' : '开始练习'}
    onBack={onBack}
    onStart={payload => onStart({
      id: `${entry.book.subject}-${unit ? 'unit-test' : 'self-practice'}-${Date.now()}`,
      title: payload.title,
      subject: entry.book.subject,
      durationMinutes: Math.max(10, Math.ceil(payload.questionCount * 1.5)),
      completed: false,
      levelType: 'practice', quizType: 'standard',
      questionCount: payload.questionCount,
      practiceDifficulty: payload.difficultyLevel,
      practiceDifficultyLabel: payload.difficulty,
      practiceScenario: payload.scenario,
      practiceScenarioLabel: payload.scenarioLabel,
      aiReasoning: unit ? KG_SCOPE_UNIT_TEST : KG_SCOPE_SELF_TEST,
      practiceRequest: { ...payload, subject: entry.book.subject, grade: entry.book.grade, term: entry.book.term, textbookEdition: entry.book.edition, bookId: entry.record.bookId },
    })}
  />;
}
