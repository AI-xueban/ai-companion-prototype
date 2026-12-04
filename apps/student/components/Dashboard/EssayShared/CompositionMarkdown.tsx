import { CompositionEnglishGloss } from './CompositionEnglishGloss';
import { compositionWordGloss } from './compositionWordGlosses';
import React from 'react';

// Render common review Markdown as React nodes; returned HTML never becomes executable DOM.
function inline(text:string,glossEnglish=false):React.ReactNode[] {
 const annotate=(value:string):React.ReactNode=>!glossEnglish?value:value.split(/([A-Za-z][A-Za-z0-9’' .…-]*[A-Za-z])/g).map((part,index)=>compositionWordGloss(part)?<CompositionEnglishGloss key={index} text={part} required={false}/>:part);
 return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^\s)]+\))/g).map((part,i)=>{
  if(part.startsWith('**')&&part.endsWith('**'))return <strong key={i}>{annotate(part.slice(2,-2))}</strong>;
  if(part.startsWith('*')&&part.endsWith('*'))return <em key={i}>{annotate(part.slice(1,-1))}</em>;
  if(part.startsWith('`')&&part.endsWith('`'))return <code key={i}>{annotate(part.slice(1,-1))}</code>;
  const link=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if(link){try{const url=new URL(link[2]);if(['http:','https:'].includes(url.protocol))return <a key={i} href={url.href} target="_blank" rel="noreferrer">{link[1]}</a>;}catch{}return <span key={i}>{link[1]}</span>;}
  return annotate(part);
 });
}
export function CompositionMarkdown({text,glossEnglish=false}:{text:string;glossEnglish?:boolean}) {
 const lines=text.replace(/\r\n/g,'\n').split('\n'),out:React.ReactNode[]=[];
 for(let i=0;i<lines.length;){
  const line=lines[i],key=i;if(!line.trim()){i++;continue;}
  if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)){out.push(<hr key={key}/>);i++;continue;}
  if(line.startsWith('```')){const content:string[]=[];i++;while(i<lines.length&&!lines[i].startsWith('```'))content.push(lines[i++]);if(i<lines.length)i++;out.push(<pre key={key}><code>{content.join('\n')}</code></pre>);continue;}
  const heading=line.match(/^#{1,6}\s+(.+)$/);
  const section=/^(优点[一二]|修改建议|再进一步|Strength \d+|Suggestion \d+|Paragraph \d+:|作文第\d+段点评)$/.test(line.trim());
  if(heading||section){out.push(<h4 key={key}>{inline(heading?.[1]||line,glossEnglish)}</h4>);i++;continue;}
  if(i+1<lines.length&&line.includes('|')&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])){
   const cells=(row:string)=>row.replace(/^\s*\||\|\s*$/g,'').split('|').map(v=>v.trim());
   const headers=cells(line),rows:string[][]=[];i+=2;while(i<lines.length&&lines[i].includes('|')&&lines[i].trim())rows.push(cells(lines[i++]));
   out.push(<div className="cmp-markdown-table" key={key}><table><thead><tr>{headers.map((v,j)=><th key={j}>{inline(v,glossEnglish)}</th>)}</tr></thead><tbody>{rows.map((r,j)=><tr key={j}>{headers.map((_,k)=><td key={k}>{inline(r[k]||'',glossEnglish)}</td>)}</tr>)}</tbody></table></div>);continue;
  }
  const list=line.match(/^\s*([-*+] |\d+\. )(.*)$/);
  if(list){const ordered=/\d/.test(list[1]),items:string[]=[];while(i<lines.length){const match=lines[i].match(/^\s*([-*+] |\d+\. )(.*)$/);if(!match||/\d/.test(match[1])!==ordered)break;items.push(match[2]);i++;}const content=items.map((v,j)=><li key={j}>{inline(v,glossEnglish)}</li>);out.push(ordered?<ol key={key} start={Number(list[1].match(/\d+/)?.[0]||1)}>{content}</ol>:<ul key={key}>{content}</ul>);continue;}
  if(/^>\s?/.test(line)){out.push(<blockquote key={key}>{inline(line.replace(/^>\s?/,''),glossEnglish)}</blockquote>);i++;continue;}
  out.push(<p key={key}>{inline(line,glossEnglish)}</p>);i++;
 }
 return <div className="cmp-markdown">{out}</div>;
}
