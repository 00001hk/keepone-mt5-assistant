import {Clock, Lock} from 'lucide-react';
import type {Lang} from '../mt5AndHermesClient';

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
  return (
    <div className="relative rounded-[16px] border border-[#DADCE0] bg-[#F8F9FA] overflow-hidden p-4 min-h-[156px]">
      {/* Blurred placeholder skeleton underneath */}
      <div className="space-y-3 select-none opacity-40 pointer-events-none" aria-hidden="true">
        <div className="h-4 w-1/3 rounded bg-[#DADCE0]" />
        <div className="h-10 w-full rounded-xl bg-[#E9ECF0]" />
        <div className="h-10 w-full rounded-xl bg-[#E9ECF0]" />
      </div>

      {/* Exact spec: backdrop-filter: blur(6px) + 60% white + centered lock + 1-line text + optional countdown + NO exit buttons */}
      <div className="absolute inset-0 bg-white/60 backdrop-blur-[6px] flex flex-col items-center justify-center px-5 py-4 text-center">
        <div className="w-10 h-10 rounded-full bg-[#E8F0FE] text-[#1967D2] flex items-center justify-center mb-2">
          <Lock className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="typo-card-title text-[#0F1319]">{lang === 'zh' ? titleZh : titleEn}</div>
        <div className="typo-caption mt-1 max-w-md">{lang === 'zh' ? descZh : descEn}</div>

        {(countdownZh || countdownEn) && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#3B4452] bg-[#F8F9FA] border border-[#DADCE0] px-2.5 py-1 rounded-full">
            <Clock className="w-3.5 h-3.5 text-[#1A73E8]" strokeWidth={1.75} />
            <span>{lang === 'zh' ? countdownZh : countdownEn}</span>
          </div>
        )}

        {(disabledActionLabelZh || disabledActionLabelEn) && (
          <button
            type="button"
            disabled
            className="mt-3 min-h-[44px] px-5 rounded-full bg-[#E9ECF0] text-[#6B7684] text-[13px] font-medium cursor-not-allowed"
          >
            {lang === 'zh' ? disabledActionLabelZh : disabledActionLabelEn}
          </button>
        )}
      </div>
    </div>
  );
}
