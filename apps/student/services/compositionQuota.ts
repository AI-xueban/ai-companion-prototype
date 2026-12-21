import type { Language } from '../components/Dashboard/EssayShared/compositionModel';

export const COMPOSITION_DAILY_LIMIT=2;
export const COMPOSITION_QUOTA_EVENT='hivemate:composition-quota-change';
export const COMPOSITION_QUOTA_CHANNEL='ai-companion-composition-quota-v1';
const DATABASE='ai-companion-composition-quota-v1',STORE='daily-usage',DAY_MS=86400000;
export type CompositionQuota={day:string;limit:number;used:number;remaining:number;resetAt:number};
type Usage={key:string;receipts:string[]};
export function compositionDay(at=Date.now()){return new Date(at+8*3600000).toISOString().slice(0,10);}
export function compositionQuotaKey(userId:string,language:Language,at=Date.now()){return JSON.stringify([userId,language,compositionDay(at)]);}
export function quotaSnapshot(receipts:readonly string[]=[],at=Date.now()):CompositionQuota {
 const day=compositionDay(at),used=Math.min(COMPOSITION_DAILY_LIMIT,new Set(receipts).size);
 return {day,limit:COMPOSITION_DAILY_LIMIT,used,remaining:COMPOSITION_DAILY_LIMIT-used,resetAt:Date.parse(`${day}T00:00:00+08:00`)+DAY_MS};
}
export function addQuotaReceipt(previous:readonly string[],operationId:string) {
 const receipts=[...new Set(previous)];
 if(receipts.includes(operationId))return {ok:true,receipts,changed:false};
 if(receipts.length>=COMPOSITION_DAILY_LIMIT)return {ok:false,receipts,changed:false};
 return {ok:true,receipts:[...receipts,operationId],changed:true};
}
let database:Promise<IDBDatabase>|null=null;
function openDatabase(){
 if(!database)database=new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open(DATABASE,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'key'});};
  request.onerror=()=>reject(request.error||new Error('无法读取批改次数'));
  request.onblocked=()=>reject(new Error('次数记录正在更新，请稍后重试'));
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();database=null;};resolve(db);};
 }).catch(error=>{database=null;throw error;});
 return database;
}
export async function readCompositionQuota(userId:string,language:Language):Promise<CompositionQuota> {
 const db=await openDatabase(),at=Date.now(),key=compositionQuotaKey(userId,language,at);
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction(STORE,'readonly'),request=transaction.objectStore(STORE).get(key);let row:Usage|undefined;
  request.onsuccess=()=>{row=request.result;};
  transaction.oncomplete=()=>resolve(quotaSnapshot(row?.receipts||[],at));
  transaction.onerror=()=>reject(transaction.error||new Error('无法读取批改次数'));
  transaction.onabort=()=>reject(transaction.error||new Error('读取批改次数已中止'));
 });
}
let broadcast:BroadcastChannel|null=null;
function notifyQuota(){
 window.dispatchEvent(new Event(COMPOSITION_QUOTA_EVENT));
 try{if(typeof BroadcastChannel!=='undefined'){broadcast??=new BroadcastChannel(COMPOSITION_QUOTA_CHANNEL);broadcast.postMessage('changed');}}catch{/* Focus/visibility refresh remains available if broadcasting is restricted. */}
}
export function compositionDemoEnabled(){
 return Boolean(import.meta.env?.DEV&&typeof window!=='undefined'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname));
}
/** Local prototype scenario control; never available in production. */
export async function setCompositionDemoRemaining(userId:string,language:Language,remaining:number){
 if(!compositionDemoEnabled()||!Number.isInteger(remaining)||remaining<0||remaining>COMPOSITION_DAILY_LIMIT)throw new Error('无法切换当前次数状态。');
 const db=await openDatabase(),at=Date.now(),key=compositionQuotaKey(userId,language,at);
 await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite');
  tx.objectStore(STORE).put({key,receipts:Array.from({length:COMPOSITION_DAILY_LIMIT-remaining},(_,index)=>`demo-scenario:${compositionDay(at)}:${index}`)} satisfies Usage);
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||new Error('次数状态切换失败，请重试。'));
 });
 notifyQuota();
}
export async function consumeCompositionQuota(userId:string,language:Language,operationId:string,signal?:AbortSignal):Promise<{ok:boolean;quota:CompositionQuota}> {
 if(!operationId)throw new Error('缺少批改提交标识');
 if(signal?.aborted)throw new DOMException('批改已取消','AbortError');
 const db=await openDatabase();if(signal?.aborted)throw new DOMException('批改已取消','AbortError');
 const at=Date.now(),key=compositionQuotaKey(userId,language,at);
 return new Promise((resolve,reject)=>{
  // A readwrite transaction serializes competing tabs on the same store.
  const transaction=db.transaction(STORE,'readwrite'),store=transaction.objectStore(STORE),request=store.get(key);
  let result:{ok:boolean;receipts:string[];changed:boolean}|undefined;
  const abort=()=>{try{transaction.abort();}catch{/* Already committed. */}};
  signal?.addEventListener('abort',abort,{once:true});
  request.onsuccess=()=>{result=addQuotaReceipt((request.result as Usage|undefined)?.receipts||[],operationId);if(result.changed)store.put({key,receipts:result.receipts} satisfies Usage);};
  transaction.oncomplete=()=>{signal?.removeEventListener('abort',abort);if(!result){reject(new Error('批改次数未能保存'));return;}if(result.changed)notifyQuota();resolve({ok:result.ok,quota:quotaSnapshot(result.receipts,at)});};
  transaction.onabort=()=>{signal?.removeEventListener('abort',abort);reject(signal?.aborted?new DOMException('批改已取消','AbortError'):transaction.error||new Error('批改次数未能保存'));};
  transaction.onerror=()=>{/* onabort reports the failed write without charging. */};
 });
}

/** Clear this prototype's quota receipts as part of the explicit demo reset. */
export async function resetCompositionQuota(){const db=await openDatabase();await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).clear();tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);});notifyQuota();}
