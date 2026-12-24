import { useLayoutEffect, useRef, useState } from 'react';
import musicUrl from '../../assets/idiom-spring-lake.mp3';

import winUrl from '../../assets/idiom-win.mp3';
import unlockUrl from '../../assets/idiom-unlock.mp3';

type ResultSound='win'|'unlock';

// 《晴溪小步》使用本地立体声配乐，切换封面、地图与答题时共用同一播放位置。
export function useIdiomMusic(enabled:boolean, playing:boolean) {
  const track=useRef<HTMLAudioElement | null>(null);
  const cues=useRef<Record<ResultSound,HTMLAudioElement> | null>(null);
  const [celebrating,setCelebrating]=useState(false);

  useLayoutEffect(()=>{
    if(!enabled || !playing)return;
    const sounds={win:new Audio(winUrl),unlock:new Audio(unlockUrl)};
    // 解锁乐句起音较轻，单独补一点音量，保证两段提示都明显高于伴奏。
    sounds.win.volume=.78;
    sounds.unlock.volume=.84;
    cues.current=sounds;
    const clips=Object.values(sounds);
    const restore=()=>setCelebrating(false);
    for(const clip of clips){
      clip.onplaying=()=>{if(!clip.paused)setCelebrating(true)};
      clip.onended=restore;
      clip.onerror=restore;
    }
    // 短提示只在结算当下播放，切回前台时不补播。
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
      document.removeEventListener('pointerdown',sync);
      document.removeEventListener('keydown',sync);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      track.current=null;
    };
  },[enabled]);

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
  },[enabled,playing,celebrating]);

  return (result:ResultSound)=>{
    const clip=cues.current?.[result];
    if(clip && !document.hidden)void clip.play().catch(()=>{});
  };
}
