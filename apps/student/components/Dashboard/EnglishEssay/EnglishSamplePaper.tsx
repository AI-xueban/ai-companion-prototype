import React, { useEffect, useRef } from 'react';
import { locationBoxes } from '../EssayShared/algorithmTypes';
import type { EssayNote } from './englishEssayModel';
export function EnglishSamplePaper({ src, notes, selected, onSelect }: { src: string; notes: EssayNote[]; selected: string | null; onSelect: (id: string) => void }) {
  const marks = useRef<Record<string, SVGGElement | null>>({});
  useEffect(() => { if (selected) marks.current[selected]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [selected]);
  return <svg className="ee-sample-paper" viewBox="0 0 600 800" role="group" aria-label="英文作文原图与批注">
    <image href={src} width="600" height="800"/>
    {notes.filter(note => note.location.length > 0).map(note => <g key={note.id} ref={node => { marks.current[note.id] = node; }} role="button" tabIndex={0} aria-label={`${note.label}：${note.before}`} aria-pressed={selected === note.id} className={`ee-image-mark ${note.kind} ${selected === note.id ? 'selected' : ''}`} onClick={() => onSelect(note.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(note.id); } }}>{locationBoxes(note.location).map((box, i) => <rect key={i} {...box} rx="3"/>)}</g>)}
  </svg>;
}
