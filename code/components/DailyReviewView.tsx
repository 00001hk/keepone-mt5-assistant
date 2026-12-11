import {useEffect, useState} from 'react';
import {ChevronDown, ChevronUp, Loader2, RefreshCw} from 'lucide-react';
import {formatSignedCurrency, getCopy, type Lang} from '../i18n';
import {hermesApi, type HermesRouteResponse} from '../mt5AndHermesClient';
import {LockedModuleCard} from './LockedModuleCard';

interface DailyReviewViewProps {
  lang: Lang;
  qaState?: 'normal' | 'empty' | 'loading' | 'stale' | 'error' | 'locked' | 'demo';
  onGoSentinel?: () => void;
}

const FLAG_EVIDENCE: Record<string, {zh: string; en: string}> = {
  无计划加仓: {
    zh: '第 2 笔 · 14:38（演示数据）：在浮亏 −$42 时逆势补仓 0.10 手，导致单笔最大浮亏扩大到 −$96.20。',
    en: 'Trade #2 · 14:38 (Demo): Added 0.10 lot while down −$42, expanding max single loss to −$96.20.',
  },
  止损被手动撤掉: {
    zh: '第 2 笔 · 15:02（演示数据）：你手动取消了原本设好的止损线，平均持仓拉长到 73 分钟。',
    en: 'Trade #2 · 15:02 (Demo): Manually removed the preset stop-loss, extending average hold to 73m.',
  },
};

export function DailyReviewView({lang, qaState = 'normal', onGoSentinel}: DailyReviewViewProps) {
  const copy = getCopy(lang);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [review, setReview] = useState<HermesRouteResponse | null>(null);
  const [selectedFlag, setSelectedFlag] = useState<string | null>(null);

  const loadReview = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const revRes = await hermesApi.route({action: 'DAILY_REVIEW'});
      setReview(revRes);
      const firstFlag = revRes?.review_summary?.emotional_flags?.[0] || null;
      setSelectedFlag(firstFlag);
    } catch {
      setErrorMsg(copy.reviewError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = qaState === 'empty' ? null : review?.review_summary;
  const effectiveLoading = qaState === 'loading' || (loading && !summary);
  const effectiveError = qaState === 'error' ? copy.reviewError : errorMsg;
  const isStale = qaState === 'stale';
  const todayLabel = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4 animate-page-enter">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="typo-card-title text-[var(--kc-ink)]">{copy.dailyReview}</h1>
            {(review?.demo ?? true) && (
              <span className="text-[12px] text-[var(--kc-ink-3)] bg-[var(--kc-surface-2)] border border-[var(--kc-line)] px-2 py-0.5 rounded-full">
                {copy.demoDataBadge}
              </span>
            )}
          </div>
          <div className="typo-caption mt-0.5">{todayLabel} · Hermes Review</div>
        </div>

        <button
          type="button"
          onClick={loadReview}
          disabled={loading}
          aria-label="Refresh daily review"
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-full border border-[var(--kc-line)] bg-[var(--kc-surface)] text-[12.5px] font-medium text-[var(--kc-ink-2)] hover:bg-[var(--kc-surface-2)] cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
          )}
          <span>{copy.retry}</span>
        </button>
      </div>

      {isStale && (
        <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-notice-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--kc-notice-ink)]">
          {copy.staleBanner}
        </div>
      )}

      <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-4">
        {effectiveError ? (
          <div className="rounded-[var(--kc-r-lg)] bg-[var(--kc-crit-bg)] p-4 space-y-3 text-center">
            <p className="typo-body text-[var(--kc-crit)] font-medium">{effectiveError}</p>
            <button
              type="button"
              onClick={loadReview}
              aria-label={copy.retry}
              className="min-h-[44px] px-5 rounded-[var(--kc-r-md)] bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] text-[13px] font-medium cursor-pointer m3-press"
            >
              {copy.retry}
            </button>
          </div>
        ) : effectiveLoading ? (
          <div className="space-y-3">
            <div className="h-14 rounded-[var(--kc-r-md)] animate-skeleton" />
            <div className="h-24 rounded-[var(--kc-r-md)] animate-skeleton" />
          </div>
        ) : qaState === 'empty' || !summary ? (
          <div className="py-6 text-center space-y-3">
            <p className="typo-body text-[var(--kc-ink-3)]">{copy.reviewEmpty}</p>
            {onGoSentinel && (
              <button
                type="button"
                onClick={onGoSentinel}
                aria-label={copy.riskSentinel}
                className="min-h-[44px] px-5 rounded-[var(--kc-r-md)] border border-[var(--kc-primary)] text-[var(--kc-primary)] text-[13px] font-medium hover:bg-[var(--kc-primary-soft)] cursor-pointer"
              >
                {copy.riskSentinel}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* 1. Conclusion First */}
            <div className="rounded-[var(--kc-r-lg)] bg-[var(--kc-notice-bg)] p-4 space-y-1">
              <div className="text-[12px] font-bold text-[var(--kc-notice-ink)]">{copy.reviewTakeaway}</div>
              <p className="typo-body font-medium text-[var(--kc-ink)]">
                {lang === 'zh'
                  ? `你今天的问题不是方向看错，而是第 2 笔扛单且撤掉了止损（单笔最大亏 ${formatSignedCurrency(summary.max_single_loss)}）；下次浮亏逼近单笔线时别加仓。`
                  : `Today’s primary loss came from holding and pulling your stop on trade #2 (max ${formatSignedCurrency(summary.max_single_loss)}); avoid adding near your limit.`}
              </p>
            </div>

            {/* 2. Clickable Emotional Flag Tags revealing concrete trade evidence */}
            <div className="space-y-2.5">
              <div className="text-[12.5px] font-medium text-[var(--kc-ink-2)]">{copy.reviewFlagsHint}</div>
              <div className="flex flex-wrap gap-2">
                {summary.emotional_flags.map((flag) => {
                  const active = selectedFlag === flag;
                  return (
                    <button
                      key={flag}
                      type="button"
                      onClick={() => setSelectedFlag(active ? null : flag)}
                      aria-expanded={active}
                      aria-label={flag}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer m3-press ${
                        active
                          ? 'bg-[var(--kc-crit)] border-[var(--kc-crit)] text-[var(--kc-ink-inverse)]'
                          : 'bg-[var(--kc-crit-bg)] border-[var(--kc-crit-bg)] text-[var(--kc-crit)]'
                      }`}
                    >
                      <span>{flag}</span>
                      {active ? (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedFlag && (
                <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-surface-2)] border border-[var(--kc-line)] p-3.5 text-[13px] text-[var(--kc-ink-2)] animate-page-enter">
                  {(lang === 'zh' ? FLAG_EVIDENCE[selectedFlag]?.zh : FLAG_EVIDENCE[selectedFlag]?.en) ||
                    `${selectedFlag} (${copy.demoBadge}): ${review?.reply_text || ''}`}
                </div>
              )}
            </div>

            {/* 3. TP Trail + 4 Supporting KPIs */}
            <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] px-3.5 py-2.5 text-[13px] text-[var(--kc-ink-2)]">
              <span className="font-semibold text-[var(--kc-ink)]">{copy.reviewTpTrail}</span>
              {summary.tp_trail_note}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums pt-1">
              <div className="rounded-[var(--kc-r-lg)] bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] p-3">
                <div className="typo-caption">{copy.reviewTrades}</div>
                <div className="text-[20px] font-bold text-[var(--kc-ink)] mt-0.5">{summary.trade_count}</div>
              </div>
              <div className="rounded-[var(--kc-r-lg)] bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] p-3">
                <div className="typo-caption">{copy.reviewNetPnl}</div>
                <div
                  className={`text-[20px] font-bold mt-0.5 ${
                    summary.net_pnl >= 0 ? 'text-[var(--kc-ok)]' : 'text-[var(--kc-crit)]'
                  }`}
                >
                  {formatSignedCurrency(summary.net_pnl)}
                </div>
              </div>
              <div className="rounded-[var(--kc-r-lg)] bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] p-3">
                <div className="typo-caption">{copy.reviewMaxLoss}</div>
                <div className="text-[20px] font-bold text-[var(--kc-crit)] mt-0.5">
                  {formatSignedCurrency(-Math.abs(summary.max_single_loss))}
                </div>
              </div>
              <div className="rounded-[var(--kc-r-lg)] bg-[var(--kc-surface-2)] border border-[var(--kc-line-soft)] p-3">
                <div className="typo-caption">{copy.reviewAvgHold}</div>
                <div className="text-[20px] font-bold text-[var(--kc-ink)] mt-0.5">{summary.avg_hold_minutes}m</div>
              </div>
            </div>
          </>
        )}
      </div>

      <LockedModuleCard
        titleZh="逐笔时间线"
        titleEn="Per-Trade Timeline"
        descZh="解锁后可看逐笔时间线"
        descEn="Unlock to inspect per-trade execution timeline"
        disabledActionLabelZh="逐笔时间线待开放"
        disabledActionLabelEn="Timeline Locked"
        lang={lang}
      />
    </div>
  );
}
