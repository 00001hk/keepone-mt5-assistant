import {useState} from 'react';
import {AlertCircle, Check, Plus, ShieldCheck, X} from 'lucide-react';
import type {AssistantVisualState} from '../types';
import type {Lang} from '../mt5AndHermesClient';
import {LockedModuleCard} from './LockedModuleCard';
import {SensoryAssistantLogo} from './SensoryAssistantLogo';

interface ComponentCatalogViewProps {
  lang: Lang;
}

const COLOR_TOKENS = [
  {name: 'Page BG', hex: '#FFFFFF', text: '#0F1319', border: true},
  {name: 'Container', hex: '#F8F9FA', text: '#0F1319', border: true},
  {name: 'Divider / Stroke', hex: '#DADCE0', text: '#0F1319', border: false},
  {name: 'Primary Ink', hex: '#0F1319', text: '#FFFFFF', border: false},
  {name: 'Secondary Ink', hex: '#3B4452', text: '#FFFFFF', border: false},
  {name: 'Caption Ink', hex: '#6B7684', text: '#FFFFFF', border: false},
  {name: 'Placeholder', hex: '#AEB6C2', text: '#0F1319', border: false},
  {name: 'Primary Blue', hex: '#1A73E8', text: '#FFFFFF', border: false},
  {name: 'Blue Hover', hex: '#1765CC', text: '#FFFFFF', border: false},
  {name: 'Blue Tint', hex: '#E8F0FE', text: '#1967D2', border: false},
  {name: 'Risk Green', hex: '#188038', text: '#FFFFFF', border: false},
  {name: 'Risk Purple', hex: '#7C3AED', text: '#FFFFFF', border: false},
  {name: 'Risk Red', hex: '#D93025', text: '#FFFFFF', border: false},
  {name: 'Notice BG', hex: '#FEF7E0', text: '#7A5B00', border: true},
];

const MOTION_SPECS = [
  {sceneZh: '页面切换', sceneEn: 'Page Transition', spec: '220ms cubic-bezier(.2,0,0,1)，淡入 + 8px 上移'},
  {sceneZh: '卡片按压', sceneEn: 'Card Press', spec: '90ms scale(0.985)'},
  {sceneZh: '三色切换', sceneEn: 'Risk Color Switch', spec: '320ms 颜色过渡 + tabular-nums 数字滚动'},
  {sceneZh: '骨架屏', sceneEn: 'Skeleton Shimmer', spec: '1.2s 循环微光（仅首屏）'},
  {sceneZh: '红色警报', sceneEn: 'Red Alert', spec: '1.6s 呼吸 + 深红黑底（reduced-motion 降级静态红边）'},
  {sceneZh: '感官 Logo', sceneEn: 'Sensory Logo', spec: 'IDLE 2.8s 呼吸 / SCANNING 1.4s 扫光 / ALERT 1.2s 脉冲'},
];

export function ComponentCatalogView({lang}: ComponentCatalogViewProps) {
  const [logoState, setLogoState] = useState<AssistantVisualState>('IDLE');
  const [sampleModalOpen, setSampleModalOpen] = useState(false);

  return (
    <div className="space-y-6 animate-page-enter pb-8">
      <div>
        <h1 className="typo-page-title text-[#0F1319]">
          {lang === 'zh' ? '组件清单与动效说明' : 'Component Catalog & Motion Specs'}
        </h1>
        <p className="typo-caption mt-1">
          {lang === 'zh'
            ? '依据 docs/design-brief-round1.md：白底克制、5 档字号、3 层柔阴影、仅允许 6 类动效。'
            : 'Per docs/design-brief-round1.md: pure white base, 5 type tiers, 3-tier shadows, constrained motion.'}
        </p>
      </div>

      {/* 1. Colors */}
      <section className="m3-card rounded-[20px] p-5 space-y-3">
        <h2 className="typo-card-title text-[#0F1319]">{lang === 'zh' ? '1. 颜色令牌' : '1. Color Tokens'}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {COLOR_TOKENS.map((c) => (
            <div
              key={c.hex}
              className={`rounded-[12px] p-2.5 text-[11px] font-medium ${
                c.border ? 'border border-[#DADCE0]' : ''
              }`}
              style={{backgroundColor: c.hex, color: c.text}}
            >
              <div className="font-bold">{c.hex}</div>
              <div className="opacity-85 truncate">{c.name}</div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-1 text-[12px] text-[#6B7684]">
          <span>{lang === 'zh' ? 'Google 四色点缀（仅 Logo）：' : 'Google 4-color (Logo only):'}</span>
          {['#4285F4', '#EA4335', '#FBBC05', '#34A853'].map((hex) => (
            <span key={hex} className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-full inline-block" style={{backgroundColor: hex}} />
              {hex}
            </span>
          ))}
        </div>
      </section>

      {/* 2. Typography Scale */}
      <section className="m3-card rounded-[20px] p-5 space-y-3">
        <h2 className="typo-card-title text-[#0F1319]">{lang === 'zh' ? '2. 字号阶梯（5 档）' : '2. Typography (5 Tiers)'}</h2>
        <div className="space-y-2.5 divide-y divide-[#E9ECF0]">
          <div className="pt-1 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-page-title">页面大标题 26 / 34 / 700</span>
            <span className="typo-caption">letter-spacing: -0.01em</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-card-title">卡片标题 16 / 24 / 700</span>
            <span className="typo-caption">#0F1319</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-body">正文内容 14 / 22 / 400 — 只提醒、不下单、不托管资金</span>
            <span className="typo-caption">#3B4452</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-caption">辅助说明 12.5 / 19 / 400 — 次要注释与时间</span>
            <span className="typo-caption">#6B7684</span>
          </div>
          <div className="pt-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="typo-score-xl text-[#188038]">97,803.04</span>
            <span className="typo-caption">等宽数字 tabular-nums · 48px / 700</span>
          </div>
        </div>
      </section>

      {/* 3. Interactive Components: Buttons, Inputs, Tags, Cards, Lock, Modal */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="m3-card rounded-[20px] p-5 space-y-4">
          <h2 className="typo-card-title text-[#0F1319]">{lang === 'zh' ? '3. 按钮与标签（热区 >=44）' : '3. Buttons & Badges'}</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              className="min-h-[44px] px-5 rounded-[12px] bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[14px] font-medium cursor-pointer m3-press"
            >
              主按钮 Primary
            </button>
            <button
              type="button"
              className="min-h-[44px] px-4 rounded-[12px] bg-white border border-[#DADCE0] text-[#0F1319] hover:bg-[#F8F9FA] text-[14px] font-medium cursor-pointer m3-press"
            >
              次按钮
            </button>
            <button
              type="button"
              className="min-h-[44px] px-4 rounded-[12px] bg-[#D93025] text-white text-[14px] font-medium cursor-pointer m3-press"
            >
              高危确认
            </button>
            <button
              type="button"
              disabled
              className="min-h-[44px] px-4 rounded-full bg-[#E9ECF0] text-[#6B7684] text-[13px] font-medium cursor-not-allowed"
            >
              置灰胶囊
            </button>
            <button
              type="button"
              aria-label="Icon Button"
              className="min-w-[44px] min-h-[44px] rounded-full bg-[#E8F0FE] text-[#1967D2] flex items-center justify-center cursor-pointer m3-press"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[#E6F4EA] text-[#188038]">安全 GREEN</span>
            <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[#F3E8FF] text-[#7C3AED]">警戒 PURPLE</span>
            <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[#FCE8E6] text-[#D93025]">高危 RED</span>
            <span className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[#FEF7E0] text-[#7A5B00]">演示数据</span>
            <button
              type="button"
              onClick={() => setSampleModalOpen(true)}
              className="min-h-[44px] px-3 text-[12.5px] font-medium text-[#1A73E8] hover:underline cursor-pointer"
            >
              {lang === 'zh' ? '预览确认弹窗' : 'Preview Dialog'}
            </button>
          </div>
        </div>

        <div className="m3-card rounded-[20px] p-5 space-y-3">
          <h2 className="typo-card-title text-[#0F1319]">{lang === 'zh' ? '4. 输入框（50 高 · 12 圆角）' : '4. Inputs (50px / 12px)'}</h2>
          <input
            type="text"
            defaultValue="1515448353"
            className="w-full h-[50px] rounded-[12px] border border-[#DADCE0] px-3.5 text-[14px] focus:border-[#1A73E8] focus:ring-2 focus:ring-[#1A73E8] outline-none"
          />
          <div>
            <input
              type="text"
              defaultValue="Bad-Server"
              className="w-full h-[50px] rounded-[12px] border border-[#D93025] ring-2 ring-[#D93025]/25 px-3.5 text-[14px] outline-none"
            />
            <p className="mt-1 text-[12.5px] text-[#D93025] flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>连不到这个服务器，检查服务器名</span>
            </p>
          </div>
        </div>
      </section>

      {/* 4. Lock Overlay & Motion Specs */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="m3-card rounded-[20px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="typo-card-title text-[#0F1319]">{lang === 'zh' ? '5. 感官助理三态演示' : '5. Sensory Logo States'}</h2>
              <div className="flex gap-1">
                {(['IDLE', 'SCANNING', 'ALERT_HIGH_RISK'] as AssistantVisualState[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLogoState(st)}
                    className={`min-h-[36px] px-2.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                      logoState === st
                        ? 'bg-[#1A73E8] text-white border-[#1A73E8]'
                        : 'bg-white text-[#3B4452] border-[#DADCE0]'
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

          <div className="m3-card rounded-[20px] p-5 space-y-2.5">
            <h2 className="typo-card-title text-[#0F1319]">{lang === 'zh' ? '7. 动效规范清单' : '7. Motion Spec'}</h2>
            <div className="divide-y divide-[#E9ECF0] text-[12.5px]">
              {MOTION_SPECS.map((m) => (
                <div key={m.sceneEn} className="py-2 flex items-start justify-between gap-3">
                  <span className="font-semibold text-[#0F1319] shrink-0">{lang === 'zh' ? m.sceneZh : m.sceneEn}</span>
                  <span className="text-[#6B7684] text-right">{m.spec}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sample Confirmation Modal */}
      {sampleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="m3-card-elevated rounded-[20px] max-w-sm w-full p-5 space-y-3 bg-white animate-page-enter">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#1A73E8]" />
                <h3 className="typo-card-title text-[#0F1319]">二次确认弹窗示例</h3>
              </div>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#F8F9FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="typo-body text-[#3B4452]">
              确认解绑后将删除本机保存的只读凭据，组件圆角 20px、阴影三层。
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                className="min-h-[44px] px-4 rounded-[12px] border border-[#DADCE0] text-[14px] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                className="min-h-[44px] px-4 rounded-[12px] bg-[#1A73E8] text-white text-[14px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
