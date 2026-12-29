import React, { useEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';

type Props = {
  disabled: boolean;
  onRecordingChange: (active: boolean) => void;
  onResult: (text: string) => void;
};

const LIMIT_SECONDS = 60;

export function TopicVoiceInput({ disabled, onRecordingChange, onResult }: Props) {
  const timer = useRef<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const recording = seconds > 0;

  function clearTimer() {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  }

  useEffect(() => clearTimer, []);

  function finish() {
    if (timer.current === null) return;
    clearTimer();
    setSeconds(0);
    onRecordingChange(false);
    onResult('我想练习在餐厅用英语点餐。');
  }

  function toggleRecording() {
    if (timer.current !== null) return finish();
    const deadline = Date.now() + LIMIT_SECONDS * 1000;
    setSeconds(LIMIT_SECONDS);
    onRecordingChange(true);
    timer.current = window.setInterval(() => {
      const remaining = Math.ceil((deadline - Date.now()) / 1000);
      if (remaining <= 0) finish();
      else setSeconds(remaining);
    }, 200);
  }

  return <div className="es-topic-voice">
    {recording && <>
      <span aria-hidden="true" className="es-topic-wave">
        {[8, 14, 21, 12, 18, 10, 6].map((height, i) =>
          <i key={i} style={{ height, animationDelay: -i * 0.13 + 's' }} />)}
      </span>
      <span role="status" className={seconds <= 10 ? 'es-topic-countdown' : undefined}>
        {seconds <= 10 ? '剩余 ' + seconds + ' 秒' : '正在聆听，点击结束'}
      </span>
    </>}
    <button type="button" className="es-topic-mic" disabled={disabled}
      aria-label={recording ? '结束录音' : '语音输入'} aria-pressed={recording}
      onClick={toggleRecording}>
      {recording ? <span className="es-topic-stop" /> : <Mic size={22} />}
    </button>
  </div>;
}
