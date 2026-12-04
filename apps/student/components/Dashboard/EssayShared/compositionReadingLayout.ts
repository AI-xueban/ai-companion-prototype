import { locationBoxes, type Note } from './compositionModel';
export type ParagraphNotes={paragraph:number;notes:Note[];anchor:{x:number;y:number}|null};
/** Coordinates come only from returned image boxes; unlocated notes keep a null anchor. */
export function paragraphNotes(notes:Note[],page:number):ParagraphNotes[]{
 const groups=new Map<number,Note[]>();
 notes.filter(note=>note.location.some(segment=>segment.page===page+1)||(!note.location.length&&page===0)).forEach(note=>groups.set(note.paragraph,[...(groups.get(note.paragraph)||[]),note]));
 return [...groups].sort(([a],[b])=>a-b).map(([paragraph,items])=>{
  const box=items.flatMap(note=>locationBoxes(note.location,page+1)).find(box=>box.width>0&&box.height>=0);
  return {paragraph,notes:items,anchor:box?{x:box.x+box.width,y:box.y+box.height/2}:null};
 });
}
/** Spread adjacent paragraph badges without changing the true connector endpoints. */
export function sideMarkerPositions(anchors:number[],height:number,gap=40):number[]{
 if(!anchors.length)return [];
 const max=Math.max(0,height-36),spacing=Math.min(gap,max/Math.max(1,anchors.length-1));
 const positions=anchors.map(anchor=>Math.max(0,Math.min(max,anchor-18)));
 for(let i=1;i<positions.length;i++)positions[i]=Math.max(positions[i],positions[i-1]+spacing);
 positions[positions.length-1]=Math.min(max,positions.at(-1)!);
 for(let i=positions.length-2;i>=0;i--)positions[i]=Math.min(positions[i],positions[i+1]-spacing);
 return positions;
}
