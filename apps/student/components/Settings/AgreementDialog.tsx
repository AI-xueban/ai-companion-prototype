import React from 'react';
import { FileText, HeartHandshake, ShieldCheck, X } from 'lucide-react';

// Reading previews only. Replace with the approved documents before release.
export const agreements = [
  {
    title: '用户协议',
    icon: FileText,
    sections: [
      ['账号使用', '请使用自己的学习账号，妥善保管密码和验证码。使用共用平板时，请先核对当前账号。'],
      ['学习内容', '拍摄作业时，请只拍需要批改的部分，避免拍入其他同学的个人信息。'],
      ['问题反馈', '使用中遇到问题，可打开「客服信箱」，说明遇到的情况并留下联系方式。'],
    ],
  },
  {
    title: '隐私政策',
    icon: ShieldCheck,
    sections: [
      ['反馈信息', '在「客服信箱」中提交反馈时，请描述问题并留下联系方式。'],
      ['联系方式', '你留下的手机号、微信号、QQ 号或邮箱用于跟进本次反馈。请勿在问题描述中填写密码或验证码。'],
      ['隐私问题', '如有个人信息相关疑问，可以和家长一起通过「客服信箱」提交问题。'],
    ],
  },
  {
    title: '家长监护说明',
    icon: HeartHandshake,
    sections: [
      ['共同了解服务', '建议家长与孩子一起阅读《用户协议》和《隐私政策》，了解学习功能与个人信息的使用方式。'],
      ['陪伴使用', '帮助孩子核对登录账号，合理安排学习和休息时间。拍照前提醒孩子检查画面内容。'],
      ['协助反馈', '孩子需要帮助时，家长可以一起填写「客服信箱」。如需留下家长的联系方式，请先征得家长同意。'],
    ],
  },
] as const;

export type Agreement = typeof agreements[number];

export function AgreementDialog({ agreement, onClose }: { agreement: Agreement; onClose: () => void }) {
  const close = React.useRef<HTMLButtonElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  return (
    <div className="absolute inset-0 z-[103] bg-slate-950/40 grid place-items-center p-5">
      <section role="dialog" aria-modal="true" aria-labelledby="agreement-title"
        className="flex flex-col w-full max-w-[540px] max-h-[440px] bg-white rounded-3xl overflow-hidden text-slate-900"
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            onClose();
          }
          if (event.key === 'Tab') {
            event.preventDefault();
            (event.target === close.current ? content : close).current?.focus();
          }
        }}>
        <header className="shrink-0 flex items-center px-6 py-4 gap-2 border-b border-slate-100">
          <agreement.icon size={21} className="text-brand" />
          <h3 id="agreement-title" className="font-bold text-lg">{agreement.title}</h3>
          <button autoFocus type="button" ref={close} onClick={onClose} aria-label={'关闭' + agreement.title}
            className="ml-auto grid place-items-center w-9 h-9 rounded-full text-slate-500 hover:bg-slate-100">
            <X size={20} />
          </button>
        </header>
        <div ref={content} tabIndex={0} className="min-h-0 overflow-y-auto overscroll-contain px-6 py-5 space-y-4 text-sm leading-relaxed">
          <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">阅读示例，仅供原型预览，正式文本待提供。</p>
          {agreement.sections.map(([title, text]) => (
            <div key={title}>
              <h4 className="font-bold mb-1">{title}</h4>
              <p className="text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
