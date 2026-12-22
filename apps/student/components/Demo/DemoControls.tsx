import { compositionDemoScenarios, type CompositionDemoScenario } from '../Dashboard/EssayShared/compositionBoundaryDemo';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BatteryLow, Settings, User, Baby, X, ChevronRight, LayoutDashboard, RotateCcw, CheckCircle2, Trophy, Users, Sparkles, LockKeyhole, Printer } from 'lucide-react';
import { UserPersona } from '../../types';
import type { DonationStageStatus } from '../../data/charityStage';
import type { TeacherPortalRole } from '../Teacher/data/teacherAccess';
import type { DemoLockType } from './DeviceLockDemo';
import { PrinterConnectionScenario } from './PrinterConnectionScenario';
import { printerDemoScenarios, type PrinterDemoScenarioId } from './printerDemoScenarios';

import { controlExceptionScenarios, type ControlExceptionDemo } from '../Teacher/data/controlExceptionDemo';
import { TOPIC_DEMO_SCENARIOS, getTopicDemoScenario, setTopicDemoScenario, subscribeTopicDemo, type TopicDemoScenario } from '../../services/lumiTopicRecommendations';

interface DemoControlsProps {
    onStudentLogin: () => void;
    onOpenCompositionScore?: () => void;
    onOpenComposition?: (language: 'chinese' | 'english', scenario?: CompositionDemoScenario) => void;
    onControlException?: (scenario: ControlExceptionDemo) => void;
    onSwitchPersona: (type: UserPersona, calibrated?: boolean, grade?: string) => void;
    onSwitchMode: (mode: 'student' | 'teacher' | 'internal') => void;
    onSwitchTeacherRole: (role: TeacherPortalRole) => void;
    onJumpToMap: () => void;
    currentMode: 'student' | 'teacher' | 'internal';
    compactTrigger?: boolean;
    onJumpToSubject?: (subject: 'math' | 'chinese' | 'english') => void;
    onJumpToQuizResult?: () => void;
    onJumpToSteppingQuiz?: (subject?: 'math' | 'chinese' | 'english') => void;
    onDemoVideoReward?: () => void;
    onDemoDailyConquerReward?: () => void;
    onSetCharityStageStatus?: (status: DonationStageStatus) => void;
    onResetDemoData?: () => void;
    onDemoLeagueSparse?: () => void;
    onDemoAchievement?: (achievementId: string) => void;
    onDemoLockScreen?: (type: DemoLockType) => void;
    lowBatteryDemoNext?: 'reminder' | 'lock';
    worldLocked?: boolean;
    onDemoWorldLockToggle?: () => void;
}

export const DemoControls: React.FC<DemoControlsProps> = ({ 
    onStudentLogin,
    onOpenCompositionScore,
    onOpenComposition,
    onControlException,
    onSwitchPersona, 
    onSwitchMode,
    onSwitchTeacherRole,
    onJumpToMap,
    currentMode,
    compactTrigger = false,
    onJumpToSubject,
    onJumpToQuizResult,
    onJumpToSteppingQuiz,
    onDemoVideoReward,
    onDemoDailyConquerReward,
    onSetCharityStageStatus,
    onResetDemoData,
    onDemoLeagueSparse,
    onDemoAchievement,
    onDemoLockScreen,
    lowBatteryDemoNext = 'reminder',
    worldLocked = false,
    onDemoWorldLockToggle,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [essayLanguage,setEssayLanguage]=useState<'chinese'|'english'>('chinese');
    const [essayScenario,setEssayScenario]=useState<CompositionDemoScenario>('photos');
    const [showPrinterDemo, setShowPrinterDemo] = useState(false);
    const [printerDemoScenario, setPrinterDemoScenario] = useState<PrinterDemoScenarioId>('same-wifi');
    const [resetComplete, setResetComplete] = useState(false);
    const [selectedMode, setSelectedMode] = useState(currentMode);
    const [topicScenario, setTopicScenario] = useState(getTopicDemoScenario);
    useEffect(() => subscribeTopicDemo(() => setTopicScenario(getTopicDemoScenario())), []);

    useEffect(() => setSelectedMode(currentMode), [currentMode]);

    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('demo') === 'wifi-printer') setShowPrinterDemo(true);
    }, []);

    const handlePersonaClick = (p: UserPersona, calibrated = false, grade?: string) => {
        onSwitchPersona(p, calibrated, grade);
        setIsOpen(false);
    };

    const handleModeSwitch = (mode: 'student' | 'teacher' | 'internal') => {
        setSelectedMode(mode);
        onSwitchMode(mode);
        setIsOpen(false);
    };

    const handleResetDemoData = () => {
        onResetDemoData?.();
        setResetComplete(true);
        window.setTimeout(() => setResetComplete(false), 1800);
    };

    if (typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed bottom-6 right-6 z-[9999] pointer-events-auto font-sans">
            <AnimatePresence>
                {isOpen && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="absolute bottom-14 right-0 bg-gray-900/95 backdrop-blur-xl border border-white/10 p-5 rounded-2xl shadow-2xl w-80 flex flex-col gap-5 max-h-[80vh] overflow-y-auto no-scrollbar"
                    >
                        <div className="flex justify-between items-center border-b border-white/10 pb-3">
                            <h3 className="text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                                <Settings size={14} className="text-brand-light" />
                                演示控制台
                            </h3>
                            <button type="button" onClick={() => setIsOpen(false)} aria-label="关闭演示控制台" className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white transition-colors"><X size={16} /></button>
                        </div>

                            <div className="grid grid-cols-2 gap-2 col-span-full">
                              {(['chinese', 'english'] as const).map(language => <button key={language} type="button" className="py-2 px-3 rounded-lg bg-white/10 text-white text-xs" onClick={() => { onOpenComposition?.(language); setIsOpen(false); }}>{language === 'chinese' ? '中文作文批改' : '英文作文批改'}</button>)}
                            </div>

                        <fieldset className="space-y-2 border-t border-white/10 pt-3 text-xs text-white">
                          <legend className="text-gray-300">作文边界验收</legend>
                          <label className="block">语种<select aria-label="作文验收语种" className="mt-1 w-full rounded-lg bg-gray-800 p-2" value={essayLanguage} onChange={event=>{setEssayLanguage(event.target.value as 'chinese'|'english');if(event.target.value==='chinese'&&essayScenario==='feedback')setEssayScenario('photos');}}><option value="chinese">中文</option><option value="english">英文</option></select></label>
                          <label className="block">场景<select aria-label="作文验收场景" className="mt-1 w-full rounded-lg bg-gray-800 p-2" value={essayScenario} onChange={event=>{setEssayScenario(event.target.value as CompositionDemoScenario);if(event.target.value==='feedback')setEssayLanguage('english');}}>{compositionDemoScenarios.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                          <button type="button" className="w-full rounded-lg bg-brand py-3 text-white" onClick={()=>{onOpenComposition?.(essayLanguage,essayScenario);setIsOpen(false);}}>进入作文验收场景</button>
                        </fieldset>
                            <button type="button" className="w-full py-2 px-3 rounded-lg bg-white/10 text-white text-xs" onClick={() => { onOpenCompositionScore?.(); setIsOpen(false); }}>作文分档激励动画</button>

                        <div className="p-1 bg-white/10 rounded-xl grid grid-cols-3 gap-1">
                            <button 
                                type="button"
                                onClick={() => handleModeSwitch('student')}
                                disabled={selectedMode === 'student'}
                                className={`py-2 text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                                    selectedMode === 'student'
                                        ? 'bg-brand text-white shadow-sm cursor-default' 
                                        : 'text-gray-400 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <User size={12} /> 学生端
                            </button>
                            <button 
                                type="button"
                                onClick={() => handleModeSwitch('teacher')}
                                disabled={selectedMode === 'teacher'}
                                className={`py-2 text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                                    selectedMode === 'teacher'
                                        ? 'bg-brand text-white shadow-sm cursor-default' 
                                        : 'text-gray-400 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <LayoutDashboard size={12} /> 教师端
                            </button>
                            <button
                                type="button"
                                onClick={() => handleModeSwitch('internal')}
                                disabled={selectedMode === 'internal'}
                                className={`py-2 text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${selectedMode === 'internal' ? 'bg-brand text-white shadow-sm cursor-default' : 'text-gray-400 hover:bg-white/10 hover:text-white'}`}
                            >
                                <Settings size={12} /> 内部管理
                            </button>
                        </div>

                        {selectedMode === 'teacher' ? (
                          <div className="space-y-3 pt-2 border-t border-white/10">
                            <div>
                              <p className="text-gray-300 text-xs font-bold">教师端角色登录</p>
                              <p className="mt-1 text-[10px] leading-relaxed text-gray-500">选择演示账号进入；学校管理员账号同时演示任教多班多科和班主任职责。</p>
                            </div>
                            {[
                              { key: 'teacher' as const, role: '教师', account: '13800000000', scope: '查看授权教学班' },
                              { key: 'class-teacher' as const, role: '班主任', account: '13800000001', scope: '管理所带班级与班级激励' },
                              { key: 'school-admin' as const, role: '学校管理员', account: 'admin@luohu.edu', scope: '全校管理 · 兼任教师与班主任' },
                            ].map((item) => <button key={item.role} type="button" onClick={() => { onSwitchTeacherRole(item.key); setIsOpen(false); }} className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-left transition-colors hover:bg-white/10"><div className="flex items-center justify-between"><span className="text-xs font-bold text-white">{item.role}</span><ChevronRight size={14} className="text-gray-500"/></div><div className="mt-1 text-[10px] text-gray-400">{item.account} · {item.scope}</div></button>)}
                            <p className="text-[10px] text-gray-600">演示密码：12345678</p>
                          </div>
                        ) : (
                          <>
                        {/* Scenario Switcher */}
                        <div className="space-y-2 border-t border-white/10 pt-3">
                            <button type="button" className="w-full text-left rounded-xl p-3 bg-indigo-500/15 hover:bg-indigo-500/25"
                                onClick={() => { setIsOpen(false); onStudentLogin(); }}>
                                <span className="block font-bold text-xs text-white">学生登录</span>
                                <span className="text-xs text-gray-300">演示学号 476536743 · 初始密码 123456</span>
                            </button>
                            <label htmlFor="lumi-topic-signals" className="block text-xs font-bold text-white">小晤 · 推荐可用记录</label>
                            <select id="lumi-topic-signals" aria-label="小晤推荐记录演示" value={topicScenario} onChange={event => { setTopicDemoScenario(event.target.value as TopicDemoScenario); setIsOpen(false); }} className="w-full rounded-lg bg-gray-800 p-2 text-xs text-white">{TOPIC_DEMO_SCENARIOS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
                            <p className="text-xs leading-relaxed text-gray-400">进入小晤查看推荐变化。仅切换推荐样例，不修改学生资料或清空当前对话。</p>
                        </div>
                        <div className="space-y-3 pt-2 border-t border-white/10">
                            <label className="block text-[10px] font-medium text-gray-300">
                                打印机演示场景
                                <select value={printerDemoScenario} onChange={(event) => setPrinterDemoScenario(event.target.value as PrinterDemoScenarioId)} className="mt-1 block w-full rounded-lg bg-gray-800 p-2 text-xs text-white">
                                    {printerDemoScenarios.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                                </select>
                            </label>
                            <button
                                type="button"
                                onClick={() => { setShowPrinterDemo(true); setIsOpen(false); }}
                                className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all"
                            >
                                <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                                    <Printer size={18} />
                                </span>
                                <span className="flex-1 text-left">
                                    <span className="block text-white text-xs font-bold">Wi-Fi 打印机连接演示</span>
                                    <span className="block text-gray-400 text-[10px]">从我的文件打开 PDF 并连接打印机</span>
                                </span>
                                <ChevronRight size={14} className="text-gray-600" />
                            </button>
                            {onResetDemoData ? (
                              <button
                                type="button"
                                onClick={handleResetDemoData}
                                className="w-full flex items-center gap-3 p-3 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 border border-white/10 transition-all group"
                              >
                                <div className="w-8 h-8 rounded-lg bg-slate-700 text-white flex items-center justify-center shrink-0">
                                  {resetComplete ? <CheckCircle2 size={18} /> : <RotateCcw size={18} />}
                                </div>
                                <div className="flex-1 text-left">
                                  <div className="text-white text-xs font-bold">
                                    {resetComplete ? '基准数据已恢复' : '重置演示数据'}
                                  </div>
                                  <div className="text-gray-400 text-[10px]">恢复普通学生 · 清除本地进度</div>
                                </div>
                              </button>
                            ) : null}


                            <button 
                                onClick={() => handlePersonaClick('newbie')}
                                className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all group"
                            >
                                <div className="w-8 h-8 rounded-lg bg-green-500/20 text-green-400 flex items-center justify-center shrink-0">
                                    <Baby size={18} />
                                </div>
                                <div className="flex-1 text-left">
                                    <div className="text-white text-xs font-bold">我是萌新</div>
                                    <div className="text-gray-500 text-[10px]">0数据 · 直达首页 · 联赛未解锁</div>
                                </div>
                                <ChevronRight size={14} className="text-gray-600 group-hover:text-white" />
                            </button>

                            <button
                                onClick={() => handlePersonaClick('average', false, '七年级')}
                                className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all group"
                            >
                                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                                    <User size={18} />
                                </div>
                                <div className="flex-1 text-left">
                                    <div className="text-white text-xs font-bold">初中七年级学生</div>
                                    <div className="text-gray-500 text-[10px]">Level 5 · 正常数据流</div>
                                </div>
                                <ChevronRight size={14} className="text-gray-600 group-hover:text-white" />
                            </button>
                        </div>

                        <div className="space-y-3 border-t border-white/10 pt-2">
                            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                <LockKeyhole size={11} className="text-violet-300" />
                                学生端锁屏演示
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => { onDemoWorldLockToggle?.(); setIsOpen(false); }}
                                    aria-pressed={worldLocked}
                                    className="flex min-h-20 flex-col items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 px-2 text-center transition-colors hover:bg-sky-400/20"
                                >
                                    <Sparkles size={20} className="text-sky-300" />
                                    <span className="mt-2 text-[11px] font-bold text-white">万象视界锁屏</span>
                                    <span className="mt-1 text-[10px] text-sky-200">{worldLocked ? '已锁定 · 点击解锁' : '未锁定 · 点击锁定'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { onDemoLockScreen?.('teacher'); setIsOpen(false); }}
                                    className="flex min-h-20 flex-col items-center justify-center rounded-xl border border-violet-300/20 bg-violet-400/10 px-2 text-center transition-colors hover:bg-violet-400/20"
                                >
                                    <LockKeyhole size={20} className="text-violet-300" />
                                    <span className="mt-2 text-[11px] font-bold text-white">教师端手动锁屏</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onDemoLockScreen?.(lowBatteryDemoNext === 'reminder' ? 'low-battery-reminder' : 'low-battery');
                                        setIsOpen(false);
                                    }}
                                    className="col-span-2 flex min-h-20 items-center justify-center gap-3 rounded-xl border border-amber-300/20 bg-amber-400/10 px-3 text-center transition-colors hover:bg-amber-400/20"
                                >
                                    <BatteryLow size={24} className="text-amber-300" />
                                    <div className="text-left">
                                        <span className="block text-[11px] font-bold text-white">低电量锁屏</span>
                                        <span className="mt-1 block text-[10px] text-amber-200">{lowBatteryDemoNext === 'reminder' ? '点击模拟10%低电量提醒' : '下次点击：5%低电量锁屏'}</span>
                                    </div>
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-white/10">
                            <p className="text-gray-500 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                                <Sparkles size={11} className="text-amber-300" />
                                勋章动效演示
                            </p>
                            <p className="text-gray-400 text-[10px] leading-relaxed">达成后立即播放动效；点击“收下勋章”才会点亮我的星迹。</p>
                            <div className="grid grid-cols-3 gap-2">
                                {[
                                    { id: 'a1', icon: '🌅', label: '早起鸟' },
                                    { id: 'a2', icon: '📐', label: '数学之星' },
                                    { id: 'a3', icon: '🧘', label: '专注大师' },
                                ].map((achievement) => (
                                    <button
                                        key={achievement.id}
                                        type="button"
                                        onClick={() => {
                                            onDemoAchievement?.(achievement.id);
                                            setIsOpen(false);
                                        }}
                                        className="flex min-h-16 flex-col items-center justify-center rounded-xl border border-amber-300/20 bg-amber-400/10 px-1 text-center transition-colors hover:bg-amber-400/20"
                                    >
                                        <span className="text-lg leading-none">{achievement.icon}</span>
                                        <span className="mt-1 text-[10px] font-bold text-white">{achievement.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 星光学榜·状态演示 */}
                        <div className="space-y-3 pt-2 border-t border-white/10">
                            <p className="text-gray-500 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                                <Trophy size={11} className="text-amber-400/70" />
                                星光学榜 · 单人状态
                            </p>
                            <button
                                onClick={() => {
                                    onDemoLeagueSparse?.();
                                    setIsOpen(false);
                                }}
                                className="w-full flex items-center gap-3 p-3 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 hover:border-indigo-400/50 transition-all group"
                            >
                                <div className="w-8 h-8 rounded-lg bg-indigo-500/25 text-indigo-300 flex items-center justify-center shrink-0">
                                    <Users size={18} />
                                </div>
                                <div className="flex-1 text-left">
                                    <div className="text-white text-xs font-bold">只有本人 · 个人周成绩</div>
                                    <div className="text-gray-400 text-[10px]">同年级仅1人 · 段位保持</div>
                                </div>
                                <ChevronRight size={14} className="text-gray-400 group-hover:text-white" />
                            </button>
                            <p className="text-gray-600 text-[9px] leading-relaxed">
                                未参赛与正常周榜见上方学生入口；进入学榜可用「演示状态」检查零分、同分、VS 与结算。
                            </p>
                        </div>

                          </>
                        )}

                    </motion.div>
                )}
            </AnimatePresence>

            {showPrinterDemo && currentMode === 'student' && (
                <PrinterConnectionScenario scenario={printerDemoScenario} onClose={() => setShowPrinterDemo(false)} />
            )}
            <button 
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                disabled={showPrinterDemo}
                aria-label={isOpen ? '关闭演示控制台' : '打开演示控制台'}
                aria-expanded={isOpen}
                title={compactTrigger ? '演示控制台' : undefined}
                className={`flex items-center gap-2 ${compactTrigger ? 'px-3' : 'pl-4 pr-5'} py-3 rounded-full shadow-2xl transition-all border-2 border-gray-900 text-base font-bold disabled:invisible ${isOpen ? 'bg-brand text-white scale-105' : 'bg-gray-800 text-white hover:bg-gray-700 animate-pulse-slow'}`}
            >
                <Settings size={28} className={isOpen ? "animate-spin-slow" : ""} />
                {!compactTrigger && <span className="whitespace-nowrap tracking-wide">{isOpen ? '收起控制台' : '演示控制台'}</span>}
            </button>
        </div>,
        document.body,
    );
};
