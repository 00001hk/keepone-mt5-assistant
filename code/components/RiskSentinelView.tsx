import {useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  BellRing,
  Loader2,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {Mt5Binding, Mt5StateResponse} from '../types';
import {formatCurrency, formatSignedCurrency, getCopy, type Lang} from '../i18n';
import type {ForceProfile} from '../mt5AndHermesClient';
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
  onFetchDetail: () => void;
  detailCooldownSec: number;
  onGoBind: () => void;
  redAcknowledged: boolean;
  onAcknowledgeRed: () => void;
}

function useAnimatedNumber(target: number, durationMs = 320): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      ((typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
        Boolean(document.querySelector('.force-reduced-motion')));

    if (prefersReduced) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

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
  onFetchDetail,
  detailCooldownSec,
  onGoBind,
  redAcknowledged,
  onAcknowledgeRed,
}: RiskSentinelViewProps) {
  const copy = getCopy(lang);
  const [deskMode, setDeskMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Automatically request live ?detail=1 once when entering view if positions are null and cooldown is 0
  useEffect(() => {
    if (binding && state && state.positions === null && detailCooldownSec === 0 && qaState === 'normal') {
      onFetchDetail();
    }
  }, [binding, state, detailCooldownSec, qaState, onFetchDetail]);

  const effectiveState =
    qaState === 'empty'
      ? null
      : qaState === 'stale' && state
        ? {...state, stale: true, positions: null}
        : state;
  const effectiveLoading = qaState === 'loading' || (loading && !effectiveState);
  const effectiveError = qaState === 'error' ? copy.errors.timeout : errorMessage;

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
        // Ignore browser audio autoplay restriction
      }
    };
    playBeep();
    const timer = window.setInterval(playBeep, 2400);
    return () => window.clearInterval(timer);
  }, [isRedActive, soundEnabled]);

  if (effectiveError && !effectiveState) {
    return (
      <div className="m3-card rounded-[var(--kc-r-xl)] p-6 text-center space-y-3 animate-page-enter">
        <div className="w-12 h-12 rounded-full bg-[var(--kc-crit-bg)] text-[var(--kc-crit)] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h2 className="typo-card-title text-[var(--kc-ink)]">{copy.riskSentinel}</h2>
        <p className="typo-body text-[var(--kc-ink-3)]">{effectiveError}</p>
        <button
          type="button"
          onClick={onRefresh}
          aria-label={copy.retry}
          className="min-h-[44px] px-6 rounded-[var(--kc-r-md)] text-[14px] font-medium bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)] hover:bg-[var(--kc-primary-press)] transition-colors cursor-pointer m3-press"
        >
          {copy.retry}
        </button>
      </div>
    );
  }

  if (effectiveLoading) {
    return (
      <div className="space-y-4">
        <div className="h-16 rounded-[var(--kc-r-lg)] animate-skeleton" />
        <div className="h-72 rounded-[var(--kc-r-xl)] animate-skeleton" />
        <div className="h-44 rounded-[var(--kc-r-lg)] animate-skeleton" />
      </div>
    );
  }

  if (!effectiveState) {
    return (
      <div className="m3-card rounded-[var(--kc-r-xl)] p-6 text-center space-y-3 animate-page-enter">
        <div className="w-12 h-12 rounded-full bg-[var(--kc-primary-soft)] text-[var(--kc-primary-ink)] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h2 className="typo-card-title text-[var(--kc-ink)]">{copy.noAccountBound}</h2>
        <p className="typo-body text-[var(--kc-ink-3)]">{copy.bindSubtitle}</p>
        <button
          type="button"
          onClick={onGoBind}
          aria-label={copy.bindAccount}
          className="min-h-[44px] px-6 rounded-[var(--kc-r-md)] text-[14px] font-medium bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)] hover:bg-[var(--kc-primary-press)] transition-colors cursor-pointer m3-press"
        >
          {copy.bindAccount}
        </button>
      </div>
    );
  }

  // Read all thresholds from API response (never hardcode 80/60/8)
  const currency = effectiveState.currency || 'USD';
  const slLimit = effectiveState.single_trade_sl_limit;
  const tpTarget = effectiveState.dynamic_tp_target;
  const ddRemain = effectiveState.distance_to_drawdown_pct;
  const ddPct = effectiveState.drawdown_pct;
  const floating = effectiveState.floating ?? 0;

  const ddRedlineTotal =
    ddPct !== undefined && ddRemain !== undefined ? Number((ddPct + ddRemain).toFixed(1)) : undefined;

  const slBufferUsd = slLimit !== undefined ? Math.max(0, slLimit - Math.max(0, -floating)) : undefined;

  const slText = slLimit !== undefined ? formatCurrency(slLimit, currency, 0) : '—';
  const tpText = tpTarget !== undefined ? `+${formatCurrency(tpTarget, currency, 0)}` : '—';
  const slBufferText = slBufferUsd !== undefined ? formatCurrency(slBufferUsd, currency, 0) : '—';
  const ddRemainText = ddRemain !== undefined ? `${ddRemain.toFixed(1)}` : '—';
  const ddPctText = ddPct !== undefined ? `${ddPct.toFixed(1)}%` : '—';
  const ddLimitText = ddRedlineTotal !== undefined ? `${ddRedlineTotal}%` : '—';

  const slProgress = slLimit && slLimit > 0 ? Math.min(100, Math.max(0, (Math.max(0, -floating) / slLimit) * 100)) : 0;
  const ddProgress =
    ddRedlineTotal && ddRedlineTotal > 0 && ddPct !== undefined
      ? Math.min(100, Math.max(0, (ddPct / ddRedlineTotal) * 100))
      : 0;
  const tpProgress = tpTarget && tpTarget > 0 ? Math.min(100, Math.max(0, (Math.max(0, floating) / tpTarget) * 100)) : 0;

  // Color strictly determined by risk_level (never interpolated from score)
  const accentVar =
    level === 'RED' ? 'var(--kc-crit)' : level === 'PURPLE' ? 'var(--kc-warn)' : 'var(--kc-ok)';
  const badgeStyle =
    level === 'RED'
      ? isRedActive
        ? 'bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)]'
        : 'bg-[var(--kc-crit-bg)] text-[var(--kc-crit)]'
      : level === 'PURPLE'
        ? 'bg-[var(--kc-warn-bg)] text-[var(--kc-warn)]'
        : 'bg-[var(--kc-ok-bg)] text-[var(--kc-ok)]';

  const summaryLine =
    floating < 0
      ? `${copy.bufferLeftFmt(slBufferText)} (${formatSignedCurrency(floating, currency)} / ${slText}) · ${copy.pointsToRedline(ddRemainText, ddLimitText)}`
      : `${copy.safeBufferFmt(tpText)} · ${copy.pointsToRedline(ddRemainText, formatSignedCurrency(floating, currency))}`;

  // Desk Sentinel Mode
  if (deskMode) {
    return (
      <div
        className="fixed inset-0 z-50 text-[var(--kc-ink-inverse)] flex flex-col justify-between p-6 select-none"
        style={{backgroundColor: 'var(--kc-desk-bg)'}}
      >
        <div className="flex items-center justify-between">
          <div className="text-[12.5px] opacity-40 tracking-wide">
            {copy.deskMode} · 15%
          </div>
          <button
            type="button"
            onClick={() => setDeskMode(false)}
            aria-label={copy.exitDesk}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full text-[13px] cursor-pointer"
            style={{backgroundColor: 'var(--kc-dark-glass)', color: 'var(--kc-ink-inverse)'}}
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
            <span>{copy.exitDesk}</span>
          </button>
        </div>

        <div className="text-center space-y-4 opacity-30 hover:opacity-60 transition-opacity">
          <div className="text-[14px]">
            {binding?.login || 'MT5'} · {binding?.server || 'Server'}
          </div>
          <div className="text-[72px] leading-none font-bold tabular-nums" style={{color: accentVar}}>
            {formatSignedCurrency(floating, currency)}
          </div>
          <div className="text-[20px] font-medium tabular-nums">
            {copy.bufferLeftFmt(slBufferText)} · {animatedScore}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          {isRedActive && (
            <button
              type="button"
              onClick={onAcknowledgeRed}
              aria-label={copy.redAckBtn}
              className="min-h-[44px] px-6 rounded-full bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] font-semibold text-[14px] hover:bg-[var(--kc-crit-press)] cursor-pointer"
            >
              {copy.redAckBtn}
            </button>
          )}
        </div>
      </div>
    );
  }

  // S3 UX: Restrained 3-item Red Alert Fullscreen View
  if (isRedActive) {
    return (
      <div
        className="rounded-[var(--kc-r-xl)] text-[var(--kc-ink-inverse)] p-5 space-y-5 animate-red-breathe animate-page-enter"
        style={{backgroundColor: 'var(--kc-alert-bg)'}}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] text-[12px] font-bold inline-flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{copy.highRiskAlertBadge}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label="Toggle alert sound"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer"
              style={{backgroundColor: 'var(--kc-dark-glass)'}}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" strokeWidth={1.75} /> : <VolumeX className="w-4 h-4" strokeWidth={1.75} />}
            </button>
            <button
              type="button"
              onClick={() => setDeskMode(true)}
              aria-label={copy.deskMode}
              className="min-h-[44px] px-3.5 rounded-full text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              style={{backgroundColor: 'var(--kc-dark-glass)'}}
            >
              <Monitor className="w-4 h-4" strokeWidth={1.75} />
              <span>{copy.deskMode}</span>
            </button>
          </div>
        </div>

        <div
          className="rounded-[var(--kc-r-lg)] border border-[var(--kc-crit)] p-5 text-center space-y-4"
          style={{backgroundColor: 'var(--kc-alert-card)'}}
        >
          <div>
            <div className="text-[12.5px]" style={{color: 'var(--kc-alert-ink-soft)'}}>
              {copy.redStep1}
            </div>
            <div className="typo-score-xl mt-1" style={{color: 'var(--kc-alert-num)'}}>
              {formatSignedCurrency(floating, currency)}
            </div>
          </div>

          <div className="border-t border-[var(--kc-dark-glass)] pt-4">
            <div className="text-[12.5px]" style={{color: 'var(--kc-alert-ink-soft)'}}>
              {copy.redStep2}
            </div>
            <div className="text-[16px] font-bold mt-1 tabular-nums">
              {slText} ({copy.bufferLeftFmt(slBufferText)}) · {ddLimitText} ({ddRemainText} pt)
            </div>
          </div>

          <div className="border-t border-[var(--kc-dark-glass)] pt-4">
            <div className="text-[12.5px]" style={{color: 'var(--kc-alert-ink-soft)'}}>
              {copy.redStep3}
            </div>
            <div className="text-[14px] mt-1" style={{color: 'var(--kc-alert-ink)'}}>
              {copy.redNextAdvice}
            </div>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <p className="text-center text-[12px]" style={{color: 'var(--kc-alert-ink-soft)'}}>
            {copy.redAckNote}
          </p>
          <button
            type="button"
            onClick={onAcknowledgeRed}
            aria-label={copy.redAckBtn}
            className="w-full min-h-[48px] rounded-full bg-[var(--kc-crit)] hover:bg-[var(--kc-crit-press)] text-[var(--kc-ink-inverse)] text-[14px] font-bold transition-colors cursor-pointer m3-press"
          >
            {copy.redAckBtn}
          </button>
        </div>
      </div>
    );
  }

  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, animatedScore)) / 100) * circumference;

  const positionsObj = effectiveState.positions;
  const positionsList = positionsObj?.list;

  return (
    <div className="space-y-4 animate-page-enter">
      {/* Mock 3-color switcher */}
      <div className="m3-card rounded-[var(--kc-r-lg)] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[12.5px] font-bold text-[var(--kc-ink)]">
            {copy.riskSentinel} (force_profile)
          </div>
          <div className="typo-caption">{copy.demoBadge}: GREEN / PURPLE / RED</div>
        </div>
        <div className="flex items-center gap-1.5">
          {(['green', 'purple', 'red'] as ForceProfile[]).map((p) => {
            const active = forceProfile === p;
            const colorCls =
              p === 'red'
                ? active
                  ? 'bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] border-[var(--kc-crit)]'
                  : 'bg-[var(--kc-surface)] text-[var(--kc-crit)] border-[var(--kc-line)]'
                : p === 'purple'
                  ? active
                    ? 'bg-[var(--kc-warn)] text-[var(--kc-ink-inverse)] border-[var(--kc-warn)]'
                    : 'bg-[var(--kc-surface)] text-[var(--kc-warn)] border-[var(--kc-line)]'
                  : active
                    ? 'bg-[var(--kc-ok)] text-[var(--kc-ink-inverse)] border-[var(--kc-ok)]'
                    : 'bg-[var(--kc-surface)] text-[var(--kc-ok)] border-[var(--kc-line)]';
            return (
              <button
                key={p}
                type="button"
                onClick={() => onSelectForceProfile(p)}
                aria-label={`Profile ${p}`}
                className={`min-h-[44px] px-3.5 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer m3-press ${colorCls}`}
              >
                {p.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Gauge & Dynamic Threshold Card */}
      <div className="m3-card rounded-[var(--kc-r-xl)] p-5 transition-colors duration-[320ms]">
        {effectiveState.stale && (
          <div className="mb-3 rounded-[var(--kc-r-md)] bg-[var(--kc-notice-bg)] px-3.5 py-2 text-[12.5px] text-[var(--kc-notice-ink)] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>
              {copy.staleBanner} ({effectiveState.code || 'stale'})
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className={`px-3 py-1 rounded-full text-[12px] font-bold transition-colors duration-[320ms] ${badgeStyle}`}>
            {level === 'RED' ? copy.highRiskAckedBadge : level === 'PURPLE' ? copy.cautionBadge : copy.safeBadge}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh risk state"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-[var(--kc-line)] text-[var(--kc-ink-2)] hover:bg-[var(--kc-surface-2)] cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} /> : <RefreshCw className="w-4 h-4" strokeWidth={1.75} />}
            </button>
            <button
              type="button"
              onClick={() => setDeskMode(true)}
              aria-label={copy.deskMode}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full bg-[var(--kc-ink)] text-[var(--kc-ink-inverse)] text-[13px] font-medium cursor-pointer m3-press"
            >
              <Monitor className="w-4 h-4" strokeWidth={1.75} />
              <span>{copy.deskMode}</span>
            </button>
          </div>
        </div>

        {/* Semicircular Score Gauge */}
        <div className="flex flex-col items-center mt-2">
          <div className="relative w-56 h-32 flex items-end justify-center">
            <svg className="w-56 h-32 overflow-visible" viewBox="0 0 200 112" aria-label={copy.riskScoreLabel}>
              <path
                d="M 16 100 A 84 84 0 0 1 184 100"
                fill="none"
                stroke="var(--kc-line-soft)"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M 16 100 A 84 84 0 0 1 184 100"
                fill="none"
                stroke={accentVar}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{transition: 'stroke-dashoffset var(--kc-dur-slow) var(--kc-ease), stroke var(--kc-dur-slow) ease'}}
              />
            </svg>
            <div className="absolute bottom-1 text-center">
              <div className="typo-score-xl transition-colors duration-[320ms]" style={{color: accentVar}}>
                {animatedScore}
              </div>
              <div className="typo-caption">{copy.riskScoreLabel}</div>
            </div>
          </div>

          <p className="typo-body text-[var(--kc-ink-2)] text-center mt-3 max-w-lg tabular-nums">{summaryLine}</p>
        </div>

        {/* Three Dynamic Threshold Scale Bars */}
        <div className="space-y-3.5 mt-6">
          <div>
            <div className="flex justify-between text-[12.5px] mb-1 tabular-nums">
              <span className="text-[var(--kc-ink-2)]">{copy.singleBufferLabel}</span>
              <span className="font-medium text-[var(--kc-ink)]">
                {slBufferText} / {slText}
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-[var(--kc-surface-2)]">
              <div
                className="h-full rounded-full transition-all duration-[320ms]"
                style={{width: `${slProgress}%`, backgroundColor: accentVar}}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[12.5px] mb-1 tabular-nums">
              <span className="text-[var(--kc-ink-2)]">{copy.drawdownLabel}</span>
              <span className="font-medium text-[var(--kc-ink)]">
                {ddPctText} / {ddLimitText} ({ddRemainText} pt)
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-[var(--kc-surface-2)]">
              <div
                className="h-full rounded-full transition-all duration-[320ms]"
                style={{width: `${ddProgress}%`, backgroundColor: 'var(--kc-primary)'}}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[12.5px] mb-1 tabular-nums">
              <span className="text-[var(--kc-ink-2)]">{copy.tpTargetLabel}</span>
              <span className="font-medium text-[var(--kc-ink)]">
                {floating > 0 ? formatSignedCurrency(floating, currency) : formatCurrency(0, currency)} / {tpText}
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-[var(--kc-surface-2)]">
              <div
                className="h-full rounded-full transition-all duration-[320ms]"
                style={{width: `${tpProgress}%`, backgroundColor: 'var(--kc-ok)'}}
              />
            </div>
          </div>
        </div>
      </div>

      {/* LIVE Per-Ticket Positions Card (via GET /api/mt5/state?detail=1 with 20s minimum interval) */}
      <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="typo-card-title text-[var(--kc-ink)]">{copy.positionsTitle}</h2>
            <div className="typo-caption">
              GET /api/mt5/state?detail=1 ·{' '}
              {positionsObj
                ? `${positionsObj.count} (${formatSignedCurrency(positionsObj.floating, currency)})`
                : '90s cache'}
            </div>
          </div>

          <button
            type="button"
            onClick={onFetchDetail}
            disabled={loading || detailCooldownSec > 0}
            aria-label={detailCooldownSec > 0 ? copy.positionsCooldown(detailCooldownSec) : copy.positionsFetchDetail}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full border border-[var(--kc-primary)] text-[var(--kc-primary)] hover:bg-[var(--kc-primary-soft)] text-[12.5px] font-medium cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed m3-press"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} /> : <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />}
            <span className="tabular-nums">
              {detailCooldownSec > 0 ? copy.positionsCooldown(detailCooldownSec) : copy.positionsFetchDetail}
            </span>
          </button>
        </div>

        {positionsObj === null || positionsObj === undefined ? (
          <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] px-4 py-3 text-[12.5px] text-[var(--kc-ink-3)]">
            {copy.positionsNullHint}
          </div>
        ) : positionsObj.count === 0 || !positionsList || positionsList.length === 0 ? (
          <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] px-4 py-4 text-center text-[13px] text-[var(--kc-ink-3)]">
            {copy.positionsEmpty}
          </div>
        ) : (
          <div className="divide-y divide-[var(--kc-line-soft)]">
            {positionsList.map((pos) => {
              const profitPositive = pos.profit >= 0;
              return (
                <div
                  key={String(pos.ticket)}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 tabular-nums"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[14px] text-[var(--kc-ink)]">{pos.symbol}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          pos.side === 'buy'
                            ? 'bg-[var(--kc-primary-soft)] text-[var(--kc-primary-ink)]'
                            : 'bg-[var(--kc-crit-bg)] text-[var(--kc-crit)]'
                        }`}
                      >
                        {pos.side}
                      </span>
                      <span className="text-[12.5px] text-[var(--kc-ink-2)]">{pos.lots.toFixed(2)} lots</span>
                    </div>
                    <div className="typo-caption mt-0.5">
                      #{pos.ticket} · {copy.posPrice}: {pos.open}
                      {pos.price !== undefined ? ` → ${pos.price}` : ''}
                      {pos.sl !== undefined ? ` · SL ${pos.sl}` : ''}
                      {pos.tp !== undefined ? ` · TP ${pos.tp}` : ''}
                    </div>
                  </div>
                  <div
                    className={`text-[16px] font-bold ${
                      profitPositive ? 'text-[var(--kc-ok)]' : 'text-[var(--kc-crit)]'
                    }`}
                  >
                    {formatSignedCurrency(pos.profit, currency)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Only keep LockedModuleCard for features not yet shipped on backend */}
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
  );
}
