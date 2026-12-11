import {useCallback, useEffect, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  ChevronRight,
  Clock,
  ExternalLink,
  GitBranch,
  Globe,
  Layers,
  LogIn,
  LogOut,
  Monitor,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import type {AssistantVisualState, Mt5Binding, Mt5StateResponse} from './types';
import {
  authApi,
  hermesApi,
  mt5Api,
  type ForceProfile,
  type HermesRouteResponse,
  type Lang,
  type SessionInfo,
} from './mt5AndHermesClient';
import {ArchitectureUxView} from './components/ArchitectureUxView';
import {BindingWizard} from './components/BindingWizard';
import {ComponentCatalogView} from './components/ComponentCatalogView';
import {DailyReviewView} from './components/DailyReviewView';
import {HermesBottomBar} from './components/HermesBottomBar';
import {RiskSentinelView} from './components/RiskSentinelView';
import {IsometricVoxelHexOne, SensoryAssistantLogo} from './components/SensoryAssistantLogo';

type ActiveTab = 'home' | 'bind' | 'sentinel' | 'review' | 'catalog' | 'architecture';
type PreviewFrame = 'desktop' | 'mobile';
type ScreenshotPreset = 'unbound' | 'bind_error' | 'green' | 'purple' | 'red';
type QaPageState = 'normal' | 'empty' | 'loading' | 'stale' | 'error' | 'logged_out' | 'locked' | 'demo';

interface KeepOneAppProps {
  enableLandingPreview?: boolean;
}

export default function KeepOneApp({enableLandingPreview = false}: KeepOneAppProps) {
  const [lang, setLang] = useState<Lang>('zh');
  const [previewFrame, setPreviewFrame] = useState<PreviewFrame>('desktop');
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');

  const [session, setSession] = useState<SessionInfo>({authenticated: false, user: null});
  const [authLoading, setAuthLoading] = useState(true);
  const [homeSkeleton, setHomeSkeleton] = useState(false);

  const [binding, setBinding] = useState<Mt5Binding | null>(null);
  const [stateData, setStateData] = useState<Mt5StateResponse | null>(null);
  const [stateError, setStateError] = useState<string | null>(null);
  const [reviewPreview, setReviewPreview] = useState<HermesRouteResponse | null>(null);
  const [stateLoading, setStateLoading] = useState(false);
  const [forceProfile, setForceProfile] = useState<ForceProfile>('green');
  const [redAcknowledged, setRedAcknowledged] = useState(false);

  const [compactLogo, setCompactLogo] = useState(false);
  const [isTestingBind, setIsTestingBind] = useState(false);
  const [isHermesScanning, setIsHermesScanning] = useState(false);
  const [ocrBindNotice, setOcrBindNotice] = useState<string | undefined>(undefined);
  const [presetErrorCode, setPresetErrorCode] = useState<string | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // S5 Offline Digest & Persona D Multi-Account Switcher & Red Alert Back Guard
  const [showOfflineDigest, setShowOfflineDigest] = useState(true);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [activePersonaSlot, setActivePersonaSlot] = useState<'primary' | 'family_demo'>('primary');
  const [showRedBackGuard, setShowRedBackGuard] = useState(false);

  // External 8-State Matrix Inspector
  const [qaPageState, setQaPageState] = useState<QaPageState>('normal');
  const [landingModalUrl, setLandingModalUrl] = useState<string | null>(null);

  const toggleLang = () => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'));

  const loadBindingAndState = useCallback(async (profile: ForceProfile) => {
    setStateLoading(true);
    setStateError(null);
    try {
      const bindRes = await mt5Api.getBinding();
      if (bindRes.code === 'unauthorized') {
        setSession({authenticated: false, user: null});
        setBinding(null);
        setStateData(null);
        return;
      }
      const currentBinding = bindRes.binding || null;
      setBinding(currentBinding);

      const [st, rev] = await Promise.all([
        currentBinding ? mt5Api.getState(profile) : Promise.resolve(null),
        hermesApi.route({action: 'DAILY_REVIEW'}).catch(() => null),
      ]);

      if (st && st.risk_level) {
        setStateData(st);
      } else if (currentBinding && st && st.ok === false) {
        setStateData(null);
        setStateError(lang === 'zh' ? '风控状态拉取失败，请重试。' : 'Failed to load risk state.');
      } else {
        setStateData(null);
      }
      if (rev) {
        setReviewPreview(rev);
      }
    } catch {
      setStateError(lang === 'zh' ? '服务连接异常，请稍后重试。' : 'Service connection error.');
    } finally {
      setStateLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    authApi
      .getSession()
      .then((info) => {
        setSession(info);
        if (info.authenticated) {
          setHomeSkeleton(true);
          window.setTimeout(() => setHomeSkeleton(false), 650);
          return loadBindingAndState(forceProfile);
        }
      })
      .finally(() => setAuthLoading(false));
  }, [forceProfile, loadBindingAndState]);

  const handleDemoLogin = async () => {
    setAuthLoading(true);
    setQaPageState('normal');
    try {
      await authApi.demoLogin();
      const info = await authApi.getSession();
      setSession(info);
      if (info.authenticated) {
        setHomeSkeleton(true);
        window.setTimeout(() => setHomeSkeleton(false), 650);
        await loadBindingAndState(forceProfile);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await authApi.logout();
    setSession({authenticated: false, user: null});
    setBinding(null);
    setStateData(null);
    setShowProfileMenu(false);
    setActiveTab('home');
  };

  const handleSelectForceProfile = async (profile: ForceProfile) => {
    setForceProfile(profile);
    if (profile !== 'red') {
      setRedAcknowledged(false);
    }
    if (binding) {
      await loadBindingAndState(profile);
    }
  };

  // Quick 5-state screenshot preset helper (outside phone frame)
  const applyScreenshotPreset = async (preset: ScreenshotPreset) => {
    setQaPageState('normal');
    setPresetErrorCode(null);
    if (!session.authenticated) {
      await authApi.demoLogin();
      const info = await authApi.getSession();
      setSession(info);
    }

    if (preset === 'unbound') {
      await mt5Api.unbindAccount();
      setBinding(null);
      setStateData(null);
      setActiveTab('home');
      return;
    }

    if (preset === 'bind_error') {
      setPresetErrorCode('readonly_required');
      setActiveTab('bind');
      return;
    }

    const existing = await mt5Api.getBinding();
    if (!existing.binding) {
      await mt5Api.bindAccount({
        login: '1515448353',
        server: 'FTMO-Demo',
        investor_password: 'mock-readonly',
      });
    }
    setForceProfile(preset);
    setRedAcknowledged(false);
    await loadBindingAndState(preset);
    setActiveTab('sentinel');
  };

  // Simulate push notification landing directly on Red Sentinel (§3.3)
  const simulatePushLanding = async () => {
    await applyScreenshotPreset('red');
    setActiveTab('sentinel');
  };

  // Compute effective 8-state QA preview flags
  const effectiveAuthenticated = qaPageState === 'logged_out' ? false : session.authenticated;
  const effectiveLoading = qaPageState === 'loading' || authLoading;
  const effectiveBinding = qaPageState === 'empty' ? null : binding;
  const effectiveStateData: Mt5StateResponse | null =
    qaPageState === 'empty'
      ? null
      : qaPageState === 'stale' && stateData
        ? {...stateData, stale: true, positions: null}
        : stateData;
  const effectiveError =
    qaPageState === 'error'
      ? lang === 'zh'
        ? '暂时连不上风控服务，请点击重试。'
        : 'Risk service unavailable, please retry.'
      : stateError;

  const isStale = Boolean(effectiveStateData?.stale);
  const childQaState: Exclude<QaPageState, 'logged_out'> =
    qaPageState === 'logged_out' ? 'normal' : qaPageState;

  const isUnackedRed = Boolean(effectiveStateData?.risk_level === 'RED' && !redAcknowledged);

  // §3.3 Navigation Back-button handler with Red Alert Back Guard
  const handleBackNavigation = () => {
    if (activeTab === 'sentinel' && isUnackedRed) {
      setShowRedBackGuard(true);
      return;
    }
    setPresetErrorCode(null);
    setActiveTab('home');
  };

  const visualState: AssistantVisualState = isTestingBind
    ? 'TESTING_CONNECTION'
    : isHermesScanning
      ? 'SCANNING'
      : isUnackedRed
        ? 'ALERT_HIGH_RISK'
        : effectiveBinding
          ? 'CONNECTED'
          : 'IDLE';

  // S2 Home Buffer Hero calculation
  const slLimit = effectiveStateData?.single_trade_sl_limit;
  const floating = effectiveStateData?.floating ?? 0;
  const slBufferUsd = slLimit !== undefined ? Math.max(0, slLimit - Math.max(0, -floating)) : undefined;
  const ddRemainText =
    effectiveStateData?.distance_to_drawdown_pct !== undefined
      ? effectiveStateData.distance_to_drawdown_pct.toFixed(1)
      : '—';

  const frameClass =
    previewFrame === 'mobile'
      ? 'w-full max-w-[390px] mx-auto min-h-[844px] border-x border-[#DADCE0] shadow-xl bg-[#FFFFFF] flex flex-col'
      : 'w-full max-w-[1440px] mx-auto min-h-screen bg-[#FFFFFF] flex flex-col';

  const outerPad = previewFrame === 'mobile' ? 'px-[22px]' : 'px-6 max-w-4xl mx-auto w-full';

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      {/* External Studio QA & Screenshot Toolbar (kept outside app frame so 390x844 app stays pristine) */}
      <div className="bg-[#FFFFFF] border-b border-[#DADCE0] px-4 py-2 space-y-2">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-[#6B7684] mr-1">
              {lang === 'zh' ? '预览尺寸:' : 'Viewport:'}
            </span>
            <button
              type="button"
              onClick={() => setPreviewFrame('mobile')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                previewFrame === 'mobile'
                  ? 'bg-[#E8F0FE] border-[#1A73E8] text-[#1967D2] font-semibold'
                  : 'bg-white border-[#DADCE0] text-[#3B4452]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" strokeWidth={1.75} />
              390×844
            </button>
            <button
              type="button"
              onClick={() => setPreviewFrame('desktop')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                previewFrame === 'desktop'
                  ? 'bg-[#E8F0FE] border-[#1A73E8] text-[#1967D2] font-semibold'
                  : 'bg-white border-[#DADCE0] text-[#3B4452]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" strokeWidth={1.75} />
              1440
            </button>

            <span className="text-[#DADCE0] mx-1">|</span>
            <span className="font-semibold text-[#6B7684] mr-1">
              {lang === 'zh' ? '五态直达:' : '5 States:'}
            </span>
            {[
              {id: 'unbound' as ScreenshotPreset, label: '未绑定'},
              {id: 'bind_error' as ScreenshotPreset, label: '失败态'},
              {id: 'green' as ScreenshotPreset, label: '绿'},
              {id: 'purple' as ScreenshotPreset, label: '紫'},
              {id: 'red' as ScreenshotPreset, label: '红'},
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => applyScreenshotPreset(s.id)}
                className="px-2.5 py-1 rounded-full border border-[#DADCE0] bg-white hover:bg-[#F8F9FA] text-[#3B4452] font-medium cursor-pointer"
              >
                {s.label}
              </button>
            ))}

            <button
              type="button"
              onClick={simulatePushLanding}
              className="px-2.5 py-1 rounded-full border border-[#D93025]/40 bg-[#FCE8E6] text-[#D93025] font-medium cursor-pointer"
            >
              {lang === 'zh' ? '模拟推送落点' : 'Push Landing'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'architecture' ? 'home' : 'architecture')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border cursor-pointer ${
                activeTab === 'architecture'
                  ? 'bg-[#1A73E8] border-[#1A73E8] text-white font-semibold'
                  : 'bg-white border-[#DADCE0] text-[#0F1319] hover:bg-[#F8F9FA]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{lang === 'zh' ? '架构推演与文案' : 'UX Architecture'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'catalog' ? 'home' : 'catalog')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-[#1A73E8] border-[#1A73E8] text-white font-semibold'
                  : 'bg-white border-[#DADCE0] text-[#0F1319] hover:bg-[#F8F9FA]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{lang === 'zh' ? '组件清单与动效' : 'Catalog & Motion'}</span>
            </button>

            {enableLandingPreview && (
              <button
                type="button"
                onClick={() => setLandingModalUrl('/landing/index.html')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#DADCE0] bg-white text-[#3B4452] hover:bg-[#F8F9FA] cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-[#1A73E8]" strokeWidth={1.75} />
                <span>{lang === 'zh' ? '落地页' : 'Landing'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 8-State Matrix QA Bar */}
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center gap-1.5 text-[11.5px] pt-1 border-t border-[#E9ECF0]">
          <span className="font-semibold text-[#6B7684] mr-1">
            {lang === 'zh' ? '八状态验证:' : '8-State Check:'}
          </span>
          {[
            {id: 'normal' as QaPageState, zh: '有数 (正常)', en: 'Data'},
            {id: 'empty' as QaPageState, zh: '空状态', en: 'Empty'},
            {id: 'loading' as QaPageState, zh: '加载中', en: 'Loading'},
            {id: 'stale' as QaPageState, zh: '陈旧 (stale)', en: 'Stale'},
            {id: 'error' as QaPageState, zh: '错误态', en: 'Error'},
            {id: 'logged_out' as QaPageState, zh: '未登录', en: 'Logged Out'},
            {id: 'locked' as QaPageState, zh: '锁定态', en: 'Locked'},
            {id: 'demo' as QaPageState, zh: '演示标', en: 'Demo'},
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setQaPageState(st.id);
                if (st.id === 'normal' && !showOfflineDigest) {
                  setShowOfflineDigest(true);
                }
              }}
              className={`px-2 py-0.5 rounded-full border cursor-pointer ${
                qaPageState === st.id
                  ? 'bg-[#0F1319] border-[#0F1319] text-white font-semibold'
                  : 'bg-white border-[#DADCE0] text-[#3B4452] hover:bg-[#F8F9FA]'
              }`}
            >
              {lang === 'zh' ? st.zh : st.en}
            </button>
          ))}
        </div>
      </div>

      {/* App Frame */}
      <div className={frameClass}>
        {/* Exact 56px Top Bar (h-14) */}
        <header className="sticky top-0 z-30 h-14 bg-[#FFFFFF]/95 backdrop-blur border-b border-[#DADCE0] px-4 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeTab !== 'home' ? (
              <button
                type="button"
                onClick={handleBackNavigation}
                aria-label="Back to Home"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full hover:bg-[#F8F9FA] text-[#0F1319] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
              </button>
            ) : (
              <IsometricVoxelHexOne size={28} alert={isUnackedRed} />
            )}
            <span className="text-[16px] font-bold text-[#0F1319] truncate">
              {lang === 'zh' ? 'MT5 助理' : 'MT5 Assistant'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0 relative">
            {/* Status pill: strictly never show "实时" or green "已连接" when stale:true */}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[12px] font-medium ${
                isStale
                  ? 'bg-[#FEF7E0] border-[#FEF7E0] text-[#7A5B00]'
                  : 'bg-[#F8F9FA] border-[#DADCE0] text-[#3B4452]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isStale ? 'bg-[#B06000]' : effectiveBinding ? 'bg-[#188038]' : 'bg-[#AEB6C2]'
                }`}
              />
              <span>
                {isStale
                  ? lang === 'zh'
                    ? '快照·非实时'
                    : 'Cached'
                  : effectiveBinding
                    ? lang === 'zh'
                      ? '已连接'
                      : 'Connected'
                    : lang === 'zh'
                      ? '未绑定'
                      : 'Unbound'}
              </span>
            </span>

            {effectiveAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('sentinel')}
                  aria-label="Risk Notifications"
                  className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#F8F9FA] text-[#3B4452] cursor-pointer"
                >
                  <Bell className="w-5 h-5" strokeWidth={1.75} />
                  {isUnackedRed && (
                    <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#D93025]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowProfileMenu((v) => !v)}
                  aria-label="Account Menu"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-full bg-[#E8F0FE] text-[#1967D2] text-[13px] font-bold flex items-center justify-center">
                    K
                  </span>
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 top-12 w-52 m3-card-elevated rounded-[16px] bg-white p-2 z-50 animate-page-enter">
                    <div className="px-3 py-2 border-b border-[#E9ECF0] text-[12px] text-[#6B7684] truncate">
                      {session.user?.email || 'studio-demo@keepone.win'}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        toggleLang();
                        setShowProfileMenu(false);
                      }}
                      className="w-full min-h-[44px] px-3 rounded-[12px] hover:bg-[#F8F9FA] flex items-center gap-2 text-[13px] text-[#0F1319] cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-[#6B7684]" strokeWidth={1.75} />
                      <span>{lang === 'zh' ? 'Switch to English' : '切换为中文'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full min-h-[44px] px-3 rounded-[12px] hover:bg-red-50 flex items-center gap-2 text-[13px] text-[#D93025] cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" strokeWidth={1.75} />
                      <span>{lang === 'zh' ? '退出登录' : 'Sign out'}</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className={`flex-1 py-6 ${outerPad}`}>
          {activeTab === 'catalog' ? (
            <ComponentCatalogView lang={lang} />
          ) : activeTab === 'architecture' ? (
            <ArchitectureUxView lang={lang} />
          ) : effectiveLoading ? (
            <div className="space-y-4">
              <div className="h-44 rounded-[20px] animate-skeleton" />
              <div className="h-14 rounded-[16px] animate-skeleton" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-32 rounded-[16px] animate-skeleton" />
                <div className="h-32 rounded-[16px] animate-skeleton" />
              </div>
            </div>
          ) : !effectiveAuthenticated ? (
            <div className="max-w-md mx-auto py-6 space-y-6 animate-page-enter">
              <SensoryAssistantLogo visualState="IDLE" size={108} lang={lang} />

              <div className="m3-card rounded-[20px] p-6 space-y-4">
                <div>
                  <h1 className="typo-page-title text-[#0F1319]">
                    {lang === 'zh' ? 'MT5 只读助理' : 'MT5 Read-Only Assistant'}
                  </h1>
                  <p className="typo-body text-[#3B4452] mt-1.5">
                    {lang === 'zh'
                      ? '只提醒、不下单、不托管资金。建立模拟 kc_sso 会话即可开始界面体验。'
                      : 'Alerts only, no order placement, non-custodial. Start a mock kc_sso session to preview.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDemoLogin}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[14px] font-medium transition-colors cursor-pointer m3-press"
                >
                  <LogIn className="w-4 h-4" strokeWidth={1.75} />
                  <span>{lang === 'zh' ? '模拟 kc_sso 登录' : 'Mock kc_sso Sign In'}</span>
                </button>
              </div>
            </div>
          ) : activeTab === 'bind' ? (
            <BindingWizard
              lang={lang}
              binding={effectiveBinding}
              onBindingChanged={(newBinding) => {
                setBinding(newBinding);
                if (newBinding) {
                  loadBindingAndState(forceProfile);
                } else {
                  setStateData(null);
                }
              }}
              onTestingStateChange={setIsTestingBind}
              onDone={() => {
                setPresetErrorCode(null);
                setActiveTab('home');
              }}
              prefillMessage={ocrBindNotice}
              presetErrorCode={presetErrorCode}
            />
          ) : activeTab === 'sentinel' ? (
            <RiskSentinelView
              lang={lang}
              binding={effectiveBinding}
              state={effectiveStateData}
              loading={stateLoading}
              errorMessage={effectiveError}
              qaState={childQaState}
              forceProfile={forceProfile}
              onSelectForceProfile={handleSelectForceProfile}
              onRefresh={() => loadBindingAndState(forceProfile)}
              onGoBind={() => setActiveTab('bind')}
              redAcknowledged={redAcknowledged}
              onAcknowledgeRed={() => setRedAcknowledged(true)}
            />
          ) : activeTab === 'review' ? (
            <DailyReviewView
              lang={lang}
              qaState={childQaState}
              onGoSentinel={() => setActiveTab('sentinel')}
            />
          ) : homeSkeleton ? (
            /* 1.2s skeleton shimmer on initial home mount only */
            <div className="space-y-4">
              <div className="h-44 rounded-[20px] animate-skeleton" />
              <div className="h-14 rounded-[16px] animate-skeleton" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-36 rounded-[16px] animate-skeleton" />
                <div className="h-36 rounded-[16px] animate-skeleton" />
              </div>
            </div>
          ) : (
            /* Restrained Google-style Home: Sensory Logo + S5 Digest + Account Strip + ONLY 2 Cards + Bottom Capsule */
            <div className="space-y-4 animate-page-enter">
              <SensoryAssistantLogo
                visualState={visualState}
                riskLevel={effectiveStateData?.risk_level || 'GREEN'}
                size={108}
                compact={compactLogo}
                onToggleCompact={() => setCompactLogo((v) => !v)}
                lang={lang}
              />

              {/* Error banner on Home if state fetch failed (no white-screen crash) */}
              {effectiveError && (
                <div className="m3-card rounded-[16px] p-4 bg-[#FCE8E6]/60 border-[#D93025]/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-[13px] text-[#D93025]">
                    <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{effectiveError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQaPageState('normal');
                      loadBindingAndState(forceProfile);
                    }}
                    className="min-h-[44px] px-3.5 rounded-[12px] bg-[#D93025] text-white text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>{lang === 'zh' ? '重试' : 'Retry'}</span>
                  </button>
                </div>
              )}

              {/* S5 Offline Digest Banner (when bound & dismissible) */}
              {effectiveBinding && showOfflineDigest && !effectiveError && (
                <div className="m3-card rounded-[16px] px-4 py-3 bg-[#F8F9FA] flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Clock className="w-4 h-4 text-[#1A73E8] shrink-0 mt-0.5" strokeWidth={1.75} />
                    <div className="text-[12.5px] text-[#3B4452] leading-snug">
                      <span className="font-semibold text-[#0F1319]">
                        {lang === 'zh' ? '离线 7 天摘要：' : '7-day digest: '}
                      </span>
                      {effectiveStateData?.risk_level === 'RED'
                        ? lang === 'zh'
                          ? '触发高危提醒，请立即点进「风险哨兵」确认。'
                          : 'High-risk alert active; open Risk Sentinel now.'
                        : lang === 'zh'
                          ? '0 次触发红线 · 最高浮亏 −$44.00 · 当前无需处理。'
                          : '0 redline alerts · Max loss -$44.00 · No action needed.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOfflineDigest(false)}
                    aria-label={lang === 'zh' ? '收起离线摘要' : 'Dismiss digest'}
                    className="min-w-[44px] min-h-[44px] -my-1.5 -mr-2 flex items-center justify-center rounded-full hover:bg-[#E9ECF0] text-[#6B7684] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {/* Single-line Bound Account Strip (with Persona D Multi-Account Switcher) */}
              {effectiveBinding ? (
                <div className="m3-card rounded-[16px] px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 tabular-nums">
                    <ShieldCheck className="w-4 h-4 text-[#188038] shrink-0" strokeWidth={1.75} />
                    <span className="text-[14px] text-[#0F1319] truncate">
                      <span className="font-bold">
                        {activePersonaSlot === 'family_demo' ? '88029104' : effectiveBinding.login}
                      </span>
                      <span className="text-[#6B7684]">
                        {activePersonaSlot === 'family_demo'
                          ? lang === 'zh'
                            ? ' · 家人观察号(演示) · '
                            : ' · Family(Demo) · '
                          : ` · ${effectiveBinding.server} · `}
                      </span>
                      <span>
                        {lang === 'zh' ? '权益' : 'Equity'} $
                        {(effectiveStateData?.equity ?? 0).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAccountSwitcher(true)}
                    className="min-h-[44px] px-3 text-[13px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE] rounded-full transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>{lang === 'zh' ? '切换/管理' : 'Switch'}</span>
                  </button>
                </div>
              ) : (
                <div className="m3-card rounded-[16px] p-4 flex items-center justify-between gap-3 bg-[#F8F9FA]">
                  <div>
                    <div className="typo-card-title text-[#0F1319]">
                      {lang === 'zh' ? '尚未绑定 MT5 只读账号' : 'No MT5 Account Bound'}
                    </div>
                    <div className="typo-caption mt-0.5">
                      {lang === 'zh' ? '准备只读密码，60 秒完成安全连接' : 'Read-only password only, connects in 60s'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bind')}
                    className="min-h-[44px] px-5 rounded-[12px] bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[14px] font-medium transition-colors cursor-pointer shrink-0 m3-press"
                  >
                    {lang === 'zh' ? '绑定账号' : 'Bind Account'}
                  </button>
                </div>
              )}

              {/* ONLY TWO CORE ENTRY CARDS — stacked on 390, equal-width side-by-side on 1440 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* S2 Buffer-First Sentinel Home Card */}
                <button
                  type="button"
                  onClick={() => setActiveTab('sentinel')}
                  className="m3-card rounded-[16px] p-5 text-left hover:border-[#1A73E8] transition-colors cursor-pointer m3-press flex flex-col justify-between min-h-[152px]"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="typo-card-title text-[#0F1319]">
                      {lang === 'zh' ? '风险哨兵' : 'Risk Sentinel'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {effectiveStateData && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold tabular-nums ${
                            effectiveStateData.risk_level === 'RED'
                              ? 'bg-[#FCE8E6] text-[#D93025]'
                              : effectiveStateData.risk_level === 'PURPLE'
                                ? 'bg-[#F3E8FF] text-[#7C3AED]'
                                : 'bg-[#E6F4EA] text-[#188038]'
                          }`}
                        >
                          {lang === 'zh' ? `分 ${effectiveStateData.risk_score}` : `Score ${effectiveStateData.risk_score}`}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[#6B7684]" strokeWidth={1.75} />
                    </div>
                  </div>

                  <div className="mt-4">
                    {effectiveStateData ? (
                      <>
                        {/* Primary 3-second readout: Remaining Buffer First */}
                        <div
                          className={`text-[24px] sm:text-[26px] leading-tight font-bold tabular-nums ${
                            effectiveStateData.risk_level === 'RED'
                              ? 'text-[#D93025]'
                              : effectiveStateData.risk_level === 'PURPLE'
                                ? 'text-[#7C3AED]'
                                : 'text-[#188038]'
                          }`}
                        >
                          {floating < 0 && slBufferUsd !== undefined
                            ? lang === 'zh'
                              ? `还剩 $${slBufferUsd.toFixed(0)} 缓冲`
                              : `$${slBufferUsd.toFixed(0)} buffer left`
                            : lang === 'zh'
                              ? `安全 · 缓冲 $${slLimit ?? '—'}`
                              : `Safe · $${slLimit ?? '—'} buffer`}
                        </div>
                        <p className="typo-caption mt-1.5 tabular-nums">
                          {lang === 'zh'
                            ? `距红线还剩 ${ddRemainText} 个点 · 浮盈亏 ${
                                floating >= 0 ? `+$${floating.toFixed(2)}` : `−$${Math.abs(floating).toFixed(2)}`
                              }`
                            : `${ddRemainText} pts to redline · Floating ${
                                floating >= 0 ? `+$${floating.toFixed(2)}` : `-$${Math.abs(floating).toFixed(2)}`
                              }`}
                        </p>
                        {isStale && (
                          <p className="text-[11.5px] font-medium text-[#7A5B00] mt-1">
                            {lang === 'zh' ? '上次缓存快照（非实时）' : 'Cached snapshot (not real-time)'}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="typo-body text-[#6B7684]">
                        {lang === 'zh'
                          ? '实时算分前先告知你「还剩多少缓冲」，支持桌边哨兵模式。'
                          : 'Shows remaining buffer before redline, with Desk Sentinel mode.'}
                      </p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('review')}
                  className="m3-card rounded-[16px] p-5 text-left hover:border-[#1A73E8] transition-colors cursor-pointer m3-press flex flex-col justify-between min-h-[152px]"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="typo-card-title text-[#0F1319]">
                      {lang === 'zh' ? 'AI 日志复盘' : 'AI Daily Review'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#FEF7E0] text-[#7A5B00] text-[11px] font-semibold">
                        {lang === 'zh' ? '演示' : 'Demo'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#6B7684]" strokeWidth={1.75} />
                    </div>
                  </div>

                  <div className="mt-4">
                    {reviewPreview?.review_summary ? (
                      <>
                        <div
                          className={`text-[26px] leading-tight font-bold tabular-nums ${
                            reviewPreview.review_summary.net_pnl >= 0 ? 'text-[#188038]' : 'text-[#D93025]'
                          }`}
                        >
                          {reviewPreview.review_summary.net_pnl >= 0
                            ? `+$${reviewPreview.review_summary.net_pnl.toFixed(2)}`
                            : `−$${Math.abs(reviewPreview.review_summary.net_pnl).toFixed(2)}`}
                        </div>
                        <p className="typo-caption mt-1.5 tabular-nums">
                          {lang === 'zh'
                            ? `今日 ${reviewPreview.review_summary.trade_count} 笔 · 点开查看错因结论与证据`
                            : `${reviewPreview.review_summary.trade_count} trades · View takeaway & evidence`}
                        </p>
                      </>
                    ) : (
                      <p className="typo-body text-[#6B7684]">
                        {lang === 'zh'
                          ? '收盘先看人话结论，再点开情绪单查看具体那一笔。'
                          : 'Plain-language takeaway first, then clickable trade flags.'}
                      </p>
                    )}
                  </div>
                </button>
              </div>

              <HermesBottomBar
                lang={lang}
                onScanningChange={setIsHermesScanning}
                onJumpToBindWithNotice={(msg) => {
                  setOcrBindNotice(msg);
                  setActiveTab('bind');
                }}
              />
            </div>
          )}
        </main>
      </div>

      {/* Persona D Multi-Account Switcher Modal */}
      {showAccountSwitcher && effectiveBinding && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="m3-card-elevated rounded-[20px] max-w-md w-full p-5 space-y-4 bg-white animate-page-enter">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#1A73E8]" strokeWidth={1.75} />
                <h3 className="typo-card-title text-[#0F1319]">
                  {lang === 'zh' ? '切换观察账户（防混淆隔离）' : 'Switch Account (Isolated View)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountSwitcher(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#F8F9FA] text-[#6B7684] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setActivePersonaSlot('primary');
                  setShowAccountSwitcher(false);
                }}
                className={`w-full rounded-[16px] p-3.5 text-left border transition-colors cursor-pointer ${
                  activePersonaSlot === 'primary'
                    ? 'bg-[#E8F0FE] border-[#1A73E8]'
                    : 'bg-white border-[#DADCE0] hover:bg-[#F8F9FA]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[14px] text-[#0F1319]">{effectiveBinding.login}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E6F4EA] text-[#188038] text-[11px] font-semibold">
                    {lang === 'zh' ? '本人主号 · 已绑定' : 'Primary · Bound'}
                  </span>
                </div>
                <div className="typo-caption mt-0.5">{effectiveBinding.server} · 只读权限</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePersonaSlot('family_demo');
                  setShowAccountSwitcher(false);
                }}
                className={`w-full rounded-[16px] p-3.5 text-left border transition-colors cursor-pointer ${
                  activePersonaSlot === 'family_demo'
                    ? 'bg-[#E8F0FE] border-[#1A73E8]'
                    : 'bg-white border-[#DADCE0] hover:bg-[#F8F9FA]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[14px] text-[#0F1319]">88029104</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FEF7E0] text-[#7A5B00] text-[11px] font-semibold">
                    {lang === 'zh' ? '家人观察号 · 演示' : 'Family · Demo'}
                  </span>
                </div>
                <div className="typo-caption mt-0.5">
                  {lang === 'zh' ? 'ICMarketsSC-Demo · 多账户隔离预览' : 'ICMarketsSC-Demo · Multi-account preview'}
                </div>
              </button>
            </div>

            <div className="pt-2 border-t border-[#E9ECF0] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAccountSwitcher(false);
                  setActiveTab('bind');
                }}
                className="min-h-[44px] px-4 rounded-[12px] border border-[#DADCE0] text-[13px] font-medium text-[#1A73E8] hover:bg-[#F8F9FA] cursor-pointer"
              >
                {lang === 'zh' ? '管理或解绑当前账号' : 'Manage / Unbind Account'}
              </button>
              <button
                type="button"
                onClick={() => setShowAccountSwitcher(false)}
                className="min-h-[44px] px-4 rounded-[12px] bg-[#1A73E8] text-white text-[13px] font-medium cursor-pointer"
              >
                {lang === 'zh' ? '完成' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* §3.3 Red Alert Back-Button Intercept Dialog */}
      {showRedBackGuard && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="m3-card-elevated rounded-[20px] max-w-md w-full p-5 space-y-3 bg-white animate-page-enter border-[#D93025]/40">
            <div className="flex items-center gap-2 text-[#D93025]">
              <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
              <h3 className="typo-card-title">
                {lang === 'zh' ? '红色高危提醒尚未确认' : 'High-Risk Alert Still Active'}
              </h3>
            </div>
            <p className="typo-body text-[#3B4452]">
              {lang === 'zh'
                ? '你还没有点击「我已知晓风险」。若直接返回首页，警报提醒会继续保留；确认后只会停止闪烁与声音，绝不会平仓或修改你的 MT5 账户。'
                : 'You have not acknowledged this alert yet. Confirming only silences page warnings and never touches your MT5 positions.'}
            </p>
            <div className="pt-2 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRedBackGuard(false)}
                className="min-h-[44px] px-4 rounded-[12px] bg-[#D93025] text-white text-[13px] font-medium hover:bg-red-700 cursor-pointer"
              >
                {lang === 'zh' ? '留在警报页' : 'Stay on Alert'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRedAcknowledged(true);
                  setShowRedBackGuard(false);
                  setActiveTab('home');
                }}
                className="min-h-[44px] px-4 rounded-[12px] border border-[#DADCE0] bg-white text-[13px] font-medium text-[#0F1319] hover:bg-[#F8F9FA] cursor-pointer"
              >
                {lang === 'zh' ? '确认知晓并返回首页' : 'Acknowledge & Go Home'}
              </button>
            </div>
          </div>
        </div>
      )}

      {enableLandingPreview && landingModalUrl && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] border border-[#DADCE0] w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden m3-shadow-3">
            <div className="px-4 py-3 border-b border-[#DADCE0] flex flex-wrap items-center justify-between gap-2 bg-[#F8F9FA]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold text-[#0F1319]">
                  {lang === 'zh' ? '静态页预览 (web_landing/)' : 'Static Pages (web_landing/)'}
                </span>
                {[
                  {label: 'index.html', url: '/landing/index.html'},
                  {label: 'city_keeva_zh.html', url: '/landing/city_keeva_zh.html'},
                  {label: 'studio.html', url: '/landing/studio.html'},
                ].map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setLandingModalUrl(item.url)}
                    className={`px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer ${
                      landingModalUrl === item.url
                        ? 'bg-[#1A73E8] text-white'
                        : 'bg-white border border-[#DADCE0] text-[#0F1319]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={landingModalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-[#1A73E8] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {lang === 'zh' ? '新窗口打开' : 'Open'}
                </a>
                <button
                  type="button"
                  onClick={() => setLandingModalUrl(null)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#E9ECF0] text-[#6B7684] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
            <iframe
              src={landingModalUrl}
              title="KeepOne Web Landing Preview"
              className="flex-1 w-full border-0 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
