import React, { useEffect, useState } from 'react';

type Challenge = typeof import('./EncyclopediaChallenge')['EncyclopediaChallenge'];

// 进入后才加载万题题库。每次重试重新发起加载，退出后忽略上一次的结果。
export function EncyclopediaEntry({ player, onClose }: { player: string; onClose: () => void }) {
  const [Game, setGame] = useState<Challenge | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    import('./EncyclopediaChallenge').then(
      module => { if (active) setGame(() => module.EncyclopediaChallenge); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [attempt]);

  if (Game) return <Game player={player} onClose={onClose}/>;
  return <div className="absolute inset-0 z-[700] grid place-items-center bg-sky-100 text-xl font-bold text-blue-950">
    {failed ? <section role="alertdialog" aria-label="题目加载失败" className="rounded-3xl bg-white p-8 text-center shadow-xl">
      <h2>题目加载失败，请重试</h2>
      <div className="mt-6 flex items-center justify-center gap-6">
        <button className="px-4 py-2 text-blue-700" onClick={onClose}>返回</button>
        <button className="rounded-full bg-blue-600 px-8 py-2 text-white" onClick={() => {
          setFailed(false);
          setAttempt(n => n + 1);
        }}>重试</button>
      </div>
    </section> : <p role="status">正在打开百问百科…</p>}
  </div>;
}
