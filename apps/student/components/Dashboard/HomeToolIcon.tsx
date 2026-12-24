import React from 'react';
import { Pencil, Zap } from 'lucide-react';

const drawings = {
  同步课堂: (
    <g transform="rotate(-7 24 24)">
      <rect x="5" y="8" width="38" height="29" rx="4" fill="#9863ec" />
      <rect x="8" y="11" width="32" height="23" rx="2" fill="#faf6ff" />
      <circle cx="24" cy="22" r="8" fill="#ae82ff" />
      <path d="M22 18l6 4-6 4Z" fill="white" />
      <path d="M2 36h44q0 5-5 5H7q-5 0-5-5" fill="#7954d8" />
      <path d="M18 36h12" stroke="#d6bfff" strokeWidth="2" />
    </g>
  ),
  作文批改: (
    <>
      <g transform="rotate(-10 12 24)">
        <rect x="3" y="7" width="24" height="33" rx="4" fill="#da81e8" />
        <text x="6" y="19" fontSize="9" fill="white">Aa</text>
        <path d="M7 24h10M7 29h10" stroke="white" strokeWidth="2" />
      </g>
      <g transform="rotate(8 28 24)">
        <rect x="17" y="6" width="24" height="36" rx="3" fill="#ff9bb0" />
        <rect x="16" y="5" width="24" height="34" rx="3" fill="#fffafa" />
        <path d="M20 13h15M20 19h15M20 25h10" stroke="#ffbbbc" strokeWidth="3" />
      </g>
      <Pencil x="24" y="20" size={23} fill="#ff8f80" color="#ed546c" />
    </>
  ),
  口语陪练: (
    <>
      <path d="M3 14Q3 6 12 6h16q8 0 8 8v9q0 8-8 8h-9l-9 7v-7q-7 0-7-8Z" fill="#349bff" />
      <path d="M10 17v3m5-7v11m5-14v16m5-12v8m5-5v2" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M21 30q0-9 9-9h7q9 0 9 9 0 7-5 9v6l-7-5h-4q-9 0-9-10Z" fill="white" stroke="#a5d2ff" />
      <path d="M28 31h.1m5 0h.1m5 0h.1" stroke="#4598f6" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  成语闯关: (
    <g transform="rotate(-6 24 24)">
      <rect x="6" y="8" width="32" height="32" fill="#fff2cb" stroke="#ffca7d" />
      {[6, 36].map(y => <g key={y}>
        <rect x="2" y={y} width="40" height="6" rx="3" fill="#f19b2a" />
        <path d={`M7 ${y + 1}h30`} stroke="#ffd77c" strokeWidth="2" />
      </g>)}
      <text x="10" y="28" fontSize="11" fill="#a45212">成语</text>
      <path d="M33 31L46 10" stroke="#a65a22" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 28q-5 1-7 11 8-1 11-8Z" fill="#60402c" />
    </g>
  ),
  百问百科: (
    <>
      <path d="M24 34v9m-10 0h20M35 5A19 19 0 1 1 10 33" stroke="#237ccc" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="23" cy="19" r="16" fill="#42bcfa" />
      <path d="M9 12l7-6 6 2-1 5-5 1-2 5-5-3Zm6 8 10 4-6 9-2-5Zm10-16 8 3 5 8-5 2-4-2-2 6-4-6 3-5-3-2Zm5 19 6 3-6 4-3-3Z" fill="#aff16c" />
    </>
  ),
  速算闯关: (
    <>
      <rect x="5" y="4" width="32" height="40" rx="6" fill="#09b792" />
      <rect x="9" y="8" width="24" height="10" rx="2" fill="#e8fff9" />
      {[10, 19, 28].map(x => [22, 31].map(y =>
        <rect key={x + '-' + y} x={x} y={y} width="6" height="6" rx="1.5" fill="#b2ffeb" />
      ))}
      <Zap x="23" y="21" size={25} fill="#ffd343" color="#ffaf13" strokeWidth={1.4} />
    </>
  ),
};

export type HomeTool = keyof typeof drawings;

export function HomeToolIcon({ title }: { title: HomeTool }) {
  return <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">{drawings[title]}</svg>;
}
