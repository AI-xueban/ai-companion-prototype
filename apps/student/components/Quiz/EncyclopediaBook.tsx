import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Earth, FlaskConical, Landmark, LockKeyhole, Orbit, PawPrint } from 'lucide-react';
import { knowledgeCollection } from '../../data/encyclopedia';
import { TopicArt } from './EncyclopediaTopicArt';
import './encyclopediaBook.css';

export function BookIcon() {
  return <svg className="enc-book-icon" viewBox="0 0 56 48" aria-hidden="true">
    <path fill="#174dbf" d="M3 12Q15 7 28 14Q41 7 53 12V44Q40 40 28 47Q16 40 3 44Z"/>
    <path fill="#489aff" d="M1 10Q15 5 28 12Q41 5 55 10V41Q41 37 28 44Q15 37 1 41Z"/>
    <path fill="#fff" stroke="#2683ed" strokeWidth="1.6" d="M6 5Q17 3 28 11Q39 3 50 5V36Q39 34 28 42Q17 34 6 36Z"/>
    <path stroke="#8fc5ff" strokeWidth="2.4" strokeLinecap="round" d="M28 12v28M11 17l11 2m-11 4 11 2m-11 4 7 1m16-1 10-2"/>
    <path fill="#ffd73e" stroke="#ff9412" strokeWidth="1.5" strokeLinejoin="round" d="m40 8 2.6 5.6 6 .7-4.5 4.2 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.2 6-.7Z"/>
  </svg>;
}

const icons: Record<string, typeof BookOpen> = {
  动物世界: PawPrint, 自然地理: Earth, 人文历史: Landmark, 生活科学: FlaskConical, 太空探索: Orbit,
};
type Cards = ReturnType<typeof knowledgeCollection>['cards'];

const columns = 3;
const visibleRows = 3;

// 前后预载相邻行，保留整个主题的滚动高度。
function BookPages({ cards, total, unread, onVisible }: {
  cards: Cards; total: number; unread: Set<string>; onVisible: (ids: string[]) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [row, setRow] = useState(0);
  const rows = Math.ceil(total / columns);
  const first = Math.max(0, row - 1) * columns;
  const end = Math.min(total, (row + visibleRows + 1) * columns);

  useLayoutEffect(() => {
    const list = viewport.current!;
    const update = () => {
      if (!document.hidden) setRow(Math.round(list.scrollTop * rows / Math.max(1, list.scrollHeight)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    document.addEventListener('visibilitychange', update);
    list.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      list.removeEventListener('scroll', update);
    };
  }, [rows]);

  // 只标记至少露出一半的卡片，滚动预加载的相邻行不算已读。
  React.useEffect(() => {
    const readVisible = () => {
      if (document.hidden || !unread.size) return;
      const ids = cards.slice(row * columns, (row + visibleRows) * columns).filter(card => unread.has(card.id)).map(card => card.id);
      if (!ids.length) return;
      onVisible(ids);
    };
    readVisible();
    document.addEventListener('visibilitychange', readVisible);
    return () => document.removeEventListener('visibilitychange', readVisible);
  }, [cards, row, unread, onVisible]);

  return <div className="enc-book-pages" ref={viewport} tabIndex={0} role="region" aria-label="知识卡片">
    <ol style={{ height: rows * 100 / visibleRows + '%' }}>
      {Array.from({ length: end - first }, (_, i) => {
        const index = first + i;
        const card = cards[index];
        const Icon = card && (icons[card.topic] ?? BookOpen);
        return <li key={index} aria-posinset={index + 1} aria-setsize={total}
          style={{ top: Math.floor(index / columns) * 100 / rows + '%', height: 100 / rows + '%',
            left: index % columns * 100 / columns + '%', width: 100 / columns + '%' }}>
          {card ? <article data-topic={card.topic}>
            <Icon aria-hidden="true"/>
            <p data-long={card.fact.length > 42}>{card.fact}</p>
            {unread.has(card.id) && <span className="enc-book-new">新</span>}
          </article> : <div className="enc-book-locked">
            <LockKeyhole aria-hidden="true"/>未解锁
          </div>}
        </li>;
      })}
    </ol>
  </div>;
}

type BookProps = {
  answered: string[];
  unread: string[];
  onRead: (ids: string[]) => void;
  returnLabel?: string;
  close: () => void;
  musicButton: React.ReactNode;
};

export function KnowledgeBook({ answered, unread, onRead, close, musicButton, returnLabel = '返回百问百科' }: BookProps) {
  const book = useMemo(() => knowledgeCollection(answered), [answered]);
  const fresh = useMemo(() => new Set(unread), [unread]);
  const [topic, setTopic] = useState('');
  const cards = useMemo(() => topic ? book.cards.filter(card => card.topic === topic) : book.cards, [book, topic]);
  const total = book.totals.get(topic) ?? book.total;
  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    const newTopics = new Set<string>();
    for (const card of book.cards) {
      counts.set(card.topic, (counts.get(card.topic) ?? 0) + 1);
      if (fresh.has(card.id)) newTopics.add(card.topic);
    }
    return Array.from(book.totals, ([name, count]) => ({
      name, count, unlocked: counts.get(name) ?? 0, hasNew: newTopics.has(name),
    }));
  }, [book, fresh]);
  const backButton = useRef<HTMLButtonElement>(null);
  const lastEntry = useRef('');
  const previousButton = useRef<HTMLButtonElement>(null);
  // 仅在离开详情时提交本次看过的卡片，滚动复用卡位时仍显示原角标。
  const viewed = useRef(new Set<string>());
  const onVisible = React.useCallback((ids: string[]) => {
    for (const id of ids) viewed.current.add(id);
  }, []);
  const back = React.useCallback(() => {
    if (!topic) return close();
    if (viewed.current.size) {
      onRead([...viewed.current]);
      viewed.current.clear();
    }
    setTopic('');
  }, [topic, close, onRead]);

  useLayoutEffect(() => {
    const target = previousButton.current ?? backButton.current;
    target?.focus({ preventScroll: true });
  }, [topic]);

  React.useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') back();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [back]);

  return <section className="enc-book" aria-label={topic || '百科知识集'}>
    <header className="enc-header enc-book-top">
      <button ref={backButton} onClick={back} aria-label={topic ? '返回知识分类' : returnLabel}>
        <ChevronLeft strokeWidth={3.5}/>
      </button>
      <h2><BookIcon/>{topic || '百科知识集'}</h2>
      {topic && <div className="enc-book-stats">
        <progress className="enc-book-progress" value={cards.length} max={total}
          aria-label={`${topic || '知识集'}解锁进度`}
          aria-valuetext={`已解锁 ${cards.length} 条，共 ${total} 条`}/>
        <div className="enc-book-count" aria-hidden="true">
          已解锁 <b>{cards.length.toLocaleString('zh-CN')}</b> / {total.toLocaleString('zh-CN')}
        </div>
      </div>}
      {musicButton}
    </header>
    {topic ? <BookPages cards={cards} total={total} unread={fresh} onVisible={onVisible}/> :
      <nav className="enc-book-topics" aria-label="知识分类">
        {topics.map(({ name, count, unlocked, hasNew }) => (
          <button key={name} data-topic={name} ref={lastEntry.current === name ? previousButton : undefined} onClick={() => {
            lastEntry.current = name;
            setTopic(name);
          }}>
            {hasNew && <span className="enc-book-new">新</span>}
            <div className="enc-book-art"><TopicArt topic={name}/></div>
            <div className="enc-book-caption">
              <h3>{name}</h3>
              <div className="enc-book-meter">
                <small>{unlocked.toLocaleString('zh-CN')} / {count.toLocaleString('zh-CN')}</small>
                <progress className="enc-book-progress" value={unlocked} max={count} aria-label={name + '已解锁'}/>
              </div>
              <ChevronRight aria-hidden="true" strokeWidth={3}/>
            </div>
          </button>
        ))}
      </nav>}
  </section>;
}
