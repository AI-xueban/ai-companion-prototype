import { useCallback, useEffect, useRef, useState } from 'react';
import { COMPOSITION_QUOTA_CHANNEL, COMPOSITION_QUOTA_EVENT, readCompositionQuota, quotaSnapshot, type CompositionQuota } from '../../../services/compositionQuota';
import type { Language } from './compositionModel';

export function useCompositionQuota(userId:string,language:Language,demo=false) {
 const [quota,setQuota]=useState<CompositionQuota|null>(null),[quotaError,setQuotaError]=useState('');
 const mounted=useRef(true),run=useRef(0);
 const refreshQuota=useCallback(async()=>{
  if(demo)return quotaSnapshot();
  const current=++run.current;
  try{const next=await readCompositionQuota(userId,language);if(mounted.current&&current===run.current){setQuota(next);setQuotaError('');}return next;}
  catch(error){if(mounted.current&&current===run.current){setQuotaError('暂时无法读取批改次数，请重试。');}throw error;}
 },[userId,language,demo]);
 useEffect(()=>{
  if(demo)return;
  mounted.current=true;const refresh=()=>{void refreshQuota().catch(()=>{});};
  const visible=()=>{if(document.visibilityState==='visible')refresh();};
  const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel(COMPOSITION_QUOTA_CHANNEL):null;
  if(channel)channel.onmessage=refresh;
  window.addEventListener(COMPOSITION_QUOTA_EVENT,refresh);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',visible);
  const interval=window.setInterval(refresh,30000);refresh();
  return()=>{mounted.current=false;run.current++;channel?.close();clearInterval(interval);window.removeEventListener(COMPOSITION_QUOTA_EVENT,refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',visible);};
 },[refreshQuota,demo]);
 useEffect(()=>{if(!quota)return;const timer=window.setTimeout(()=>{void refreshQuota().catch(()=>{});},Math.max(10,quota.resetAt-Date.now()+25));return()=>clearTimeout(timer);},[quota?.resetAt,refreshQuota]);
 return {quota:demo?quotaSnapshot():quota,quotaError:demo?'':quotaError,refreshQuota};
}
