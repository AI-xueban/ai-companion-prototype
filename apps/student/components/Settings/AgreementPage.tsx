import React from 'react';
import { ArrowLeft } from 'lucide-react';

// Reading previews only. Replace with the approved documents before release.
export const agreements = [
  {
    title: '用户协议',
    sections: [
      ['账号使用', '请使用自己的学习账号，妥善保管密码和验证码。使用共用平板时，请先核对当前账号。'],
      ['学习内容', '拍摄作业时，请只拍需要批改的部分，避免拍入其他同学的个人信息。'],
      ['问题反馈', '使用中遇到问题，可打开「客服信箱」，说明遇到的情况并留下联系方式。'],
    ],
  },
  {
    title: '隐私政策',
    sections: [
      ['反馈信息', '在「客服信箱」中提交反馈时，请描述问题并留下联系方式。'],
      ['联系方式', '你留下的手机号、微信号、QQ 号或邮箱用于跟进本次反馈。请勿在问题描述中填写密码或验证码。'],
      ['隐私问题', '如有个人信息相关疑问，可以和家长一起通过「客服信箱」提交问题。'],
    ],
  },
  {
    title: '儿童/未成年人个人信息保护规则',
    sections: [
      ['共同了解服务', '建议家长与孩子一起阅读《用户协议》和《隐私政策》，了解学习功能与个人信息的使用方式。'],
      ['陪伴使用', '帮助孩子核对登录账号，合理安排学习和休息时间。拍照前提醒孩子检查画面内容。'],
      ['协助反馈', '孩子需要帮助时，家长可以一起填写「客服信箱」。如需留下家长的联系方式，请先征得家长同意。'],
    ],
  },
] as const;

export type Agreement = typeof agreements[number];

export function AgreementPage({ agreement, onBack, backLabel = '返回设置中心' }: {
  agreement: Agreement; onBack: () => void; backLabel?: string;
}) {
  const back = React.useRef<HTMLButtonElement>(null);
  const content = React.useRef<HTMLElement>(null);

  return (
    <section aria-labelledby="agreement-title"
      className="absolute inset-0 z-[103] flex flex-col bg-white text-slate-900"
      onKeyDown={event => {
        if (event.key !== 'Tab') return;
        if (event.shiftKey && event.target === back.current) {
          event.preventDefault();
          content.current?.focus();
        } else if (!event.shiftKey && event.target === content.current) {
          event.preventDefault();
          back.current?.focus();
        }
      }}>
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-100 px-5">
        <button autoFocus ref={back} type="button" aria-label={backLabel} onClick={onBack}
          className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 hover:bg-slate-200">
          <ArrowLeft size={20} />
        </button>
        <h2 id="agreement-title" className="text-lg font-bold">{agreement.title}</h2>
        <span className="ml-auto text-xs text-slate-500">阅读示例，正式文本待提供</span>
      </header>
      <article ref={content} tabIndex={0} aria-label={agreement.title + '正文'}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-indigo-400 focus-visible:-outline-offset-2">
        <div className="mx-auto max-w-[680px] space-y-6 px-6 py-7">
          {agreement.sections.map(([title, text], index) => (
            <section key={title}>
              <h3 className="mb-2 text-base font-bold">{index + 1}. {title}</h3>
              <p className="text-[15px] leading-7 text-slate-700">{text}</p>
            </section>
          ))}
        </div>
      </article>
    </section>
  );
}
