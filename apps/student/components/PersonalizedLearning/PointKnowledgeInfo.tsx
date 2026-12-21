import React from 'react';
import { Star } from 'lucide-react';
import { getPointDifficulty, type PointKnowledgeDetails } from './pointKnowledgeDetails';

export function PointKnowledgeInfo({ details }: { details?: PointKnowledgeDetails }) {
  const difficulty = getPointDifficulty(details);
  return <div className="bkl-point-knowledge-info">
      {difficulty.stars != null ? <div className="bkl-point-stars" aria-label={`知识点难度${difficulty.stars}星，1星最容易，5星最难`}>
        <span>难度分布</span><span className="bkl-star-icons" aria-hidden="true">{difficulty.counts.map((_, index) => <i key={index}><Star size={13} fill="currentColor" /><b style={{ width: index < difficulty.stars! ? '100%' : '0%' }}><Star size={13} fill="currentColor" /></b></i>)}</span><strong>{difficulty.stars}</strong>
      </div> : <span className="bkl-point-no-difficulty">暂无难度分布</span>}
    </div>;
}
