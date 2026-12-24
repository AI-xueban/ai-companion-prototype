import { useCallback, useEffect, useRef, useState } from 'react';
import musicUrl from '../../assets/encyclopedia/tailwind.mp3';

function readMusicPreference(key: string) {
  try { return localStorage.getItem(key) !== 'off'; }
  catch { return true; }
}

async function loadLoop(context: AudioContext, volume: GainNode, signal: AbortSignal) {
  const response = await fetch(musicUrl, { signal });
  if (!response.ok) throw new Error('无法加载百科音乐');
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  if (signal.aborted) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  // 原曲为 144 BPM 的 32 小节，跳过裸 MP3 的编解码延迟及末尾填充。
  source.loop = true;
  source.loopStart = 1105 / 44100;
  source.loopEnd = source.loopStart + 32 * 4 * 60 / 144;
  source.connect(volume);
  source.start(0, source.loopStart);
}

export function useEncyclopediaMusic(playingRound: boolean, student: string) {
  const key = 'ai-companion:encyclopedia-music:v1:' + student;
  const [enabled, setEnabled] = useState(() => readMusicPreference(key));
  const musicEnabled = useRef(enabled);
  const player = useRef<{ context: AudioContext; volume: GainNode; cancel: AbortController } | null>(null);
  const level = playingRound ? .5 : .27;

  const dispose = useCallback(() => {
    player.current?.cancel.abort();
    void player.current?.context.close();
    player.current = null;
  }, []);

  const syncPlayback = useCallback(() => {
    if (!musicEnabled.current || document.hidden) {
      void player.current?.context.suspend().catch(() => {});
      return;
    }

    // 保留同一播放进度。开始答题时也在点击事件中重试浏览器拦截的自动播放。
    if (player.current) {
      void player.current.context.resume().catch(() => {});
      return;
    }
    try {
      const context = new AudioContext();
      const volume = context.createGain();
      volume.gain.value = level;
      volume.connect(context.destination);
      const cancel = new AbortController();
      player.current = { context, volume, cancel };
      void context.resume().catch(() => {});
      void loadLoop(context, volume, cancel.signal).catch(() => {
        if (cancel.signal.aborted) return;
        dispose();
        setEnabled(false);
      });
    } catch {
      setEnabled(false);
    }
  }, [dispose, level]);

  useEffect(() => dispose, [dispose]);
  useEffect(() => {
    syncPlayback();
    const audio = player.current;
    if (audio) audio.volume.gain.setTargetAtTime(level, audio.context.currentTime, .13);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => document.removeEventListener('visibilitychange', syncPlayback);
  }, [level, syncPlayback]);

  function toggle() {
    const next = !enabled;
    musicEnabled.current = next;
    setEnabled(next);
    syncPlayback();
    try { localStorage.setItem(key, next ? 'on' : 'off'); }
    catch { /* 存储受限时仍可在本次答题中切换音乐。 */ }
  }

  return { enabled, toggle, syncPlayback };
}
