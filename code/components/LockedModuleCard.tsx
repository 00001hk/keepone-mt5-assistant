import {Clock, Lock} from 'lucide-react';
import type {Lang} from '../i18n';

interface LockedModuleCardProps {
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  countdownZh?: string;
  countdownEn?: string;
  disabledActionLabelZh?: string;
  disabledActionLabelEn?: string;
  lang: Lang;
}

export function LockedModuleCard({
  titleZh,
  titleEn,
  descZh,
  descEn,
  countdownZh,
  countdownEn,
  disabledActionLabelZh,
  disabledActionLabelEn,
  lang,
}: LockedModuleCardProps) {
  const isZh = lang === 'zh';
  const title = isZh ? titleZh : titleEn;
  const desc = isZh ? descZh : descEn;
  const countdown = isZh ? countdownZh : countdownEn;
  const disabledAction = isZh ? disabledActionLabelZh : disabledActionLabelEn;

  return (
    <div className="relative rounded-[var(--kc-r-lg)] border border-[var(--kc-line)] bg-[var(--kc-surface-2)] overflow-hidden p-4 min-h-[156px]">
      <div className="space-y-3 select-none opacity-40 pointer-events-none" aria-hidden="true">
        <div className="h-4 w-1/3 rounded bg-[var(--kc-line)]" />
        <div className="h-10 w-full rounded-[var(--kc-r-md)] bg-[var(--kc-line-soft)]" />
        <div className="h-10 w-full rounded-[var(--kc-r-md)] bg-[var(--kc-line-soft)]" />
      </div>

      {/* Exact spec: backdrop-filter: blur(6px) + 60% white + centered lock + 1-line text + optional countdown + NO exit buttons */}
      <div
        className="absolute inset-0 backdrop-blur-[6px] flex flex-col items-center justify-center px-5 py-4 text-center"
        style={{backgroundColor: 'var(--kc-glass-white)'}}
      >
        <div className="w-10 h-10 rounded-full bg-[var(--kc-primary-soft)] text-[var(--kc-primary-ink)] flex items-center justify-center mb-2">
          <Lock className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="typo-card-title text-[var(--kc-ink)]">{title}</div>
        <div className="typo-caption mt-1 max-w-md">{desc}</div>

        {countdown && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--kc-ink-2)] bg-[var(--kc-surface-2)] border border-[var(--kc-line)] px-2.5 py-1 rounded-full">
            <Clock className="w-3.5 h-3.5 text-[var(--kc-primary)]" strokeWidth={1.75} />
            <span>{countdown}</span>
          </div>
        )}

        {disabledAction && (
          <button
            type="button"
            disabled
            aria-label={disabledAction}
            className="mt-3 min-h-[44px] px-5 rounded-full bg-[var(--kc-line-soft)] text-[var(--kc-ink-3)] text-[13px] font-medium cursor-not-allowed"
          >
            {disabledAction}
          </button>
        )}
      </div>
    </div>
  );
}
