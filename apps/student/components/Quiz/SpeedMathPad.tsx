import React, { useEffect, useRef, useState } from 'react';
import { Delete, Eraser, Keyboard, PenLine } from 'lucide-react';
import { recognizeAnswer, type Ink, type Point } from './speedMathInk';

function Handwriting({ locked, onRead, onClear }: {
  locked: boolean; onRead: (value: string | null) => void; onClear: () => void;
}) {
  const [ink, setInk] = useState<Ink>([]);
  const pointer = useRef<number | null>(null);
  function point(e: React.PointerEvent<SVGSVGElement>): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
    return [p.x, p.y];
  }
  const extend = (strokes: Ink, p: Point) =>
    [...strokes.slice(0, -1), [...strokes[strokes.length - 1], p]];

  function finish(strokes: Ink) {
    pointer.current = null;
    setInk(strokes);
    onRead(recognizeAnswer(strokes));
  }

  return <div className="sm-writing" data-locked={locked}>
    {!ink.length && <span>在这里写答案</span>}
    <svg aria-label="手写完整答案"
      onPointerDown={e => {
        if (locked || pointer.current !== null || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = e.pointerId;
        onRead(null);
        setInk([...ink, [point(e)]]);
      }}
      onPointerMove={e => {
        if (pointer.current !== e.pointerId) return;
        const p = point(e);
        setInk(prev => extend(prev, p));
      }}
      onPointerUp={e => {
        if (pointer.current === e.pointerId) finish(extend(ink, point(e)));
      }}
      onPointerCancel={e => {
        if (pointer.current === e.pointerId) finish(ink.slice(0, -1));
      }}>
      {ink.map((stroke, i) => <polyline key={i} points={stroke.join(' ')} fill="none"
        stroke="#123e5c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>)}
    </svg>
    <button className="sm-erase" type="button" aria-label="清除手写答案"
      disabled={locked || !ink.length}
      onPointerDown={e => {
        // 按下就清除，避免等到抬手时已自动提交。
        if (e.isPrimary && e.button === 0) onClear();
      }}
      onClick={e => { if (e.detail === 0) onClear(); }}>
      <Eraser aria-hidden="true"/>
    </button>
  </div>;
}

type Props = {
  deadline: number; size: number; locked: boolean; keyboard: boolean;
  toggle: () => void; submit: (value: string) => void; onDemoCorrect: () => void;
};

export function SpeedMathPad({ deadline, size, locked, keyboard, toggle, submit, onDemoCorrect }: Props) {
  const [typed, setTyped] = useState('');
  const [reading, setReading] = useState<string | null>(null);
  const [revision, refresh] = useState(0);
  const clear = () => { setTyped(''); setReading(null); refresh(n => n + 1); };

  useEffect(() => {
    const value = keyboard ? typed : reading;
    if (locked || !value || (keyboard && value.length !== size)) return;
    // Allow a longer pause between digits. The recognizer never sees the answer.
    const pause = keyboard ? 100 : value.length < size ? 1400 : 680;
    const delay = Math.min(pause, deadline - Date.now() - 50);
    if (delay <= 0) { submit(value); return; }
    const timer = window.setTimeout(() => submit(value), delay);
    return () => window.clearTimeout(timer);
  }, [reading, typed, size, locked, keyboard, submit, deadline]);

  function type(value: string) {
    if (locked) return;
    setTyped(prev => value === '删除' ? prev.slice(0, -1) : (prev + value).slice(0, size));
  }

  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.repeat || locked || e.ctrlKey || e.altKey || e.metaKey) return;
      if (/^[0-9]$/.test(e.key)) {
        if (!keyboard) toggle();
        type(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        if (keyboard) type('删除'); else clear();
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  });

  return <div className="sm-pad">
    {!keyboard && <Handwriting key={revision} locked={locked} onRead={setReading} onClear={clear}/>}
    <div className="sm-tools">
      {keyboard ? <strong>数字键盘</strong> : <output aria-label="手写识别结果">
        {reading === null ? null : reading ? <>识别为 <b>{reading}</b></> : '没看清，请清除重写'}
      </output>}
      <button disabled={locked} onClick={() => { clear(); toggle(); }}>
        {keyboard ? <PenLine size={17}/> : <Keyboard size={18}/>}{keyboard ? '手写' : '键盘'}
      </button>
    </div>
    {keyboard && <output className="sm-answer-row" aria-label="当前答案">
      <strong>{typed.padEnd(size, '_').split('').join(' ')}</strong>
    </output>}
    {keyboard && <div className="sm-keys">
      {['1','2','3','4','5','6','7','8','9','清除','0','删除'].map(n =>
        <button key={n} disabled={locked} aria-label={n} onClick={() => n === '清除' ? clear() : type(n)}>
          {n === '删除' ? <Delete size={22}/> : n}
        </button>)}
    </div>}
    <button type="button" className="sm-demo-correct" disabled={locked}
      onClick={() => { clear(); onDemoCorrect(); }}>直接答对<small>（演示用）</small></button>
  </div>;
}
