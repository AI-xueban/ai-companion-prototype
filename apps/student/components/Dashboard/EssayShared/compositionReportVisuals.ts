export function reportNumber(value:unknown):number|null {
 if(typeof value==='number')return Number.isFinite(value)&&value>=0?value:null;
 if(typeof value==='string'&&value.trim()&&/^\d+(?:\.\d+)?$/.test(value.trim()))return Number(value);
 return null;
}
export function formatReportNumber(value:unknown){const n=reportNumber(value);return n===null?'未返回':new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2}).format(n);}
export function scoreFill(value:unknown,index:number){const n=reportNumber(value);return n===null?0:Math.max(0,Math.min(1,n-index))*100;}
export type WordLevel={label:string;raw:string;count:number|null;total:number|null;color:string};
export function wordLevelDistribution(raw?:{KET:string;PET:string;over_PET:string}) {
 const levels:WordLevel[]=([['KET',raw?.KET,'var(--twj-primary)'],['PET',raw?.PET,'#80cbb3'],['PET以上',raw?.over_PET,'#efc372']] as const).map(([label,value,color])=>{
  const match=typeof value==='string'?value.trim().match(/^(\d+)\s*\/\s*(\d+)$/):null;
  return {label,raw:value||'未返回',count:match?Number(match[1]):null,total:match?Number(match[2]):null,color};
 });
 const total=levels[0].total,sum=levels.reduce((n,item)=>n+(item.count??0),0);
 const comparable=total!==null&&total>0&&levels.every(item=>item.total===total&&item.count!==null)&&sum<=total;
 return {levels:comparable&&sum<total?[...levels,{label:'未归入以上等级',raw:`${total-sum}/${total}`,count:total-sum,total,color:'#b9bdc9'}]:levels,total,comparable};
}
