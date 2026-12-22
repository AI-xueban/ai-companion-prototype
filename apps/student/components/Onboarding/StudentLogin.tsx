import React, { useRef, useState } from 'react';
import { Bot, ChevronDown, CircleX, Eye, EyeOff, Sparkle, Star, X } from 'lucide-react';
import boy from '../../assets/boy_v0.1-removebg-preview.png';
import girl from '../../assets/girl_v0.1-removebg-preview.png';
import { AgreementPage, agreements, type Agreement } from '../Settings/AgreementPage';
import {
  loginStudent, setInitialPassword, studentThemes, updateLoginRecord,
  type StudentIdentity, type StudentProfile, type StudentTheme,
} from '../../services/studentLoginDemo';
import './studentLogin.css';

type Step = 'login' | 'password' | 'profile';
type Props = {
  grade: string;
  onEnter: (profile: StudentProfile, needsCalibration: boolean) => void;
};

function PasswordField({ label, value, change, current = false }: {
  label: string; value: string; change: (value: string) => void; current?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="login-field">
      <input aria-label={label} placeholder={'请输入' + label} value={value} type={visible ? 'text' : 'password'}
        autoComplete={current ? 'current-password' : 'new-password'} onChange={e => change(e.target.value)} />
      <button type="button" aria-label={(visible ? '隐藏' : '显示') + label} onClick={() => setVisible(!visible)}>
        {visible ? <Eye size={16} /> : <EyeOff size={16} />}
      </button>
    </div>
  );
}

export function StudentLogin({ grade, onEnter }: Props) {
  const [step, setStep] = useState<Step>('login');
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [pendingConsent, setPendingConsent] = useState<boolean | null>(null);
  const confirming = pendingConsent !== null;
  const submitButton = useRef<HTMLButtonElement>(null);
  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const link = useRef<HTMLButtonElement | null>(null);
  const [identity, setIdentity] = useState<StudentIdentity>();
  const [theme, setTheme] = useState<StudentTheme | ''>('');
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const login = step === 'login';
  const ready = login ? id.trim() && password && agreed
    : step === 'password' ? password && confirm : nickname.trim() && identity && theme;

  React.useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [message]);

  function back() {
    setAgreement(null);
    requestAnimationFrame(() => link.current?.focus());
  }

  function dismissConsent() {
    setPendingConsent(null);
    requestAnimationFrame(() => submitButton.current?.focus());
  }

  function renderConsent(checked: boolean, change: (checked: boolean) => void) {
    return (
      <div className="login-agreements">
        <label><input type="checkbox" checked={checked} onChange={e => change(e.target.checked)} />我已阅读并同意</label>
        {agreements.map((item, index) => <React.Fragment key={item.title}>
          {index === 2 && '及'}
          <button type="button" onClick={e => {
            link.current = e.currentTarget;
            setAgreement(item);
            setMessage('');
          }}>《{item.title}》</button>
        </React.Fragment>)}
      </div>
    );
  }

  async function submit() {
    if (busy || agreement) return;
    setMessage('');
    if (login && !agreed) {
      if (!pendingConsent) return setPendingConsent(false);
      setAgreed(true);
      dismissConsent();
    }
    if (login && !id.trim()) return setMessage('请输入学号');
    if (login && !password) return setMessage('请输入密码');
    if (step === 'password') {
      if (!/^[a-zA-Z0-9]{6,10}$/.test(password) || !/[0-9]/.test(password) || !/[a-zA-Z]/.test(password))
        return setMessage('新密码需为 6–10 位，包含数字和字母');
      if (password !== confirm) return setMessage('两次输入的密码不一致');
    }
    if (!navigator.onLine) return setMessage('网络异常，请检查网络设置后重试');
    setBusy(true);
    try {
      if (login) {
        const account = await loginStudent(id.trim(), password);
        if (!account) return setMessage('账号或密码错误');
        setPassword('');
        if (account.first) setStep('password');
        else if (!account.profile) setStep('profile');
        else onEnter(account.profile, !account.calibrated);
      } else if (step === 'password') {
        const saved = await setInitialPassword(password);
        setPassword('');
        setConfirm('');
        if (!saved) {
          setAgreed(false);
          setStep('login');
          return setMessage('密码已修改，请用新密码登录');
        }
        setStep('profile');
      } else {
        if (!identity || !nickname.trim() || !theme) return setMessage('请选择身份、填写昵称并选择主题');
        const profile = { identity, nickname: nickname.trim(), theme };
        updateLoginRecord({ profile });
        onEnter(profile, true);
      }
    } catch {
      setMessage('无法读取或保存本机资料，请检查浏览器设置后重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="student-login" aria-label="学生登录" onKeyDown={e => {
      if (e.key !== 'Escape') return;
      if (agreement) back();
      else if (confirming) dismissConsent();
    }}>
      <div className="login-stage" hidden={!!agreement}>
        {login && <>
          <div className="login-orb" /><Sparkle className="login-star" fill="currentColor" />
          <div className="login-greeting">
            <strong>Hi <Sparkle size={19} fill="currentColor" /></strong>
            <h1>欢迎来到小晤空间</h1>
            <div className="login-hero" aria-hidden="true"><Star fill="currentColor" /></div>
          </div>
        </>}
        <form key={step} inert={confirming} aria-hidden={confirming} className={'login-sheet login-' + step}
          onSubmit={e => { e.preventDefault(); if (!confirming) void submit(); }} onChange={() => setMessage('')}>
          <fieldset disabled={busy}>
            {login ? <>
              <p className="login-intro"><Bot size={28} />我是你的AI智能学伴，赶快登录体验吧～</p>
              <label htmlFor="student-id">学号</label>
              <div className="login-field"><input id="student-id" placeholder="请输入学号" autoComplete="username"
                value={id} onChange={e => setId(e.target.value)} /></div>
              <label>密码</label>
              <PasswordField label="密码" value={password} change={setPassword} current />
              <div className="login-reset">
                {id.trim() && <button type="button" onClick={() => setMessage('请联系班主任或任课老师重置密码')}>重置密码？</button>}
              </div>
            </> : step === 'password' ? <>
              <h1>设置新密码 <Sparkle size={15} fill="currentColor" /></h1>
              <PasswordField label="新密码" value={password} change={setPassword} />
              <PasswordField label="确认新密码" value={confirm} change={setConfirm} />
              <p className="login-note">密码由 6–10 位数字、字母组成，请勿与旧密码过于相似</p>
            </> : <>
              <h1>同学，你好！<Sparkle size={15} fill="currentColor" /></h1>
              <p className="login-note">请告诉小晤怎么称呼你</p>
              <span className="login-label">选择身份</span>
              <div className="login-pair" role="radiogroup" aria-label="选择身份">
                {(['boy', 'girl'] as const).map(item => (
                  <label key={item} className="login-identity">
                    <img src={item === 'boy' ? boy : girl} alt="" />
                    <input type="radio" name="identity" aria-label={item === 'boy' ? '男生' : '女生'}
                      checked={identity === item} onChange={() => setIdentity(item)} />
                  </label>
                ))}
              </div>
              <div className="login-pair">
                <div>
                  <label className="login-label" htmlFor="student-nick">昵称</label>
                  <div className="login-field">
                    <input id="student-nick" placeholder="请输入昵称" value={nickname} onChange={e => setNickname(e.target.value)} />
                    {nickname && <button type="button" aria-label="清空昵称" onClick={() => setNickname('')}><CircleX size={16} /></button>}
                  </div>
                </div>
                <div>
                  <label className="login-label" htmlFor="student-theme">主题选择</label>
                  <div className="login-field">
                    <select id="student-theme" value={theme} onChange={e => setTheme(e.target.value as StudentTheme)}>
                      <option value="" disabled>请选择主题</option>
                      {studentThemes.map(item => <option key={item}>{item}</option>)}
                    </select>
                    <ChevronDown size={18} />
                  </div>
                </div>
              </div>
              <label className="login-label" htmlFor="school-grade">学校年级</label>
              <div className="login-field"><input id="school-grade" readOnly value={'北京市第三中学 ' + grade} /></div>
            </>}
            <button ref={submitButton} type="submit" className={'login-submit' + (ready ? ' ready' : '')} disabled={step === 'profile' && !ready}>
              {busy ? '请稍候…' : login ? '进入小晤空间' : step === 'password' ? '确定' : '完成并校准进度'}
            </button>
            {login && renderConsent(agreed, setAgreed)}
          </fieldset>
        </form>
        {confirming && <div className="absolute inset-0 z-10 grid place-items-center bg-slate-950/45">
          <section role="dialog" aria-modal="true" aria-labelledby="consent-title" className="login-consent"
            onKeyDown={event => {
              if (event.key !== 'Tab') return;
              const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:enabled,input');
              const first = controls[0], last = controls[controls.length - 1];
              if (event.target === (event.shiftKey ? first : last)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
              }
            }}>
            <button autoFocus type="button" aria-label="关闭协议确认" onClick={dismissConsent}
              className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100">
              <X size={18} />
            </button>
            <h2 id="consent-title" className="text-lg text-center font-bold">请阅读并同意相关协议</h2>
            {renderConsent(pendingConsent, setPendingConsent)}
            <div className="grid grid-cols-2 gap-4">
              <button type="button" className="rounded-full bg-slate-100 font-semibold text-slate-600" onClick={dismissConsent}>暂不同意</button>
              <button type="button" disabled={!pendingConsent} className="login-submit ready" onClick={() => void submit()}>继续登录</button>
            </div>
          </section>
        </div>}
        {message && <div role="alert" className="login-toast">{message}</div>}
      </div>
      {agreement && <AgreementPage agreement={agreement} onBack={back} backLabel={confirming ? '返回协议确认' : '返回登录页'} />}
    </section>
  );
}
