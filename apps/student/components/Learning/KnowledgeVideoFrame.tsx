import React from 'react';

/** Shared simulated lecture frame; the entry preview always renders frame zero. */
export function KnowledgeVideoFrame({ title, steps, index = 0, compact = false }: { title: string; steps: string[]; index?: number; compact?: boolean }) {
  const Heading = compact ? 'strong' : 'h2';
  const Body = compact ? 'span' : 'p';
  return <div className="absolute inset-0 bg-[#171c30] flex flex-col items-center justify-center text-white text-center" style={{ padding: compact ? '16px 24px' : '0 40px', gap: compact ? 16 : 24 }}>
    <Heading className="font-bold" style={{ fontSize: compact ? 'clamp(17px,3.6cqw,28px)' : 24, color: '#fff', lineHeight: 1.4 }}>{title}</Heading>
    <Body className="leading-relaxed max-w-xl" style={{ fontSize: compact ? 'clamp(13px,2.7cqw,20px)' : 20 }}>{steps[index]}</Body>
    {!compact && steps.length > 0 && <span className="text-xs text-slate-400">{index + 1} / {steps.length}</span>}
  </div>;
}
