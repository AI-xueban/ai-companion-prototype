import React from 'react';
export { Summary } from './CompositionSummary';
export { Analysis } from './CompositionAnalysis';
export const displayValue=(value:unknown):string=>value===undefined||value===null||value===''?'—':String(value);
export function Stats({items}:{items:[string,unknown][]}) {return <dl className="cmp-stats">{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{displayValue(value)}</dd></div>)}</dl>;}
