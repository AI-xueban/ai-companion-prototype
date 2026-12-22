import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

const contactFormats = [/^1[3-9]\d{9}$/, /^[a-zA-Z][a-zA-Z0-9_-]{5,19}$/, /^[1-9]\d{4,11}$/, /^[^\s@]+@[^\s@]+\.[^\s@]+$/];
const promiseText = '我们将在 15 个工作日内联系你。';
const fieldStyle = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand focus:bg-white aria-[invalid=true]:border-red-500';
const primaryStyle = 'rounded-xl bg-brand hover:bg-brand-dark px-10 h-11 text-base font-bold text-white disabled:opacity-60';

function maskedContact(value: string) {
  const [account, domain] = value.split('@');
  return account.slice(0, 1) + '***' + (domain ? '@' + domain : account.slice(-3));
}

export function SupportMailboxPage({ onBack }: { onBack: () => void }) {
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [validate, setValidate] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'offline' | 'done'>('idle');
  const description = useRef<HTMLTextAreaElement>(null);
  const contactInput = useRef<HTMLInputElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const value = contact.trim();
  const invalidContact = !contactFormats.some(pattern => pattern.test(value));
  const busy = status === 'sending';
  const done = status === 'done';

  useEffect(() => {
    if (done) action.current?.focus();
    else backButton.current?.focus();
  }, [done]);

  useEffect(() => {
    if (!busy) return;
    // Local prototype only. Do not transmit or persist contact details.
    const timer = window.setTimeout(() => setStatus(navigator.onLine ? 'done' : 'offline'), 500);
    return () => window.clearTimeout(timer);
  }, [busy]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setValidate(true);
    if (!message.trim()) return description.current?.focus();
    if (invalidContact) return contactInput.current?.focus();
    backButton.current?.focus();
    setStatus('sending');
  }

  function handleKey(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onBack();
    }
    if (event.key !== 'Tab') return;
    if (busy || (event.shiftKey ? event.target === backButton.current : event.target === action.current)) {
      event.preventDefault();
      (busy || !event.shiftKey ? backButton : action).current?.focus();
    }
  }

  return (
    <section aria-labelledby="contact-title" onKeyDown={handleKey}
      className="absolute inset-0 z-[103] flex flex-col bg-[#F5F7FA] text-slate-900">
      <header className="flex h-16 shrink-0 items-center gap-3 bg-white px-5 border-b border-slate-100">
        <button ref={backButton} type="button" aria-label="返回设置中心" onClick={onBack}
          className="grid place-items-center w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200">
          <ArrowLeft size={20} />
        </button>
        <h2 id="contact-title" className="text-lg font-bold">客服信箱</h2>
      </header>
      {done ? (
        <div className="m-auto px-8 text-center">
          <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
          <h3 role="status" className="mt-3 font-bold text-xl">反馈已提交</h3>
          <p className="mt-2 text-sm text-slate-600">{promiseText}</p>
          <p className="mt-2 text-sm break-all">联系方式　{maskedContact(value)}</p>
          <p className="mt-3 mb-5 text-xs text-slate-500">本次演示未发送信息，不会收到回访。</p>
          <button ref={action} className={primaryStyle} type="button" onClick={onBack}>返回设置</button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} autoComplete="off" className="min-h-0 flex-1 flex flex-col">
          <div className="flex-1 min-h-0 px-6 pt-4 pb-3 overflow-y-auto overscroll-contain">
            <div className="rounded-2xl bg-white px-5 py-4">
              <div className="flex justify-between items-center mb-2">
                <label htmlFor="support-message" className="text-base font-bold">问题描述</label>
                <span className="text-xs text-slate-500">{message.length}/500</span>
              </div>
              <textarea ref={description} id="support-message" required maxLength={500} disabled={busy}
                className={fieldStyle + ' block resize-none h-32'} placeholder="请描述你遇到的问题或建议"
                value={message} onChange={e => setMessage(e.target.value)}
                aria-invalid={validate && !message.trim()} aria-describedby="support-message-error" />
              <div id="support-message-error" role="alert" className="text-xs text-red-600">
                {validate && !message.trim() && '请填写问题描述'}
              </div>
            </div>
            <div className="rounded-2xl bg-white px-5 py-4 mt-3">
              <label htmlFor="support-contact" className="block text-base font-bold mb-2">联系方式</label>
              <input ref={contactInput} id="support-contact" type="text" required disabled={busy}
                maxLength={254} autoCapitalize="none" spellCheck={false}
                aria-invalid={validate && invalidContact} aria-describedby="support-contact-hint support-contact-error"
                className={fieldStyle} placeholder="请输入联系方式" value={contact}
                onChange={e => setContact(e.target.value)} />
              <div id="support-contact-error" role="alert" className="text-xs text-red-600">
                {validate && invalidContact && (value ? '请检查联系方式格式' : '请填写联系方式')}
              </div>
              <p id="support-contact-hint" className="mt-2 text-xs text-slate-500">
                你可以填写手机号、微信号、QQ 号或邮箱。{promiseText}
              </p>
            </div>
          </div>
          <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-100 bg-white px-6 py-3">
            {status === 'offline' && <p role="alert" className="mr-auto text-sm text-red-600">网络连接失败，请联网后重试。</p>}
            <button type="submit" ref={action} disabled={busy} className={primaryStyle}>
              {busy ? '提交中…' : status === 'offline' ? '重新提交' : '提交反馈'}
            </button>
          </footer>
        </form>
      )}
    </section>
  );
}
