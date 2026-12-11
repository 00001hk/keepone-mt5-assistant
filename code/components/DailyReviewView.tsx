import {useEffect, useState} from 'react';
import {ChevronDown, ChevronUp, Loader2, RefreshCw} from 'lucide-react';
import {hermesApi, type HermesRouteResponse, type Lang} from '../mt5AndHermesClient';
import {LockedModuleCard} from './LockedModuleCard';

interface DailyReviewViewProps {
  lang: Lang;
  qaState?: 'normal' | 'empty' | 'loading' | 'stale' | 'error' | 'locked' | 'demo';
  onGoSentinel?: () => void;
}

const FLAG_EVIDENCE: Record<string, {zh: string; en: string}> = {
  无计划加仓: {
    zh: '第 2 笔 · 14:38（演示数据）：在浮亏 −$42 时逆势补仓 0.10 手，导致单笔最大浮亏扩大到 −$96.20。',
    en: 'Trade #2 · 14:38 (Demo): Added 0.10 lot while down -$42, expanding max single loss to -$96.20.',
  },
  止损被手动撤掉: {
    zh: '第 2 笔 · 15:02（演示数据）：你手动取消了原本设好的止损线，平均持仓拉长到 73 分钟。',
    en: 'Trade #2 · 15:02 (Demo): Manually removed the preset stop-loss, extending average hold to 73m.',
  },
};

export function DailyReviewView({lang, qaState = 'normal', onGoSentinel}: DailyReviewViewProps) {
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
      setErrorMsg(
        lang === 'zh' ? '复盘服务暂时繁忙，请稍后重试。' : 'Review service is busy, please try again.',
      );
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
  const effectiveError =
    qaState === 'error'
      ? lang === 'zh'
        ? '复盘服务暂时繁忙，请点击重试。'
        : 'Review service unavailable, tap retry.'
      : errorMsg;
  const isStale = qaState === 'stale';
  const todayLabel = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4 animate-page-enter">
      {/* Page Header with grey small text "演示数据" */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="typo-card-title text-[#0F1319]">
              {lang === 'zh' ? 'AI 日志复盘' : 'AI Daily Review'}
            </h1>
            {(review?.demo ?? true) && (
              <span className="text-[12px] text-[#6B7684] bg-[#F8F9FA] border border-[#DADCE0] px-2 py-0.5 rounded-full">
                {lang === 'zh' ? '演示数据' : 'Demo Data'}
              </span>
            )}
          </div>
          <div className="typo-caption mt-0.5">{todayLabel} · Hermes Review</div>
        </div>

        <button
          type="button"
          onClick={loadReview}
          disabled={loading}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-full border border-[#DADCE0] bg-white text-[12.5px] font-medium text-[#3B4452] hover:bg-[#F8F9FA] cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
          )}
          <span>{lang === 'zh' ? '刷新' : 'Refresh'}</span>
        </button>
      </div>

      {isStale && (
        <div className="rounded-[12px] bg-[#FEF7E0] px-3.5 py-2.5 text-[12.5px] text-[#7A5B00]">
          {lang === 'zh' ? '以下为最近一次复盘缓存快照，非最新收盘数据。' : 'Showing latest cached review snapshot.'}
        </div>
      )}

      {/* S4 UX: Conclusion-First Order -> 1. Plain-language sentence FIRST 2. Clickable flag evidence 3. 4 KPIs */}
      <div className="m3-card rounded-[20px] p-5 space-y-4">
        {effectiveError ? (
          <div className="rounded-[16px] bg-[#FCE8E6] p-4 space-y-3 text-center">
            <p className="typo-body text-[#D93025] font-medium">{effectiveError}</p>
            <button
              type="button"
              onClick={loadReview}
              className="min-h-[44px] px-5 rounded-[12px] bg-[#D93025] text-white text-[13px] font-medium cursor-pointer m3-press"
            >
              {lang === 'zh' ? '重试加载' : 'Retry'}
            </button>
          </div>
        ) : effectiveLoading ? (
          <div className="space-y-3">
            <div className="h-14 rounded-xl animate-skeleton" />
            <div className="h-24 rounded-xl animate-skeleton" />
          </div>
        ) : qaState === 'empty' || !summary ? (
          <div className="py-6 text-center space-y-3">
            <p className="typo-body text-[#6B7684]">
              {lang === 'zh'
                ? '今日暂无已平仓交易记录，当前无需复盘。'
                : 'No closed trades recorded today.'}
            </p>
            {onGoSentinel && (
              <button
                type="button"
                onClick={onGoSentinel}
                className="min-h-[44px] px-5 rounded-[12px] border border-[#1A73E8] text-[#1A73E8] text-[13px] font-medium hover:bg-[#E8F0FE] cursor-pointer"
              >
                {lang === 'zh' ? '去看看风险哨兵' : 'Check Risk Sentinel'}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* 1. Conclusion First */}
            <div className="rounded-[16px] bg-[#FEF7E0] p-4 space-y-1">
              <div className="text-[12px] font-bold text-[#7A5B00]">
                {lang === 'zh' ? '今日核心结论（演示数据）' : 'Today’s Takeaway (Demo)'}
              </div>
              <p className="typo-body font-medium text-[#0F1319]">
                {lang === 'zh'
                  ? `你今天的问题不是方向看错，而是第 2 笔扛单且撤掉了止损（单笔最大亏 −$${Math.abs(summary.max_single_loss)}）；下次浮亏逼近单笔线时别加仓。`
                  : `Today’s loss came from holding and pulling your stop on trade #2 (max loss -$${Math.abs(summary.max_single_loss)}); avoid adding when near your limit.`}
              </p>
            </div>

            {/* 2. Clickable Emotional Flag Tags revealing concrete trade evidence */}
            <div className="space-y-2.5">
              <div className="text-[12.5px] font-medium text-[#3B4452]">
                {lang === 'zh' ? '点开问题标签看当时那一笔（演示）' : 'Tap a flag to inspect the trade (Demo)'}
              </div>
              <div className="flex flex-wrap gap-2">
                {summary.emotional_flags.map((flag) => {
                  const active = selectedFlag === flag;
                  return (
                    <button
                      key={flag}
                      type="button"
                      onClick={() => setSelectedFlag(active ? null : flag)}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer m3-press ${
                        active
                          ? 'bg-[#D93025] border-[#D93025] text-white'
                          : 'bg-[#FCE8E6] border-[#FCE8E6] text-[#D93025]'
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
                <div className="rounded-[12px] bg-[#F8F9FA] border border-[#DADCE0] p-3.5 text-[13px] text-[#3B4452] animate-page-enter">
                  {FLAG_EVIDENCE[selectedFlag]?.[lang] ||
                    (lang === 'zh'
                      ? `${selectedFlag}（演示）：触发于美盘时段，具体逐笔时间线将在接入成交历史后开放。`
                      : `${selectedFlag} (Demo): Occurred during US session; full timeline unlocks with history API.`)}
                </div>
              )}
            </div>

            {/* 3. TP Trail + 4 Supporting KPIs */}
            <div className="rounded-[12px] bg-[#F8F9FA] border border-[#E9ECF0] px-3.5 py-2.5 text-[13px] text-[#3B4452]">
              <span className="font-semibold text-[#0F1319]">
                {lang === 'zh' ? '止盈轨迹：' : 'TP Trail: '}
              </span>
              {summary.tp_trail_note}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums pt-1">
              <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E9ECF0] p-3">
                <div className="typo-caption">{lang === 'zh' ? '笔数' : 'Trades'}</div>
                <div className="text-[20px] font-bold text-[#0F1319] mt-0.5">{summary.trade_count}</div>
              </div>
              <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E9ECF0] p-3">
                <div className="typo-caption">{lang === 'zh' ? '净盈亏' : 'Net PnL'}</div>
                <div
                  className={`text-[20px] font-bold mt-0.5 ${
                    summary.net_pnl >= 0 ? 'text-[#188038]' : 'text-[#D93025]'
                  }`}
                >
                  {summary.net_pnl >= 0 ? `+$${summary.net_pnl}` : `-$${Math.abs(summary.net_pnl)}`}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E9ECF0] p-3">
                <div className="typo-caption">{lang === 'zh' ? '最大单笔' : 'Max Single'}</div>
                <div className="text-[20px] font-bold text-[#D93025] mt-0.5">-${Math.abs(summary.max_single_loss)}</div>
              </div>
              <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E9ECF0] p-3">
                <div className="typo-caption">{lang === 'zh' ? '平均持仓' : 'Avg Hold'}</div>
                <div className="text-[20px] font-bold text-[#0F1319] mt-0.5">{summary.avg_hold_minutes}m</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Half (Locked): Per-ticket timeline */}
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
