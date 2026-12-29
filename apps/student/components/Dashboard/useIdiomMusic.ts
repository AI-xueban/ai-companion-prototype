import { useLayoutEffect, useRef, useState } from 'react';
import standardUrl from '../../assets/idiom-spring-lake.mp3';
import slowUrl from '../../assets/idiom-spring-lake-slow.mp3';

import winUrl from '../../assets/idiom-win.mp3';
import unlockUrl from '../../assets/idiom-unlock.mp3';

import selectUrl from '../../assets/idiom-select.wav';
import fillUrl from '../../assets/idiom-fill.wav';

type GameSound='win'|'unlock'|'select'|'fill';

export function useIdiomMusic(enabled:boolean, scene:'home'|'levels'|'play') {
  const playing=scene==='play';
  // 《春风赶考》两个版本的曲式一致，按拍数对齐，不按秒数对齐。
  const musicUrl=scene==='home'?standardUrl:slowUrl;
  const bpm=scene==='home'?144:108;
  const beat=useRef(0);
  const track=useRef<HTMLAudioElement | null>(null);
  const cues=useRef<Record<GameSound,HTMLAudioElement> | null>(null);
  const [celebrating,setCelebrating]=useState(false);

  useLayoutEffect(()=>{
    if(!enabled || !playing)return;
    const sounds={
      win:new Audio(winUrl),unlock:new Audio(unlockUrl),
      select:new Audio(selectUrl),fill:new Audio(fillUrl)
    };
    sounds.select.volume=.19;
    sounds.fill.volume=.36;
    // 解锁乐句起音较轻，单独补一点音量，保证两段提示都明显高于伴奏。
    sounds.win.volume=.78;
    sounds.unlock.volume=.84;
    cues.current=sounds;
    const clips=Object.values(sounds);
    const restore=()=>setCelebrating(false);
    // 选空和填字不压低背景音乐。
    for(const clip of [sounds.win,sounds.unlock]){
      clip.onplaying=()=>{if(!clip.paused)setCelebrating(true)};
      clip.onended=restore;
      clip.onerror=restore;
    }
    // 切回前台时不补播之前的操作或结算音效。
    function stop(){
      for(const clip of clips)clip.pause();
      restore();
    }
    function onVisibility(){if(document.hidden)stop()}
    document.addEventListener('visibilitychange',onVisibility);
    return ()=>{
      document.removeEventListener('visibilitychange',onVisibility);
      stop();
      for(const clip of clips){
        clip.onplaying=clip.onended=clip.onerror=null;
        clip.removeAttribute('src');
        clip.load();
      }
      cues.current=null;
    };
  },[enabled,playing]);

  useLayoutEffect(()=>{
    if(!enabled)return;
    const audio=new Audio(musicUrl);
    audio.loop=true;
    if(beat.current>0)audio.currentTime=beat.current*60/bpm;
    audio.volume=0;
    track.current=audio;

    function sync(){
      if(document.hidden){
        audio.pause();
      }else if(audio.paused){
        // 浏览器阻止首播时，在下次用户操作中重试。
        void audio.play().catch(()=>{});
      }
    }
    sync();
    document.addEventListener('visibilitychange',sync);
    document.addEventListener('pointerdown',sync);
    document.addEventListener('keydown',sync);
    return ()=>{
      document.removeEventListener('visibilitychange',sync);
      beat.current=audio.currentTime*bpm/60;
      document.removeEventListener('pointerdown',sync);
      document.removeEventListener('keydown',sync);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      track.current=null;
    };
  },[enabled,musicUrl,bpm]);

  useLayoutEffect(()=>{
    const audio=track.current;
    if(!audio)return;
    const from=audio.volume;
    const target=celebrating ? .08 : playing ? .23 : .46;
    const duration=celebrating ? 35 : 420;
    const start=performance.now();
    let frame:number;
    const fade=(now:number)=>{
      const t=Math.min(1,Math.max(0,(now-start)/duration));
      audio.volume=from+(target-from)*t*t*(3-2*t);
      if(t<1)frame=requestAnimationFrame(fade);
    };
    frame=requestAnimationFrame(fade);
    return ()=>cancelAnimationFrame(frame);
  },[enabled,playing,celebrating,musicUrl]);

  return (name:GameSound)=>{
    const sounds=cues.current;
    if(!sounds || document.hidden)return;
    // 快速连点时只保留最近一次操作，结算音优先。
    for(const tap of [sounds.select,sounds.fill]){
      if(!tap.paused)tap.pause();
    }
    const clip=sounds[name];
    clip.currentTime=0;
    void clip.play().catch(()=>{});
  };
}
