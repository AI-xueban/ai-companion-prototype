import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { ArrowLeft, Download, RefreshCw, Trash2 } from 'lucide-react';
import type { ThirdPartyApp } from '../../data/thirdPartyApps';
import { HomeToolIcon } from './HomeToolIcon';

// 内置应用只提供启动入口，不进入第三方安装、升级或卸载流程。
const builtIns = ['成语闯关', '百问百科', '速算闯关'] as const;
export type BuiltInApp = typeof builtIns[number];

interface MoreAppsPageProps {
  isOpen: boolean;
  hidden: boolean;
  apps: ThirdPartyApp[];
  onClose: () => void;
  onOpenBuiltIn: (title: BuiltInApp) => void;
  onPrepareIdioms: () => void;
}

type AppAction = 'install' | 'update' | 'open';
type Transfer = { progress: number; action: 'install' | 'update' };

function getAppAction(app: ThirdPartyApp): AppAction {
  if (!app.installed) return 'install';
  if (app.enabled !== false && app.latestVersion && app.installedVersion !== app.latestVersion) return 'update';
  return 'open';
}

function actionLabel(action: AppAction) { return action === 'install' ? '安装' : '更新'; }

export function MoreAppsPage({ isOpen, hidden, apps, onClose, onOpenBuiltIn, onPrepareIdioms }: MoreAppsPageProps) {
  const [webViewApp, setWebViewApp] = React.useState<ThirdPartyApp | null>(null);
  const [nativeApp, setNativeApp] = React.useState<ThirdPartyApp | null>(null);
  const [pendingUninstall, setPendingUninstall] = React.useState<ThirdPartyApp | null>(null);
  const [localApps, setLocalApps] = React.useState(apps);
  const [transfers, setTransfers] = React.useState<Record<string, Transfer>>({});
  React.useEffect(() => { const timer = window.setInterval(() => { setTransfers((current) => { const next = { ...current }; Object.entries(next).forEach(([id, transfer]) => { const progress = Math.min(100, transfer.progress + 5); if (progress >= 100) { const item = localApps.find((app) => app.id === id); if (item) setLocalApps((apps) => apps.map((app) => app.id === id ? { ...app, installed: true, installedVersion: app.latestVersion } : app)); delete next[id]; } else next[id] = { ...transfer, progress }; }); return next; }); }, 700); return () => window.clearInterval(timer); }, [localApps]);
  const visibleApps = localApps.filter((app) => app.enabled !== false || app.installed);
  const installedApps = visibleApps.filter((app) => getAppAction(app) === 'open');
  const updateApps = visibleApps.filter((app) => getAppAction(app) === 'update');
  const uninstalledApps = visibleApps.filter((app) => getAppAction(app) === 'install');
  const openApp = (app: ThirdPartyApp) => { if (app.type === 'web') { setWebViewApp(app); return; } setNativeApp(app); };

  const startTransfer = (app: ThirdPartyApp) => { const action = getAppAction(app); if (action === 'open') return openApp(app); setTransfers((current) => ({ ...current, [app.id]: { progress: 0, action } })); };
  const uninstallApp = (app: ThirdPartyApp) => {
    setTransfers((current) => {
      const next = { ...current };
      delete next[app.id];
      return next;
    });
    setLocalApps((current) => current.map((item) => item.id === app.id
      ? { ...item, installed: false, installedVersion: undefined }
      : item));
    setPendingUninstall(null);
  };

  const renderAppCard = (app: ThirdPartyApp) => {
    const action = getAppAction(app);
    const transfer = transfers[app.id];
    const openable = Boolean(app.installed) && !transfer;
    return (
      <div key={app.id} role={openable ? 'button' : undefined} tabIndex={openable ? 0 : undefined} onClick={() => openable ? openApp(app) : undefined} onKeyDown={(event) => { if (openable && (event.key === 'Enter' || event.key === ' ')) openApp(app); }} className={`min-h-[138px] px-2 py-3 flex flex-col items-center justify-center rounded-2xl border border-indigo-100/80 bg-white/90 shadow-[0_4px_14px_rgba(55,65,120,0.06)] ${openable ? 'cursor-pointer transition-all hover:border-indigo-200 hover:bg-white' : ''}`}>
        <span className={`h-12 w-12 text-base flex items-center justify-center rounded-[14px] bg-gradient-to-br from-indigo-300 to-violet-500 font-black text-white shadow-[0_5px_12px_rgba(99,102,241,0.23)]`}>{app.icon || app.name.slice(0, 1)}</span>
        <span className="mt-1.5 text-[12px] font-bold text-slate-700">{app.name}</span>
        {transfer ? <><div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${transfer.progress}%` }} /></div><span className="mt-1 text-[9px] text-slate-400">{`${transfer.action === 'install' ? '安装' : '更新'}中 ${transfer.progress}%`}</span></> : <div className="mt-1 flex items-center justify-center gap-1">{action !== 'open' && <button type="button" onClick={(event) => { event.stopPropagation(); startTransfer(app); }} className="flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-medium text-slate-500 hover:bg-slate-100"><span>{action === 'install' ? <Download size={10} /> : <RefreshCw size={10} />}</span>{actionLabel(action)}</button>}{app.installed && <button type="button" aria-label={`卸载${app.name}`} title="卸载" onClick={(event) => { event.stopPropagation(); setPendingUninstall(app); }} className="flex h-6 w-6 items-center justify-center rounded-md border border-red-100 bg-red-50 text-red-500 hover:bg-red-100"><Trash2 size={11} /></button>}</div>}
      </div>
    );
  };
  if (!isOpen) return null;

  const renderSection = (title: string, sectionApps: ThirdPartyApp[], fixed: readonly BuiltInApp[] = []) => {
    const count = fixed.length + sectionApps.length;
    return (
      <section className="mb-6 last:mb-0" aria-label={title}>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-indigo-500" />
          <h3 className="text-sm font-black text-slate-700">{title}</h3>
          <span className="text-[11px] font-bold text-slate-400">{count}</span>
        </div>
        {count ? (
          <div className="grid grid-cols-3 gap-3 md:grid-cols-5">
            {fixed.map(name => (
              <button key={name} type="button" onClick={() => onOpenBuiltIn(name)}
                onPointerEnter={name === '成语闯关' ? onPrepareIdioms : undefined}
                onFocus={name === '成语闯关' ? onPrepareIdioms : undefined}
                className="flex min-h-[138px] flex-col items-center justify-center gap-2 rounded-2xl border border-indigo-100/80 bg-white/90 px-2 py-3 shadow-[0_4px_14px_rgba(55,65,120,0.06)] transition hover:border-indigo-300 hover:bg-white active:scale-95">
                <HomeToolIcon title={name} />
                <span className="text-sm font-bold text-slate-700">{name}</span>
              </button>
            ))}
            {sectionApps.map(renderAppCard)}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-indigo-100 bg-white/50 py-5 text-center text-xs text-slate-400">暂无应用</div>
        )}
      </section>
    );
  };

  return createPortal(
    <div hidden={hidden}>
      <section aria-label="更多应用" className="absolute inset-0 z-[820] flex flex-col overflow-hidden bg-[#f8f8ff] text-slate-800">
        <header className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-indigo-100 bg-white/90 px-5 py-4">
          <button type="button" onClick={onClose} className="flex items-center gap-1 justify-self-start rounded-full px-2 py-1 text-sm font-bold text-indigo-600 hover:bg-indigo-50">
            <ArrowLeft size={18} />返回
          </button>
          <h2 className="text-base font-black">更多应用</h2>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {renderSection('已安装', installedApps, builtIns)}
          {renderSection('待更新', updateApps)}
          {renderSection('未安装', uninstalledApps)}
        </div>
      </section>
      <AnimatePresence>
        {pendingUninstall && (
          <>
            <motion.button type="button" aria-label="关闭卸载确认" onClick={() => setPendingUninstall(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[920] bg-black/45" />
            <motion.div role="dialog" aria-modal="true" aria-labelledby="uninstall-title" initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }} className="absolute left-1/2 top-1/2 z-[930] w-[min(320px,86vw)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 text-center shadow-2xl">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-500"><Trash2 size={20} /></span>
              <h3 id="uninstall-title" className="mt-3 text-base font-black text-slate-800">确认卸载{pendingUninstall.name}？</h3>
              <p className="mt-1 text-xs text-slate-500">卸载后仍可重新安装。</p>
              <div className="mt-5 flex justify-center gap-3">
                <button type="button" onClick={() => setPendingUninstall(null)} className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">取消</button>
                <button type="button" onClick={() => uninstallApp(pendingUninstall)} className="rounded-lg bg-red-500 px-5 py-2 text-sm font-bold text-white hover:bg-red-600">确认卸载</button>
              </div>
            </motion.div>
          </>
        )}
        {nativeApp && (
          <motion.section initial={{ opacity: 0, scale: 0.99 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.99 }} className="absolute inset-0 z-[910] overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-violet-100">
            <button type="button" onClick={() => setNativeApp(null)} aria-label="返回更多应用" className="group absolute left-0 top-1/2 z-10 flex h-14 w-12 -translate-y-1/2 items-center overflow-hidden rounded-r-2xl border border-l-0 border-indigo-200 bg-white/95 text-indigo-600 shadow-lg transition-all duration-300 ease-out hover:w-28">
              <span className="flex h-full w-12 shrink-0 items-center justify-center"><ArrowLeft size={20} /></span>
              <span className="whitespace-nowrap pr-4 text-sm font-bold opacity-0 transition-opacity delay-75 duration-200 group-hover:opacity-100">返回</span>
            </button>
            <div className="flex h-full flex-col">
              <header className="flex h-16 items-center gap-3 border-b border-indigo-100 bg-white/80 px-6 backdrop-blur-xl">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 font-black text-white shadow">{nativeApp.icon || nativeApp.name.slice(0, 1)}</span>
                <div><h1 className="text-base font-black text-slate-800">{nativeApp.name}</h1><p className="text-[11px] text-slate-400">第三方应用 · 模拟软件页面</p></div>
              </header>
              <main className="flex flex-1 items-center justify-center p-8">
                <div className="w-full max-w-xl rounded-[32px] border border-white bg-white/80 p-8 text-center shadow-[0_24px_70px_rgba(79,70,229,0.15)] backdrop-blur-xl">
                  <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-gradient-to-br from-indigo-400 to-violet-600 text-3xl font-black text-white shadow-xl">{nativeApp.icon || nativeApp.name.slice(0, 1)}</span>
                  <h2 className="mt-5 text-2xl font-black text-slate-800">欢迎使用{nativeApp.name}</h2>
                  <p className="mt-2 text-sm text-slate-500">这是用于原型演示的模拟软件页面。</p>
                  <div className="mt-7 grid grid-cols-3 gap-3">
                    {['首页', '消息', '我的'].map((label, index) => <div key={label} className="rounded-2xl bg-indigo-50 px-3 py-5"><span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-black text-indigo-500 shadow-sm">{index + 1}</span><p className="mt-2 text-xs font-bold text-slate-600">{label}</p></div>)}
                  </div>
                </div>
              </main>
            </div>
          </motion.section>
        )}
        {webViewApp && (<motion.section initial={{opacity:0}} animate={{opacity:1}} className="absolute inset-0 z-[900] flex flex-col bg-slate-50"><div className="flex h-14 items-center gap-3 border-b bg-white px-4"><button type="button" onClick={() => setWebViewApp(null)} aria-label="返回更多应用" className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600"><ArrowLeft size={20}/></button><span className="font-bold">{webViewApp.name}</span></div><div className="flex-1 p-6"><div className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow"><div className="text-xs text-slate-400">网页应用 · WebView 模拟页面</div><h1 className="mt-4 text-2xl font-black text-indigo-700">{webViewApp.name}</h1><p className="mt-3 text-sm text-slate-500">这是第三方网页应用模拟页面。</p></div></div></motion.section>)}
      </AnimatePresence>
    </div>,
    document.getElementById('app-viewport') || document.body
  );
}
