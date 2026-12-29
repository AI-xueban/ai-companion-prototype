import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';

// 浏览器预览只演示 App 的统一断网弹窗和联网入口，不修改设备设置。
export function NetworkDialogPreview({dismiss,simulateOnline}:{dismiss:()=>void;simulateOnline:()=>void}) {
  const dialog=React.useRef<HTMLDialogElement>(null);
  const [settings,open]=React.useState(false);
  React.useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={dialog} aria-labelledby="network-preview-title" className="m-auto w-[360px] max-w-[90vw] rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-black/40"
    onCancel={e=>{e.preventDefault();dismiss()}}>
    <div className="flex items-center gap-3">
      {settings?<Wifi size={24} className="text-blue-600"/>:<WifiOff size={24} className="text-slate-500"/>}
      <h2 id="network-preview-title" className="text-lg font-bold">{settings?'网络设置':'网络已断开'}</h2>
    </div>
    <p className="mt-3 text-sm leading-6 text-slate-600">{settings?'此处模拟设备网络设置。连接网络后会自动返回。':'请检查网络连接。'}</p>
    <div className="mt-6 flex justify-end gap-3 text-sm font-semibold">
      <button className="rounded-xl px-4 py-2.5 text-slate-600 hover:bg-slate-100" onClick={dismiss}>{settings?'返回应用':'取消'}</button>
      {!settings?<button className="rounded-xl bg-blue-600 px-4 py-2.5 text-white" onClick={()=>open(true)}>设置联网</button>
        :APP_CONFIG.features.demoControls&&<button className="rounded-xl bg-blue-600 px-4 py-2.5 text-white" onClick={simulateOnline}>模拟联网</button>}
    </div>
  </dialog>
}
