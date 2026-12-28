import { useCallback, useEffect, useRef, useState } from 'react';
import musicUrl from '../../assets/encyclopedia/tailwind.mp3';
import correctUrl from '../../assets/encyclopedia/correct-duo.mp3';
import wrongUrl from '../../assets/encyclopedia/wrong.mp3';
import medalUrl from '../../assets/encyclopedia/medal.mp3';

const effects = {
  correct: { url: correctUrl, gain: .68 },
  wrong: { url: wrongUrl, gain: .6 },
  medal: { url: medalUrl, gain: .95 },
};
type Effect = keyof typeof effects;
type Player = {
  context: AudioContext;
  volume: GainNode;
  cancel: AbortController;
  buffers: Partial<Record<Effect, AudioBuffer>>;
  currentEffect?: AudioBufferSourceNode;
};

function readMusicPreference(key: string) {
  try { return localStorage.getItem(key) !== 'off'; }
  catch { return true; }
}

async function loadAudio(context: AudioContext, url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('无法加载百科音频');
  return context.decodeAudioData(await response.arrayBuffer());
}

async function loadLoop(context: AudioContext, volume: GainNode, signal: AbortSignal) {
  const buffer = await loadAudio(context, musicUrl, signal);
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
  const player = useRef<Player | null>(null);
  const level = playingRound ? .5 : .27;

  const dispose = useCallback(() => {
    player.current?.cancel.abort();
    void player.current?.context.close();
    player.current = null;
  }, []);

  const disableOnFailure = useCallback(() => {
    // 本次会话停播，保留学生主动选择的音乐偏好。
    musicEnabled.current = false;
    setEnabled(false);
    dispose();
  }, [dispose]);

  const syncPlayback = useCallback(() => {
    if (!musicEnabled.current || document.hidden) {
      // 静音或切到后台时丢弃短音效，恢复时只续播背景音乐。
      player.current?.currentEffect?.stop();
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
      const audio: Player = { context, volume, cancel, buffers: {} };
      player.current = audio;
      for (const name of Object.keys(effects) as Effect[]) {
        void loadAudio(context, effects[name].url, cancel.signal).then(buffer => {
          if (!cancel.signal.aborted) audio.buffers[name] = buffer;
        }).catch(() => { /* 单个音效不可用时仍保留其他音频和判题反馈 */ });
      }
      void context.resume().catch(() => {});
      void loadLoop(context, volume, cancel.signal).catch(() => {
        if (!cancel.signal.aborted) disableOnFailure();
      });
    } catch {
      disableOnFailure();
    }
  }, [disableOnFailure, level]);

  useEffect(() => dispose, [dispose]);
  useEffect(() => {
    syncPlayback();
    const audio = player.current;
    if (audio) audio.volume.gain.setTargetAtTime(level, audio.context.currentTime, .13);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => document.removeEventListener('visibilitychange', syncPlayback);
  }, [level, syncPlayback]);

  function playEffect(name: Effect) {
    const audio = player.current;
    const buffer = audio?.buffers[name];
    if (!musicEnabled.current || !audio || !buffer || document.hidden) return;
    const { context } = audio;
    if (context.state !== 'running') void context.resume().catch(() => {});
    audio.currentEffect?.stop();
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.value = effects[name].gain;
    source.connect(gain).connect(context.destination);
    source.onended = () => {
      if (audio.currentEffect === source) audio.currentEffect = undefined;
    };
    audio.currentEffect = source;
    source.start();
  }

  function toggle() {
    const next = !enabled;
    musicEnabled.current = next;
    setEnabled(next);
    syncPlayback();
    try { localStorage.setItem(key, next ? 'on' : 'off'); }
    catch { /* 存储受限时仍可在本次答题中切换音乐。 */ }
  }

  return { enabled, toggle, syncPlayback, playEffect };
}
