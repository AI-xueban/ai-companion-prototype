import { locationBoxes, type Note } from './compositionModel';
export type InlineBox={x:number;y:number;width:number;height:number};
/** Merge returned character boxes into reading lines, retaining zero-height baselines. */
export function inlineNoteLines(note:Note,page:number):InlineBox[]{
 const boxes=locationBoxes(note.location,page+1).filter(b=>b.width>0&&b.height>=0).sort((a,b)=>a.y+a.height/2-b.y-b.height/2||a.x-b.x);
 const lines:InlineBox[]=[];
 for(const box of boxes){const center=box.y+box.height/2;const line=lines.find(b=>Math.abs(b.y+b.height/2-center)<=Math.max(5,Math.min(b.height||12,box.height||12)*.65));
  if(!line){lines.push({...box});continue;}const right=Math.max(line.x+line.width,box.x+box.width),bottom=Math.max(line.y+line.height,box.y+box.height);line.x=Math.min(line.x,box.x);line.y=Math.min(line.y,box.y);line.width=right-line.x;line.height=bottom-line.y;
 }
 return lines.sort((a,b)=>a.y-b.y||a.x-b.x);
}
export function inlineNumberPositions(notes:Note[],page:number,width:number,height:number,scale=1){
 const radius=5.5/Math.max(.1,scale),used:{x:number;y:number}[]=[];
 return notes.flatMap((note,index)=>{const lines=inlineNoteLines(note,page),last=lines.at(-1);if(!last)return [];
  const base={x:Math.min(width-radius,last.x+last.width+radius*.8),y:Math.max(radius,Math.min(height-radius,last.y+radius*.3))};
  const candidates=[base,...[1,-1,2,-2].flatMap(step=>[{x:base.x+step*radius*2.1,y:base.y},{x:base.x,y:base.y+step*radius*1.8}])].map(p=>({x:Math.max(radius,Math.min(width-radius,p.x)),y:Math.max(radius,Math.min(height-radius,p.y))}));
  const score=(p:{x:number;y:number})=>used.reduce((sum,q)=>sum+Math.max(0,radius*2.1-Math.hypot(p.x-q.x,p.y-q.y))*100,0)+Math.hypot(p.x-base.x,p.y-base.y);
  const position=candidates.sort((a,b)=>score(a)-score(b))[0];used.push(position);
  return [{note,number:index+1,lines,...position,radius}];
 });
}
