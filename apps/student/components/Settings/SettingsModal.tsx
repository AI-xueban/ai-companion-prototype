import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, LayoutGrid, Mail, UserRound } from 'lucide-react';
import { AgreementPage, agreements, type Agreement } from './AgreementPage';
import { SupportMailboxPage } from './SupportMailboxPage';
import { studentThemes, type StudentTheme } from '../../services/studentLoginDemo';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  studentName: string;
  grade: string;
  theme: StudentTheme;
  onThemeChange: (theme: StudentTheme) => void;
}

type Panel = 'mail' | 'logout' | 'return' | Agreement;
const row = 'flex w-full shrink-0 items-center rounded-full bg-white/90 pl-3 pr-5 text-left text-slate-800';

function RowTitle({ icon: Icon, color, children }: {
  icon: typeof Mail;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <span className="flex w-[26%] shrink-0 items-center gap-3 border-r border-slate-200 text-[15px] font-semibold">
      <span className={'grid h-8 w-8 place-items-center rounded-full ' + color}><Icon size={18} /></span>
      {children}
    </span>
  );
}

export function SettingsModal({ isOpen, onClose, onLogout, studentName, grade, theme, onThemeChange }: SettingsModalProps) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  React.useLayoutEffect(() => {
    if (!isOpen) {
      setPanel(null);
      return;
    }
    previousFocus.current = document.activeElement as HTMLElement;
    back.current?.focus({ preventScroll: true });
    return () => previousFocus.current?.focus({ preventScroll: true });
  }, [isOpen]);

  if (!isOpen) return null;
  const open = (next: Panel) => (event: React.MouseEvent<HTMLButtonElement>) => {
    trigger.current = event.currentTarget;
    setPanel(next);
  };
  const returnToSettings = () => {
    setPanel(null);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  };
  const logout = panel === 'logout';
  const agreement = typeof panel === 'object' ? panel : null;
  const showPage = panel === 'mail' || !!agreement;

  return createPortal(
    <section aria-label="设置中心" className="absolute inset-0 z-[101] pointer-events-auto text-slate-900"
      style={{ background: theme === '嫦娥版本'
        ? 'linear-gradient(120deg, #f2efff 0%, #e7eaff 48%, #e2efff 100%)'
        : 'linear-gradient(120deg, #e5f5ff, #f0faff 50%, #e5f7f4)' }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.stopPropagation();
        if (panel) returnToSettings();
        else onClose();
      }}>
      <div inert={!!panel} className={showPage ? 'hidden' : 'flex h-full flex-col px-5 pt-3 pb-4'}>
        <header className="flex h-10 items-center gap-2">
          <button type="button" ref={back} aria-label="关闭设置中心" onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/80 hover:bg-white">
            <ChevronLeft size={21} />
          </button>
          <h2 className="text-base font-bold">设置中心</h2>
          <button type="button" aria-haspopup="dialog" onClick={open('logout')}
            className="ml-auto rounded-full bg-white/80 px-5 py-2 text-sm hover:bg-white">退出登录</button>
        </header>

        <div className="mt-5 flex flex-col gap-4">
          <div className={row + ' h-16'}>
            <RowTitle icon={UserRound} color="bg-violet-100 text-violet-600">学生信息</RowTitle>
            <div className="ml-6 flex min-w-0 items-center gap-6">
              <strong className="max-w-[150px] truncate text-[15px]" title={studentName}>{studentName}</strong>
              <div className="text-xs leading-5 text-slate-600">
                <p>班级：北京市第三中学 · {grade} · 2班</p>
                <p>138****8000</p>
              </div>
            </div>
          </div>
          <div className={row + ' h-12'}>
            <RowTitle icon={LayoutGrid} color="bg-orange-100 text-orange-600">主题选择</RowTitle>
            <div role="radiogroup" aria-label="主题选择" className="ml-6 grid flex-1 grid-cols-2">
              {[...studentThemes].reverse().map(item => (
                <label key={item} className="flex h-11 cursor-pointer items-center gap-2 text-sm">
                  <input type="radio" name="settings-theme" className="peer sr-only" value={item}
                    checked={theme === item} onChange={() => onThemeChange(item)} />
                  <span className="grid h-5 w-5 place-items-center rounded-full border border-indigo-400 text-white peer-checked:border-indigo-600 peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-300 peer-focus-visible:ring-offset-2">
                    {theme === item && <Check size={13} strokeWidth={3} />}
                  </span>
                  {item}
                </label>
              ))}
            </div>
          </div>
          <button type="button" aria-label="客服信箱" onClick={open('mail')} className={row + ' h-12 hover:bg-white'}>
            <RowTitle icon={Mail} color="bg-sky-100 text-sky-600">客服信箱</RowTitle>
            <span className="ml-6 text-sm text-slate-600">发送意见和反馈</span>
            <ChevronRight size={18} className="ml-auto text-slate-500" />
          </button>
          <button type="button" aria-haspopup="dialog" onClick={open('return')}
            className="mt-2 h-12 w-full rounded-full bg-indigo-600 text-lg font-bold text-white hover:bg-indigo-700">
            归还设备
          </button>
        </div>
        <footer className="mt-auto pb-2 text-center">
          <nav aria-label="协议与隐私" className="flex items-center justify-center text-[13px] text-slate-600">
            {agreements.map((item, index) => (
              <React.Fragment key={item.title}>
                {index > 0 && <span aria-hidden="true" className="h-3 w-px bg-slate-400/60" />}
                <button type="button" onClick={open(item)}
                  className="h-11 w-[216px] rounded-lg hover:text-indigo-700 active:bg-white/50 focus-visible:ring-2 focus-visible:ring-indigo-500">
                  {item.title}
                </button>
              </React.Fragment>
            ))}
          </nav>
          <p className="text-xs tracking-wide text-slate-500"><span className="sr-only">当前版本 </span>V2.1.4</p>
        </footer>
      </div>
      {panel === 'mail' && <SupportMailboxPage onBack={returnToSettings} />}
      {agreement && <AgreementPage agreement={agreement} onBack={returnToSettings} />}
      {(logout || panel === 'return') && (
        <div className="absolute inset-0 grid place-items-center bg-slate-950/40">
          <div role="dialog" aria-modal="true" aria-labelledby="device-action-title" className="w-[360px] rounded-2xl bg-white p-6">
            <h3 id="device-action-title" className="text-lg font-bold">{logout ? '确认退出登录？' : '归还设备'}</h3>
            <p className="my-4 text-sm leading-6 text-slate-600">
              {logout ? '退出后将返回登录页。' : '请在柜机上选择「还」，再将平板上的设备二维码对准扫描口。当前原型未连接柜机，无法生成归还码。'}
            </p>
            <div className="flex justify-end gap-3">
              <button type="button" autoFocus className="rounded-xl bg-slate-100 px-5 py-2 text-sm font-bold" onClick={returnToSettings}>
                {logout ? '取消' : '我知道了'}
              </button>
              {logout && <button type="button" onClick={onLogout} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white">确认退出</button>}
            </div>
          </div>
        </div>
      )}
    </section>,
    document.getElementById('app-viewport') || document.getElementById('modal-root') || document.body,
  );
}
