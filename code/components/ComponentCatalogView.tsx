import {useState} from 'react';
import {AlertCircle, Check, Plus, ShieldCheck, X} from 'lucide-react';
import type {AssistantVisualState} from '../types';
import type {Lang} from '../i18n';
import {LockedModuleCard} from './LockedModuleCard';
import {SensoryAssistantLogo} from './SensoryAssistantLogo';

interface ComponentCatalogViewProps {
  lang: Lang;
}

const TOKEN_LIST = [
  {name: 'Page BG', cssVar: '--kc-bg', textVar: '--kc-ink', border: true},
  {name: 'Container', cssVar: '--kc-surface-2', textVar: '--kc-ink', border: true},
  {name: 'Line / Stroke', cssVar: '--kc-line', textVar: '--kc-ink', border: false},
  {name: 'Primary Ink', cssVar: '--kc-ink', textVar: '--kc-ink-inverse', border: false},
  {name: 'Secondary Ink', cssVar: '--kc-ink-2', textVar: '--kc-ink-inverse', border: false},
  {name: 'Caption Ink', cssVar: '--kc-ink-3', textVar: '--kc-ink-inverse', border: false},
  {name: 'Placeholder', cssVar: '--kc-ink-4', textVar: '--kc-ink', border: false},
  {name: 'Primary Blue', cssVar: '--kc-primary', textVar: '--kc-ink-inverse', border: false},
  {name: 'Blue Press', cssVar: '--kc-primary-press', textVar: '--kc-ink-inverse', border: false},
  {name: 'Blue Soft', cssVar: '--kc-primary-soft', textVar: '--kc-primary-ink', border: false},
  {name: 'Risk Green', cssVar: '--kc-ok', textVar: '--kc-ink-inverse', border: false},
  {name: 'Risk Purple', cssVar: '--kc-warn', textVar: '--kc-ink-inverse', border: false},
  {name: 'Risk Red', cssVar: '--kc-crit', textVar: '--kc-ink-inverse', border: false},
  {name: 'Notice BG', cssVar: '--kc-notice-bg', textVar: '--kc-notice-ink', border: true},
];

const MOTION_SPECS = [
  {sceneZh: '页面切换', sceneEn: 'Page Transition', spec: '220ms var(--kc-ease), opacity + 8px translateY'},
  {sceneZh: '卡片按压', sceneEn: 'Card Press', spec: '90ms scale(0.985)'},
  {sceneZh: '三色切换', sceneEn: 'Risk Color Switch', spec: '320ms transition + tabular-nums roll (0ms reduced-motion)'},
  {sceneZh: '骨架屏', sceneEn: 'Skeleton Shimmer', spec: '1.2s linear infinite (initial load only)'},
  {sceneZh: '红色警报', sceneEn: 'Red Alert', spec: '1.6s breathe -> static 4px border under prefers-reduced-motion'},
  {sceneZh: '感官 Logo', sceneEn: 'Sensory Logo', spec: 'IDLE 2.8s / SCANNING 1.4s / ALERT 1.2s (disabled reduced-motion)'},
];

export function ComponentCatalogView({lang}: ComponentCatalogViewProps) {
  const [logoState, setLogoState] = useState<AssistantVisualState>('IDLE');
  const [sampleModalOpen, setSampleModalOpen] = useState(false);

  return (
    <div className="space-y-6 animate-page-enter pb-8">
      <div>
        <h1 className="typo-page-title text-[var(--kc-ink)]">
          {lang === 'zh' ? '组件清单与设计令牌' : 'Component Catalog & Design Tokens'}
        </h1>
        <p className="typo-caption mt-1">
          {lang === 'zh'
            ? '全仓颜色引用 styles/tokens.css (--kc-*)，支持 prefers-reduced-motion 降级与 44px 最小触控区。'
            : 'All colors strictly reference styles/tokens.css (--kc-*) with prefers-reduced-motion and 44px touch targets.'}
        </p>
      </div>

      {/* 1. Design Tokens */}
      <section className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3">
        <h2 className="typo-card-title text-[var(--kc-ink)]">
          {lang === 'zh' ? '1. 设计令牌 (--kc-*)' : '1. Design Tokens (--kc-*)'}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {TOKEN_LIST.map((c) => (
            <div
              key={c.cssVar}
              className={`rounded-[var(--kc-r-md)] p-2.5 text-[11px] font-medium ${
                c.border ? 'border border-[var(--kc-line)]' : ''
              }`}
              style={{backgroundColor: `var(${c.cssVar})`, color: `var(${c.textVar})`}}
            >
              <div className="font-bold truncate">{c.cssVar}</div>
              <div className="opacity-85 truncate">{c.name}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[12px] text-[var(--kc-ink-3)]">
          <span>{lang === 'zh' ? 'Logo 四色令牌：' : 'Logo 4-color tokens:'}</span>
          {['--kc-g-blue', '--kc-g-red', '--kc-g-yellow', '--kc-g-green'].map((v) => (
            <span key={v} className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-full inline-block" style={{backgroundColor: `var(${v})`}} />
              {v}
            </span>
          ))}
        </div>
      </section>

      {/* 2. Typography Scale */}
      <section className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3">
        <h2 className="typo-card-title text-[var(--kc-ink)]">
          {lang === 'zh' ? '2. 字号阶梯（5 档）' : '2. Typography (5 Tiers)'}
        </h2>
        <div className="space-y-2.5 divide-y divide-[var(--kc-line-soft)]">
          <div className="pt-1 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-page-title">页面大标题 26 / 34 / 700</span>
            <span className="typo-caption">--kc-t-hero</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-card-title">卡片标题 16 / 24 / 700</span>
            <span className="typo-caption">--kc-t-h2</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-body">正文内容 14 / 22 / 400 — 只提醒、不下单、不托管资金</span>
            <span className="typo-caption">--kc-t-body</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-caption">辅助说明 12.5 / 19 / 400 — 次要注释与时间</span>
            <span className="typo-caption">--kc-t-cap</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-score-xl text-[var(--kc-ok)]">97,803.04</span>
            <span className="typo-caption">tabular-nums · --kc-t-num</span>
          </div>
        </div>
      </section>

      {/* 3. Interactive Components */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-4">
          <h2 className="typo-card-title text-[var(--kc-ink)]">
            {lang === 'zh' ? '3. 按钮与状态标签（热区 >=44）' : '3. Buttons & Badges'}
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-label="Primary Button"
              className="min-h-[44px] px-5 rounded-[var(--kc-r-md)] bg-[var(--kc-primary)] hover:bg-[var(--kc-primary-press)] text-[var(--kc-ink-inverse)] text-[14px] font-medium cursor-pointer m3-press"
            >
              Primary
            </button>
            <button
              type="button"
              aria-label="Secondary Button"
              className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] bg-[var(--kc-surface)] border border-[var(--kc-line)] text-[var(--kc-ink)] hover:bg-[var(--kc-surface-2)] text-[14px] font-medium cursor-pointer m3-press"
            >
              Secondary
            </button>
            <button
              type="button"
              aria-label="Danger Button"
              className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] text-[14px] font-medium cursor-pointer m3-press"
            >
              Danger
            </button>
            <button
              type="button"
              disabled
              aria-label="Disabled Pill"
              className="min-h-[44px] px-4 rounded-full bg-[var(--kc-line-soft)] text-[var(--kc-ink-3)] text-[13px] font-medium cursor-not-allowed"
            >
              Disabled
            </button>
            <button
              type="button"
              aria-label="Add Icon Button"
              className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--kc-primary-soft)] text-[var(--kc-primary-ink)] flex items-center justify-center cursor-pointer m3-press"
            >
              <Plus className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[var(--kc-ok-bg)] text-[var(--kc-ok)]">
              GREEN
            </span>
            <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[var(--kc-warn-bg)] text-[var(--kc-warn)]">
              PURPLE
            </span>
            <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[var(--kc-crit-bg)] text-[var(--kc-crit)]">
              RED
            </span>
            <span className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[var(--kc-notice-bg)] text-[var(--kc-notice-ink)]">
              Demo
            </span>
            <button
              type="button"
              onClick={() => setSampleModalOpen(true)}
              aria-label="Preview confirmation dialog"
              className="min-h-[44px] px-3 text-[12.5px] font-medium text-[var(--kc-primary)] hover:underline cursor-pointer"
            >
              {lang === 'zh' ? '预览确认弹窗' : 'Preview Dialog'}
            </button>
          </div>
        </div>

        <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3">
          <h2 className="typo-card-title text-[var(--kc-ink)]">
            {lang === 'zh' ? '4. 输入框与错误关联 (aria-describedby)' : '4. Inputs & Error Link'}
          </h2>
          <input
            type="text"
            aria-label="Sample valid input"
            defaultValue="1515448353"
            className="w-full h-[50px] rounded-[var(--kc-r-md)] border border-[var(--kc-line)] px-3.5 text-[14px] focus:border-[var(--kc-primary)] focus:ring-2 focus:ring-[var(--kc-primary)] outline-none"
          />
          <div>
            <input
              type="text"
              aria-label="Sample invalid input"
              aria-invalid={true}
              aria-describedby="catalog-sample-err"
              defaultValue="Bad-Server"
              className="w-full h-[50px] rounded-[var(--kc-r-md)] border border-[var(--kc-crit)] ring-2 ring-[var(--kc-crit)]/25 px-3.5 text-[14px] outline-none"
            />
            <p id="catalog-sample-err" className="mt-1 text-[12.5px] text-[var(--kc-crit)] flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>连不到这个服务器，检查服务器名</span>
            </p>
          </div>
        </div>
      </section>

      {/* 4. Lock Overlay & Motion Specs */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="typo-card-title text-[var(--kc-ink)]">
              {lang === 'zh' ? '5. 感官助理三态' : '5. Sensory Logo States'}
            </h2>
            <div className="flex gap-1">
              {(['IDLE', 'SCANNING', 'ALERT_HIGH_RISK'] as AssistantVisualState[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setLogoState(st)}
                  aria-label={`Set logo state ${st}`}
                  className={`min-h-[36px] px-2.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                    logoState === st
                      ? 'bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)] border-[var(--kc-primary)]'
                      : 'bg-[var(--kc-surface)] text-[var(--kc-ink-2)] border-[var(--kc-line)]'
                  }`}
                >
                  {st === 'ALERT_HIGH_RISK' ? 'ALERT' : st}
                </button>
              ))}
            </div>
          </div>
          <SensoryAssistantLogo
            visualState={logoState}
            riskLevel={logoState === 'ALERT_HIGH_RISK' ? 'RED' : 'GREEN'}
            lang={lang}
          />
        </div>

        <div className="space-y-4">
          <LockedModuleCard
            titleZh="6. 磨砂锁态组件 (blur 6px + 60% 白)"
            titleEn="6. Frosted Lock Overlay"
            descZh="无出口按钮；仅保留锁图、一句说明与可选倒计时"
            descEn="No exit buttons; lock icon, one-line copy, optional countdown"
            countdownZh="示例倒计时：预计 1–2 周"
            countdownEn="Sample ETA: 1-2 weeks"
            lang={lang}
          />

          <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-2.5">
            <h2 className="typo-card-title text-[var(--kc-ink)]">
              {lang === 'zh' ? '7. 动效与 reduced-motion 规范' : '7. Motion & Reduced-Motion'}
            </h2>
            <div className="divide-y divide-[var(--kc-line-soft)] text-[12.5px]">
              {MOTION_SPECS.map((m) => (
                <div key={m.sceneEn} className="py-2 flex items-start justify-between gap-3">
                  <span className="font-semibold text-[var(--kc-ink)] shrink-0">
                    {lang === 'zh' ? m.sceneZh : m.sceneEn}
                  </span>
                  <span className="text-[var(--kc-ink-3)] text-right">{m.spec}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {sampleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{backgroundColor: 'var(--kc-scrim)'}}
        >
          <div className="m3-card-elevated rounded-[var(--kc-r-xl)] max-w-sm w-full p-5 space-y-3 bg-[var(--kc-surface)] animate-page-enter">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[var(--kc-primary)]" strokeWidth={1.75} />
                <h3 className="typo-card-title text-[var(--kc-ink)]">二次确认弹窗示例</h3>
              </div>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                aria-label="Close sample modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[var(--kc-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="typo-body text-[var(--kc-ink-2)]">
              确认解绑后将删除保存的只读凭据，组件使用 --kc-r-xl 与三层阴影。
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                aria-label="Cancel"
                className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] border border-[var(--kc-line)] text-[14px] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                aria-label="Confirm"
                className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)] text-[14px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-4 h-4" strokeWidth={1.75} />
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
