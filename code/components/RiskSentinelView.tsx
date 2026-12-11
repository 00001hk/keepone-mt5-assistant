import {useEffect, useRef, useState} from 'react';
import {AlertTriangle, BellRing, Loader2, Monitor, RefreshCw, ShieldAlert, Volume2, VolumeX, X} from 'lucide-react';
import type {Mt5Binding, Mt5StateResponse} from '../types';
import type {ForceProfile, Lang} from '../mt5AndHermesClient';
import {LockedModuleCard} from './LockedModuleCard';

interface RiskSentinelViewProps {
  lang: Lang;
  binding: Mt5Binding | null;
  state: Mt5StateResponse | null;
  loading: boolean;
  errorMessage?: string | null;
  qaState?: 'normal' | 'empty' | 'loading' | 'stale' | 'error' | 'locked' | 'demo';
  forceProfile: ForceProfile;
  onSelectForceProfile: (profile: ForceProfile) => void;
  onRefresh: () => void;
  onGoBind: () => void;
  redAcknowledged: boolean;
  onAcknowledgeRed: () => void;
}

function useAnimatedNumber(target: number, durationMs = 320): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const start = currentRef.current;
    const diff = target - start;
    if (diff === 0) return;

    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(start + diff * eased);
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return display;
}

export function RiskSentinelView({
  lang,
  binding,
  state,
  loading,
  errorMessage = null,
  qaState = 'normal',
  forceProfile,
  onSelectForceProfile,
  onRefresh,
  onGoBind,
  redAcknowledged,
  onAcknowledgeRed,
}: RiskSentinelViewProps) {
  const [deskMode, setDeskMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const effectiveState =
    qaState === 'empty'
      ? null
      : qaState === 'stale' && state
        ? {...state, stale: true, positions: null}
        : state;
  const effectiveLoading = qaState === 'loading' || (loading && !effectiveState);
  const effectiveError =
    qaState === 'error'
      ? lang === 'zh'
        ? '暂时连不上风控服务，请检查网络后重试。'
        : 'Risk service unavailable, please retry.'
      : errorMessage;

  const rawScore = effectiveState?.risk_score ?? 0;
  const animatedScore = useAnimatedNumber(rawScore, 320);

  const level = effectiveState?.risk_level || 'GREEN';
  const isRedActive = Boolean(effectiveState && level === 'RED' && !redAcknowledged);

  useEffect(() => {
    if (!isRedActive || !soundEnabled) return;
    const playBeep = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 680;
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.36);
      } catch {
        // Ignore audio restrictions in browser preview
      }
    };
    playBeep();
    const timer = window.setInterval(playBeep, 2400);
    return () => window.clearInterval(timer);
  }, [isRedActive, soundEnabled]);

  if (effectiveError && !effectiveState) {
    return (
      <div className="m3-card rounded-[20px] p-6 text-center space-y-3 animate-page-enter">
        <div className="w-12 h-12 rounded-full bg-[#FCE8E6] text-[#D93025] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h2 className="typo-card-title text-[#0F1319]">
          {lang === 'zh' ? '风控数据暂不可用' : 'Risk Data Unavailable'}
        </h2>
        <p className="typo-body text-[#6B7684]">{effectiveError}</p>
        <button
          type="button"
          onClick={onRefresh}
          className="min-h-[44px] px-6 rounded-[12px] text-[14px] font-medium bg-[#1A73E8] text-white hover:bg-[#1765CC] transition-colors cursor-pointer m3-press"
        >
          {lang === 'zh' ? '重试加载' : 'Retry'}
        </button>
      </div>
    );
  }

  if (effectiveLoading) {
    return (
      <div className="space-y-4">
        <div className="h-16 rounded-[16px] animate-skeleton" />
        <div className="h-72 rounded-[20px] animate-skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-36 rounded-[16px] animate-skeleton" />
          <div className="h-36 rounded-[16px] animate-skeleton" />
        </div>
      </div>
    );
  }

  if (!effectiveState) {
    return (
      <div className="m3-card rounded-[20px] p-6 text-center space-y-3 animate-page-enter">
        <div className="w-12 h-12 rounded-full bg-[#E8F0FE] text-[#1967D2] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h2 className="typo-card-title text-[#0F1319]">
          {lang === 'zh' ? '尚未绑定 MT5 只读账号' : 'No MT5 Read-Only Account Bound'}
        </h2>
        <p className="typo-body text-[#6B7684]">
          {lang === 'zh'
            ? '先完成三步只读绑定，再开启服务端风险哨兵监测。'
            : 'Complete 3-step read-only binding first to activate Risk Sentinel.'}
        </p>
        <button
          type="button"
          onClick={onGoBind}
          className="min-h-[44px] px-6 rounded-[12px] text-[14px] font-medium bg-[#1A73E8] text-white hover:bg-[#1765CC] transition-colors cursor-pointer m3-press"
        >
          {lang === 'zh' ? '绑定账号' : 'Bind Account'}
        </button>
      </div>
    );
  }

  // Read all thresholds from API response (never hardcode 80/60/8)
  const slLimit = effectiveState?.single_trade_sl_limit;
  const tpTarget = effectiveState?.dynamic_tp_target;
  const ddRemain = effectiveState?.distance_to_drawdown_pct;
  const ddPct = effectiveState?.drawdown_pct;
  const floating = effectiveState?.floating ?? 0;

  const ddRedlineTotal =
    ddPct !== undefined && ddRemain !== undefined ? Number((ddPct + ddRemain).toFixed(1)) : undefined;

  const slBufferUsd = slLimit !== undefined ? Math.max(0, slLimit - Math.max(0, -floating)) : undefined;

  const slText = slLimit !== undefined ? `$${slLimit}` : '—';
  const tpText = tpTarget !== undefined ? `+$${tpTarget}` : '—';
  const slBufferText = slBufferUsd !== undefined ? `$${slBufferUsd.toFixed(0)}` : '—';
  const ddRemainText = ddRemain !== undefined ? `${ddRemain.toFixed(1)}` : '—';
  const ddPctText = ddPct !== undefined ? `${ddPct.toFixed(1)}%` : '—';
  const ddLimitText = ddRedlineTotal !== undefined ? `${ddRedlineTotal}%` : '—';

  const slProgress = slLimit && slLimit > 0 ? Math.min(100, Math.max(0, (Math.max(0, -floating) / slLimit) * 100)) : 0;
  const ddProgress =
    ddRedlineTotal && ddRedlineTotal > 0 && ddPct !== undefined
      ? Math.min(100, Math.max(0, (ddPct / ddRedlineTotal) * 100))
      : 0;
  const tpProgress = tpTarget && tpTarget > 0 ? Math.min(100, Math.max(0, (Math.max(0, floating) / tpTarget) * 100)) : 0;

  const accentHex = level === 'RED' ? '#D93025' : level === 'PURPLE' ? '#7C3AED' : '#188038';
  const badgeStyle =
    level === 'RED'
      ? isRedActive
        ? 'bg-[#D93025] text-white'
        : 'bg-[#FCE8E6] text-[#D93025]'
      : level === 'PURPLE'
        ? 'bg-[#F3E8FF] text-[#7C3AED]'
        : 'bg-[#E6F4EA] text-[#188038]';

  // S2 UX: Buffer distance comes first in plain second-person speech
  const humanSummaryZh =
    floating < 0
      ? `你的单笔缓冲还剩 ${slBufferText}（浮亏 −$${Math.abs(floating).toFixed(2)}，止损线 ${slText}）；距 ${ddLimitText} 回撤红线还剩 ${ddRemainText} 个点。`
      : `你的账户安全，当前浮盈 +$${floating.toFixed(2)}（动态止盈线 ${tpText}），距 ${ddLimitText} 回撤红线还剩 ${ddRemainText} 个点。`;

  const humanSummaryEn =
    floating < 0
      ? `Buffer left: ${slBufferText} before single-trade limit ${slText} (floating -$${Math.abs(floating).toFixed(2)}); ${ddRemainText} pts to ${ddLimitText} redline.`
      : `Your account is safe (+$${floating.toFixed(2)}, TP target ${tpText}); ${ddRemainText} pts left to ${ddLimitText} redline.`;

  // Desk Sentinel Mode: black bg, dimmed 15%, huge numbers, top-right Exit
  if (deskMode && effectiveState) {
    return (
      <div className="fixed inset-0 z-50 bg-[#000000] text-white flex flex-col justify-between p-6 select-none">
        <div className="flex items-center justify-between">
          <div className="text-[12.5px] text-white/40 tracking-wide">
            {lang === 'zh' ? '桌边哨兵模式 · 亮度 15% · 只提醒不下单' : 'Desk Sentinel · 15% Brightness · Alerts Only'}
          </div>
          <button
            type="button"
            onClick={() => setDeskMode(false)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full bg-white/10 text-[13px] text-white/80 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
            <span>{lang === 'zh' ? '退出' : 'Exit'}</span>
          </button>
        </div>

        <div className="text-center space-y-4 opacity-25 hover:opacity-50 transition-opacity">
          <div className="text-[14px] text-white">
            {binding?.login || 'MT5'} · {binding?.server || 'Server'}
          </div>
          <div className="text-[72px] leading-none font-bold tabular-nums" style={{color: accentHex}}>
            {floating >= 0 ? `+$${floating.toFixed(0)}` : `-$${Math.abs(floating).toFixed(0)}`}
          </div>
          <div className="text-[20px] font-medium text-white tabular-nums">
            {lang === 'zh'
              ? `缓冲还剩 ${slBufferText} · 风险分 ${animatedScore}`
              : `Buffer ${slBufferText} · Score ${animatedScore}`}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          {isRedActive && (
            <button
              type="button"
              onClick={onAcknowledgeRed}
              className="min-h-[44px] px-6 rounded-full bg-[#D93025] text-white font-semibold text-[14px] hover:bg-red-700 cursor-pointer"
            >
              {lang === 'zh' ? '我已知晓风险（仅停止警报）' : 'Acknowledge Risk (Stop Alert Only)'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // S3 UX: Restrained 3-item Red Alert Fullscreen View (when unacknowledged RED alert is active)
  if (isRedActive && effectiveState) {
    return (
      <div className="rounded-[20px] bg-[#1F0708] text-white p-5 space-y-5 animate-red-breathe animate-page-enter">
        <div className="flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-[#D93025] text-white text-[12px] font-bold inline-flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{lang === 'zh' ? '红色高危警报' : 'HIGH RISK ALERT'}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label="Toggle Alert Sound"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" strokeWidth={1.75} /> : <VolumeX className="w-4 h-4" strokeWidth={1.75} />}
            </button>
            <button
              type="button"
              onClick={() => setDeskMode(true)}
              className="min-h-[44px] px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Monitor className="w-4 h-4" strokeWidth={1.75} />
              <span>{lang === 'zh' ? '桌边哨兵' : 'Desk'}</span>
            </button>
          </div>
        </div>

        {/* Strictly 3 core facts per S3 UX brief: 1. Loss amount 2. Where redline is 3. What to do next */}
        <div className="rounded-[16px] bg-[#2C0B0D] border border-[#D93025] p-5 text-center space-y-4">
          <div>
            <div className="text-[12.5px] text-red-200">{lang === 'zh' ? '1. 你当前浮亏' : '1. Your Floating Loss'}</div>
            <div className="typo-score-xl text-[#FF6B6B] animate-pulse mt-1">
              −${Math.abs(floating).toFixed(2)}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="text-[12.5px] text-red-200">{lang === 'zh' ? '2. 红线位置' : '2. Redline Threshold'}</div>
            <div className="text-[16px] font-bold text-white mt-1 tabular-nums">
              {lang === 'zh'
                ? `单笔止损线 ${slText}（仅剩缓冲 ${slBufferText}）· 距账户回撤红线 ${ddLimitText} 还剩 ${ddRemainText} 个点`
                : `SL limit ${slText} (${slBufferText} buffer left) · ${ddRemainText} pts to ${ddLimitText} drawdown`}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="text-[12.5px] text-red-200">{lang === 'zh' ? '3. 下一步建议' : '3. Next Step'}</div>
            <div className="text-[14px] text-red-50 mt-1">
              {lang === 'zh'
                ? '请打开你的 MT5 客户端自主决定减仓或止损，不要继续加仓。'
                : 'Open your MT5 app to manually review, trim, or close positions.'}
            </div>
          </div>
        </div>

        {/* Explicit consequence explanation BEFORE user clicks Acknowledge */}
        <div className="space-y-2.5 pt-1">
          <p className="text-center text-[12px] text-red-200">
            {lang === 'zh'
              ? '说明：点击下方按钮只会停止本页面闪烁与声音提醒，不会平仓或修改你的 MT5 账户。'
              : 'Note: Clicking below only silences this alert and never closes or alters your MT5 positions.'}
          </p>
          <button
            type="button"
            onClick={onAcknowledgeRed}
            className="w-full min-h-[48px] rounded-full bg-[#D93025] hover:bg-red-700 text-white text-[14px] font-bold transition-colors cursor-pointer m3-press"
          >
            {lang === 'zh' ? '我已知晓风险（仅停止警报）' : 'I Acknowledge Risk (Stop Alert Only)'}
          </button>
        </div>
      </div>
    );
  }

  // Normal / Purple / Acknowledged Red View
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, animatedScore)) / 100) * circumference;

  return (
    <div className="space-y-4 animate-page-enter">
      {/* Mock 3-color switcher */}
      <div className="m3-card rounded-[16px] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[12.5px] font-bold text-[#0F1319]">
            {lang === 'zh' ? 'Mock 三色切换 (force_profile)' : 'Mock Risk Profile'}
          </div>
          <div className="typo-caption">
            {lang === 'zh' ? '演示状态验证：绿 / 紫 / 红' : 'Demo states: Green / Purple / Red'}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {(['green', 'purple', 'red'] as ForceProfile[]).map((p) => {
            const active = forceProfile === p;
            const colorCls =
              p === 'red'
                ? active
                  ? 'bg-[#D93025] text-white border-[#D93025]'
                  : 'bg-white text-[#D93025] border-[#DADCE0]'
                : p === 'purple'
                  ? active
                    ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                    : 'bg-white text-[#7C3AED] border-[#DADCE0]'
                  : active
                    ? 'bg-[#188038] text-white border-[#188038]'
                    : 'bg-white text-[#188038] border-[#DADCE0]';
            return (
              <button
                key={p}
                type="button"
                onClick={() => onSelectForceProfile(p)}
                className={`min-h-[44px] px-3.5 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer m3-press ${colorCls}`}
              >
                {p === 'green' ? (lang === 'zh' ? '绿' : 'GREEN') : p === 'purple' ? (lang === 'zh' ? '紫' : 'PURPLE') : lang === 'zh' ? '红' : 'RED'}
              </button>
            );
          })}
        </div>
      </div>

      {effectiveState && (
        <div className="m3-card rounded-[20px] p-5 transition-colors duration-[320ms]">
          {/* Stale semantic: never display "实时" when stale:true */}
          {effectiveState.stale ? (
            <div className="mb-3 rounded-[12px] bg-[#FEF7E0] px-3.5 py-2 text-[12.5px] text-[#7A5B00] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>
                {lang === 'zh'
                  ? `数据为上次缓存快照（${effectiveState.code || 'stale'}），非实时数值`
                  : `Showing cached snapshot (${effectiveState.code || 'stale'}), not real-time`}
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            <span className={`px-3 py-1 rounded-full text-[12px] font-bold transition-colors duration-[320ms] ${badgeStyle}`}>
              {level === 'RED'
                ? lang === 'zh'
                  ? '高危（已确认知晓）'
                  : 'HIGH RISK (Acked)'
                : level === 'PURPLE'
                  ? lang === 'zh'
                    ? '接近警戒'
                    : 'CAUTION'
                  : lang === 'zh'
                    ? '状态安全'
                    : 'SAFE'}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label="Refresh"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-[#DADCE0] text-[#3B4452] hover:bg-[#F8F9FA] cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} /> : <RefreshCw className="w-4 h-4" strokeWidth={1.75} />}
              </button>
              <button
                type="button"
                onClick={() => setDeskMode(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full bg-[#0F1319] text-white text-[13px] font-medium hover:bg-black cursor-pointer m3-press"
              >
                <Monitor className="w-4 h-4" strokeWidth={1.75} />
                <span>{lang === 'zh' ? '桌边哨兵' : 'Desk Mode'}</span>
              </button>
            </div>
          </div>

          {/* Semicircular Score Gauge */}
          <div className="flex flex-col items-center mt-2">
            <div className="relative w-56 h-32 flex items-end justify-center">
              <svg className="w-56 h-32 overflow-visible" viewBox="0 0 200 112" aria-label="Risk Score Gauge">
                <path
                  d="M 16 100 A 84 84 0 0 1 184 100"
                  fill="none"
                  stroke="#E9ECF0"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                <path
                  d="M 16 100 A 84 84 0 0 1 184 100"
                  fill="none"
                  stroke={accentHex}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{transition: 'stroke-dashoffset 320ms cubic-bezier(.2,0,0,1), stroke 320ms ease'}}
                />
              </svg>
              <div className="absolute bottom-1 text-center">
                <div className="typo-score-xl transition-colors duration-[320ms]" style={{color: accentHex}}>
                  {animatedScore}
                </div>
                <div className="typo-caption">
                  {lang === 'zh' ? '风险分（服务端计算）' : 'Risk Score (Server)'}
                </div>
              </div>
            </div>

            <p className="typo-body text-[#3B4452] text-center mt-3 max-w-lg">
              {lang === 'zh' ? humanSummaryZh : humanSummaryEn}
            </p>
          </div>

          {/* Three Dynamic Threshold Scale Bars */}
          <div className="space-y-3.5 mt-6">
            <div>
              <div className="flex justify-between text-[12.5px] mb-1 tabular-nums">
                <span className="text-[#3B4452]">{lang === 'zh' ? '单笔止损缓冲' : 'Single-Trade Buffer'}</span>
                <span className="font-medium text-[#0F1319]">
                  {lang === 'zh' ? `还剩 ${slBufferText}（上限 ${slText}）` : `${slBufferText} left (limit ${slText})`}
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-[#F8F9FA]">
                <div
                  className="h-full rounded-full transition-all duration-[320ms]"
                  style={{width: `${slProgress}%`, backgroundColor: accentHex}}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[12.5px] mb-1 tabular-nums">
                <span className="text-[#3B4452]">{lang === 'zh' ? '账户回撤进度' : 'Account Drawdown'}</span>
                <span className="font-medium text-[#0F1319]">
                  {ddPctText} / {ddLimitText} ({lang === 'zh' ? `剩 ${ddRemainText} 点` : `${ddRemainText} pts left`})
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-[#F8F9FA]">
                <div
                  className="h-full rounded-full transition-all duration-[320ms]"
                  style={{width: `${ddProgress}%`, backgroundColor: '#1A73E8'}}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[12.5px] mb-1 tabular-nums">
                <span className="text-[#3B4452]">{lang === 'zh' ? '动态止盈目标' : 'Dynamic TP Target'}</span>
                <span className="font-medium text-[#0F1319]">
                  {floating > 0 ? `+$${floating.toFixed(2)}` : '$0.00'} / {tpText}
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-[#F8F9FA]">
                <div
                  className="h-full rounded-full transition-all duration-[320ms]"
                  style={{width: `${tpProgress}%`, backgroundColor: '#188038'}}
                />
              </div>
            </div>
          </div>

          {/* Explicit positions === null semantics: NOT "no positions" */}
          {effectiveState.positions === null && (
            <div className="mt-4 rounded-[12px] bg-[#F8F9FA] border border-[#E9ECF0] px-3.5 py-2.5 text-[12.5px] text-[#6B7684]">
              {lang === 'zh'
                ? '说明：缓存窗口内暂未拉取逐笔持仓明细，这不代表当前没有持仓。'
                : 'Note: Per-ticket positions are not included in this cache window (does not mean zero positions).'}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LockedModuleCard
          titleZh="逐笔持仓明细"
          titleEn="Per-Ticket Positions"
          descZh="等待逐笔持仓接口接入，当前仅展示账户级风控"
          descEn="Awaiting per-ticket position feed; account-level risk active"
          countdownZh="预计 1–2 周"
          countdownEn="ETA 1–2 weeks"
          lang={lang}
        />
        <LockedModuleCard
          titleZh="手机强提醒推送"
          titleEn="Mobile High-Priority Push"
          descZh="等待生产推送证书接入，当前在页面内展示三色提醒"
          descEn="Awaiting push certs; tri-color alerts active inside app"
          countdownZh="v1.0.93 开放"
          countdownEn="v1.0.93"
          lang={lang}
        />
      </div>
    </div>
  );
}
