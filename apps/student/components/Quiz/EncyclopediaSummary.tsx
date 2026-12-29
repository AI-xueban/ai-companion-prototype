import React from 'react';
import { ChevronLeft, Flame, Home, Star } from 'lucide-react';
import pilot from '../../assets/encyclopedia/pilot.png';
import type { emptyRound } from '../../services/encyclopediaProgress';
import { BookIcon } from './EncyclopediaBook';
import './encyclopediaSummary.css';

type SummaryProps = {
  round: typeof emptyRound;
  total: number;
  bestStreak: number;
  back: () => void;
  openBook: () => void;
  musicButton: React.ReactNode;
};

export function EncyclopediaSummary({ round, total, bestStreak, back, openBook, musicButton }: SummaryProps) {
  return <section className="enc-summary" aria-label="闯关成绩">
    <header className="enc-header">
      <button aria-label="返回百问百科" onClick={back}><ChevronLeft strokeWidth={3.5}/></button>
      {musicButton}
    </header>
    <div className="enc-summary-card">
      <h2><Star/>闯关成绩<Star/></h2>
      <div className="enc-summary-main">
        <img src={pilot} alt=""/>
        <dl className="enc-summary-scores" data-long={round.attempts >= 1000}>
          <div>
            <dt>本次答对</dt>
            <dd><b>{round.correct}</b>{round.attempts > 0 && <> / {round.attempts}</>} 题</dd>
          </div>
          <div>
            <dt>本次最高连对</dt>
            <dd><b>{round.best}</b> 题</dd>
          </div>
        </dl>
      </div>
      <div className="enc-summary-records">
        <span><Star/>累计答对 <b>{total.toLocaleString('zh-CN')}</b> 题</span>
        <span><Flame/>历史最高连对 <b>{bestStreak.toLocaleString('zh-CN')}</b> 题</span>
      </div>
    </div>
    <div className="enc-summary-actions">
      <button onClick={openBook}>
        <BookIcon/>查看百科知识集
        {round.unlocked > 0 && <span className="enc-unlock-bubble">新解锁 {round.unlocked} 条</span>}
      </button>
      <button className="enc-start" onClick={back}><Home strokeWidth={2.7}/>返回主页</button>
    </div>
  </section>;
}
