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
  formatCurrency,
  formatSignedCurrency,
  getCopy,
  SUPPORTED_LANGS,
  type Lang,
} from './i18n';
import {
  authApi,
  hermesApi,
  isMockPreviewEnv,
  mt5Api,
  resolveKcSsoLoginUrl,
  type ForceProfile,
  type HermesRouteResponse,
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

function detectShowQaShell(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('qa') === '1') return true;
    if (qs.get('qa') === '0') return false;
  } catch {
    // ignore URL parse error
  }
  const viteQa = import.meta.env?.VITE_QA_SHELL;
  if (viteQa === '1' || viteQa === 'true') return true;
  if (viteQa === '0' || viteQa === 'false') return false;
  const isProdBuild = Boolean(import.meta.env?.PROD) || import.meta.env?.MODE === 'production';
  return !isProdBuild;
}

export default function KeepOneApp({enableLandingPreview = false}: KeepOneAppProps) {
  const showQaShell = detectShowQaShell();
  const [lang, setLang] = useState<Lang>('zh');
  const [previewFrame, setPreviewFrame] = useState<PreviewFrame>('desktop');
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [reducedMotionPreview, setReducedMotionPreview] = useState(false);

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
  const [detailCooldownSec, setDetailCooldownSec] = useState(0);

  const [compactLogo, setCompactLogo] = useState(false);
  const [isTestingBind, setIsTestingBind] = useState(false);
  const [isHermesScanning, setIsHermesScanning] = useState(false);
  const [ocrBindNotice, setOcrBindNotice] = useState<string | undefined>(undefined);
  const [presetErrorCode, setPresetErrorCode] = useState<string | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [showOfflineDigest, setShowOfflineDigest] = useState(true);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [activePersonaSlot, setActivePersonaSlot] = useState<'primary' | 'family_demo'>('primary');
  const [showRedBackGuard, setShowRedBackGuard] = useState(false);

  const [qaPageState, setQaPageState] = useState<QaPageState>('normal');
  const [landingModalUrl, setLandingModalUrl] = useState<string | null>(null);

  const copy = getCopy(lang);
  const mockAllowed = isMockPreviewEnv();

  // 20-second minimum interval timer for GET /api/mt5/state?detail=1
  useEffect(() => {
    if (detailCooldownSec <= 0) return;
    const t = window.setInterval(() => {
      setDetailCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [detailCooldownSec]);

  const loadBindingAndState = useCallback(
    async (profile: ForceProfile, detail = false) => {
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
          currentBinding ? mt5Api.getState(profile, detail) : Promise.resolve(null),
          hermesApi.route({action: 'DAILY_REVIEW'}).catch(() => null),
        ]);

        if (detail && st && st.risk_level) {
          setDetailCooldownSec(20);
        }

        if (st && st.risk_level) {
          setStateData(st);
        } else if (currentBinding && st && st.ok === false) {
          setStateData(null);
          setStateError(copy.errors.timeout);
        } else {
          setStateData(null);
        }
        if (rev) {
          setReviewPreview(rev);
        }
      } catch {
        setStateError(copy.errors.timeout);
      } finally {
        setStateLoading(false);
      }
    },
    [copy.errors.timeout],
  );

  const handleFetchDetailPositions = useCallback(async () => {
    if (!binding || detailCooldownSec > 0) return;
    setStateLoading(true);
    try {
      const st = await mt5Api.getState(forceProfile, true);
      setDetailCooldownSec(20);
      if (st && st.risk_level) {
        setStateData(st);
      }
    } finally {
      setStateLoading(false);
    }
  }, [binding, detailCooldownSec, forceProfile]);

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

  const handleMockDemoLogin = async () => {
    if (!mockAllowed) return;
    setAuthLoading(true);
    setQaPageState('normal');
    try {
      await authApi.mockDemoLogin();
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
      await loadBindingAndState(profile, detailCooldownSec === 0);
    }
  };

  const applyScreenshotPreset = async (preset: ScreenshotPreset) => {
    setQaPageState('normal');
    setPresetErrorCode(null);
    if (!session.authenticated && mockAllowed) {
      await authApi.mockDemoLogin();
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
    await loadBindingAndState(preset, detailCooldownSec === 0);
    setActiveTab('sentinel');
  };

  const simulatePushLanding = async () => {
    await applyScreenshotPreset('red');
    setActiveTab('sentinel');
  };

  const effectiveAuthenticated = qaPageState === 'logged_out' ? false : session.authenticated;
  const effectiveLoading = qaPageState === 'loading' || authLoading;
  const effectiveBinding = qaPageState === 'empty' ? null : binding;
  const effectiveStateData: Mt5StateResponse | null =
    qaPageState === 'empty'
      ? null
      : qaPageState === 'stale' && stateData
        ? {...stateData, stale: true, positions: null}
        : stateData;
  const effectiveError = qaPageState === 'error' ? copy.errors.timeout : stateError;

  const isStale = Boolean(effectiveStateData?.stale);
  const childQaState: Exclude<QaPageState, 'logged_out'> =
    qaPageState === 'logged_out' ? 'normal' : qaPageState;

  const isUnackedRed = Boolean(effectiveStateData?.risk_level === 'RED' && !redAcknowledged);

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

  const currency = effectiveStateData?.currency || 'USD';
  const slLimit = effectiveStateData?.single_trade_sl_limit;
  const floating = effectiveStateData?.floating ?? 0;
  const slBufferUsd = slLimit !== undefined ? Math.max(0, slLimit - Math.max(0, -floating)) : undefined;
  const ddRemainText =
    effectiveStateData?.distance_to_drawdown_pct !== undefined
      ? effectiveStateData.distance_to_drawdown_pct.toFixed(1)
      : '—';

  const isMobileQaFrame = showQaShell && previewFrame === 'mobile';
  const frameClass = !showQaShell
    ? 'w-full min-h-[100dvh] bg-[var(--kc-bg)] flex flex-col'
    : isMobileQaFrame
      ? 'w-full max-w-[390px] mx-auto min-h-[844px] border-x border-[var(--kc-line)] shadow-xl bg-[var(--kc-surface)] flex flex-col'
      : 'w-full max-w-[1440px] mx-auto min-h-[100dvh] bg-[var(--kc-surface)] flex flex-col';

  const containerWidthClass = isMobileQaFrame ? 'w-full px-4' : 'w-full max-w-[880px] mx-auto px-4 sm:px-6';

  const hasRealDigest = Boolean(effectiveStateData?.offline_digest);
  const showDemoDigest = showQaShell && qaPageState === 'demo' && !hasRealDigest;

  return (
    <div
      className={`min-h-[100dvh] w-full overflow-x-hidden ${
        showQaShell ? 'bg-[var(--kc-surface-2)]' : 'bg-[var(--kc-bg)]'
      } ${reducedMotionPreview ? 'force-reduced-motion' : ''}`}
    >
      {/* External Studio QA & Screenshot Toolbar — hidden in production builds unless ?qa=1 or VITE_QA_SHELL=1 */}
      {showQaShell && (
        <div className="bg-[var(--kc-surface)] border-b border-[var(--kc-line)] px-4 py-2 space-y-2">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[var(--kc-ink-3)] mr-1">Viewport:</span>
            <button
              type="button"
              onClick={() => setPreviewFrame('mobile')}
              aria-label="Preview 390x844 mobile viewport"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                previewFrame === 'mobile'
                  ? 'bg-[var(--kc-primary-soft)] border-[var(--kc-primary)] text-[var(--kc-primary-ink)] font-semibold'
                  : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink-2)]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" strokeWidth={1.75} />
              390×844
            </button>
            <button
              type="button"
              onClick={() => setPreviewFrame('desktop')}
              aria-label="Preview 1440 desktop viewport"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                previewFrame === 'desktop'
                  ? 'bg-[var(--kc-primary-soft)] border-[var(--kc-primary)] text-[var(--kc-primary-ink)] font-semibold'
                  : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink-2)]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" strokeWidth={1.75} />
              1440
            </button>

            <span className="text-[var(--kc-line)] mx-1">|</span>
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
                aria-label={`Preset ${s.label}`}
                className="px-2.5 py-1 rounded-full border border-[var(--kc-line)] bg-[var(--kc-surface)] hover:bg-[var(--kc-surface-2)] text-[var(--kc-ink-2)] font-medium cursor-pointer"
              >
                {s.label}
              </button>
            ))}

            <button
              type="button"
              onClick={simulatePushLanding}
              aria-label="Simulate push notification landing"
              className="px-2.5 py-1 rounded-full border border-[var(--kc-crit)]/40 bg-[var(--kc-crit-bg)] text-[var(--kc-crit)] font-medium cursor-pointer"
            >
              推送落点
            </button>

            <button
              type="button"
              onClick={() => setReducedMotionPreview((v) => !v)}
              aria-label="Toggle prefers-reduced-motion preview"
              className={`px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
                reducedMotionPreview
                  ? 'bg-[var(--kc-ink)] border-[var(--kc-ink)] text-[var(--kc-ink-inverse)]'
                  : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink-2)]'
              }`}
            >
              reduced-motion: {reducedMotionPreview ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label="Language selector (7 languages)"
              className="px-2.5 py-1 rounded-full border border-[var(--kc-line)] bg-[var(--kc-surface)] text-[var(--kc-ink)] font-medium cursor-pointer"
            >
              {SUPPORTED_LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code.toUpperCase()} · {l.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'architecture' ? 'home' : 'architecture')}
              aria-label="Open UX Architecture & 7-Language Docs"
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border cursor-pointer ${
                activeTab === 'architecture'
                  ? 'bg-[var(--kc-primary)] border-[var(--kc-primary)] text-[var(--kc-ink-inverse)] font-semibold'
                  : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink)] hover:bg-[var(--kc-surface-2)]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>架构与 7 语文案</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'catalog' ? 'home' : 'catalog')}
              aria-label="Open Component Catalog & Tokens"
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-[var(--kc-primary)] border-[var(--kc-primary)] text-[var(--kc-ink-inverse)] font-semibold'
                  : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink)] hover:bg-[var(--kc-surface-2)]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>组件与令牌</span>
            </button>

            {enableLandingPreview && (
              <button
                type="button"
                onClick={() => setLandingModalUrl('/landing/index.html')}
                aria-label="Open web_landing static pages preview"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--kc-line)] bg-[var(--kc-surface)] text-[var(--kc-ink-2)] hover:bg-[var(--kc-surface-2)] cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-[var(--kc-primary)]" strokeWidth={1.75} />
                <span>Landing</span>
              </button>
            )}
          </div>
        </div>

        {/* 8-State Matrix QA Bar */}
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center gap-1.5 text-[11.5px] pt-1 border-t border-[var(--kc-line-soft)]">
          <span className="font-semibold text-[var(--kc-ink-3)] mr-1">8-State:</span>
          {[
            {id: 'normal' as QaPageState, label: 'Data 有数'},
            {id: 'empty' as QaPageState, label: 'Empty 空'},
            {id: 'loading' as QaPageState, label: 'Loading 加载'},
            {id: 'stale' as QaPageState, label: 'Stale 陈旧'},
            {id: 'error' as QaPageState, label: 'Error 错误'},
            {id: 'logged_out' as QaPageState, label: 'Logged Out 未登录'},
            {id: 'locked' as QaPageState, label: 'Locked 锁定'},
            {id: 'demo' as QaPageState, label: 'Demo 演示'},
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
              aria-label={`QA state ${st.label}`}
              className={`px-2 py-0.5 rounded-full border cursor-pointer ${
                qaPageState === st.id
                  ? 'bg-[var(--kc-ink)] border-[var(--kc-ink)] text-[var(--kc-ink-inverse)] font-semibold'
                  : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink-2)] hover:bg-[var(--kc-surface-2)]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>
      )}

      {/* App Frame */}
      <div className={frameClass}>
        <header
          className="sticky top-0 z-30 h-14 w-full backdrop-blur border-b border-[var(--kc-line)] shrink-0"
          style={{backgroundColor: 'var(--kc-glass-header)'}}
        >
          <div className={`h-full flex items-center justify-between gap-2 ${containerWidthClass}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              {activeTab !== 'home' ? (
                <button
                  type="button"
                  onClick={handleBackNavigation}
                  aria-label={copy.backHomeAria}
                  className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full hover:bg-[var(--kc-surface-2)] text-[var(--kc-ink)] cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
                </button>
              ) : (
                <span className="shrink-0 flex items-center">
                  <IsometricVoxelHexOne size={28} alert={isUnackedRed} />
                </span>
              )}
              <span className="text-[16px] font-bold text-[var(--kc-ink)] truncate">{copy.appName}</span>
            </div>

            <div className="flex items-center gap-1 shrink-0 relative">
              {/* Status pill: strictly never show live when stale:true */}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11.5px] sm:text-[12px] font-medium max-w-[130px] sm:max-w-none ${
                  isStale
                    ? 'bg-[var(--kc-notice-bg)] border-[var(--kc-notice-bg)] text-[var(--kc-notice-ink)]'
                    : 'bg-[var(--kc-surface-2)] border-[var(--kc-line)] text-[var(--kc-ink-2)]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isStale
                      ? 'var(--kc-notice-dot)'
                      : effectiveBinding
                        ? 'var(--kc-ok)'
                        : 'var(--kc-ink-4)',
                  }}
                />
                <span className="truncate">
                  {isStale ? copy.cachedSnapshot : effectiveBinding ? copy.connected : copy.unbound}
                </span>
              </span>

              {!effectiveAuthenticated && (
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Lang)}
                  aria-label="Language selector (7 languages)"
                  className="min-h-[36px] px-2 py-1 rounded-full border border-[var(--kc-line)] bg-[var(--kc-surface)] text-[11.5px] font-medium text-[var(--kc-ink-2)] cursor-pointer"
                >
                  {SUPPORTED_LANGS.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.code.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}

              {effectiveAuthenticated && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab('sentinel')}
                    aria-label={copy.notificationsAria}
                    className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[var(--kc-surface-2)] text-[var(--kc-ink-2)] cursor-pointer"
                  >
                    <Bell className="w-5 h-5" strokeWidth={1.75} />
                    {isUnackedRed && (
                      <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[var(--kc-crit)]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowProfileMenu((v) => !v)}
                    aria-label={copy.accountMenuAria}
                    aria-expanded={showProfileMenu}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-full bg-[var(--kc-primary-soft)] text-[var(--kc-primary-ink)] text-[13px] font-bold flex items-center justify-center">
                      {(session.user?.email?.[0] || 'K').toUpperCase()}
                    </span>
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 top-12 w-60 m3-card-elevated rounded-[var(--kc-r-lg)] bg-[var(--kc-surface)] p-2 z-50 animate-page-enter">
                      <div className="px-3 py-2 border-b border-[var(--kc-line-soft)] text-[12px] text-[var(--kc-ink-3)] truncate">
                        {session.user?.email || 'kc_sso'}
                      </div>
                      <div className="px-3 py-2 border-b border-[var(--kc-line-soft)]">
                        <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--kc-ink-3)] mb-1.5">
                          <Globe className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Language (7)</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {SUPPORTED_LANGS.map((l) => (
                            <button
                              key={l.code}
                              type="button"
                              onClick={() => {
                                setLang(l.code);
                                setShowProfileMenu(false);
                              }}
                              aria-label={`Select language ${l.label}`}
                              className={`px-2 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
                                lang === l.code
                                  ? 'bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)]'
                                  : 'bg-[var(--kc-surface-2)] text-[var(--kc-ink-2)]'
                              }`}
                            >
                              {l.code.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        aria-label={copy.signOut}
                        className="w-full min-h-[44px] px-3 rounded-[var(--kc-r-md)] hover:bg-[var(--kc-crit-bg)] flex items-center gap-2 text-[13px] text-[var(--kc-crit)] cursor-pointer mt-1"
                      >
                        <LogOut className="w-4 h-4" strokeWidth={1.75} />
                        <span>{copy.signOut}</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </header>

        <main className={`flex-1 py-5 flex flex-col ${containerWidthClass}`}>
          {activeTab === 'catalog' ? (
            <ComponentCatalogView lang={lang} />
          ) : activeTab === 'architecture' ? (
            <ArchitectureUxView lang={lang} />
          ) : effectiveLoading ? (
            <div className="space-y-4">
              <div className="h-44 rounded-[var(--kc-r-xl)] animate-skeleton" />
              <div className="h-14 rounded-[var(--kc-r-lg)] animate-skeleton" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-32 rounded-[var(--kc-r-lg)] animate-skeleton" />
                <div className="h-32 rounded-[var(--kc-r-lg)] animate-skeleton" />
              </div>
            </div>
          ) : !effectiveAuthenticated ? (
            <div className="max-w-md mx-auto py-6 space-y-6 animate-page-enter">
              <SensoryAssistantLogo visualState="IDLE" size={108} lang={lang} />

              <div className="m3-card rounded-[var(--kc-r-xl)] p-6 space-y-4">
                <div>
                  <h1 className="typo-page-title text-[var(--kc-ink)]">{copy.appTitleFull}</h1>
                  <p className="typo-body text-[var(--kc-ink-2)] mt-1.5">{copy.positioningDesc}</p>
                </div>

                {/* Production real kc_sso flow */}
                <a
                  href={resolveKcSsoLoginUrl()}
                  aria-label={copy.ssoSignIn}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[var(--kc-r-md)] bg-[var(--kc-primary)] hover:bg-[var(--kc-primary-press)] text-[var(--kc-ink-inverse)] text-[14px] font-medium transition-colors cursor-pointer m3-press"
                >
                  <LogIn className="w-4 h-4" strokeWidth={1.75} />
                  <span>{copy.ssoSignIn}</span>
                </a>

                {/* Mock login strictly limited to local/preview environments */}
                {mockAllowed && (
                  <button
                    type="button"
                    onClick={handleMockDemoLogin}
                    aria-label={copy.mockSignIn}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[var(--kc-r-md)] border border-[var(--kc-line)] bg-[var(--kc-surface)] hover:bg-[var(--kc-surface-2)] text-[var(--kc-ink-2)] text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    <span>{copy.mockSignIn}</span>
                  </button>
                )}
              </div>
            </div>
          ) : activeTab === 'bind' ? (
            <BindingWizard
              lang={lang}
              binding={effectiveBinding}
              onBindingChanged={(newBinding) => {
                setBinding(newBinding);
                if (newBinding) {
                  loadBindingAndState(forceProfile, true);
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
              onRefresh={() => loadBindingAndState(forceProfile, detailCooldownSec === 0)}
              onFetchDetail={handleFetchDetailPositions}
              detailCooldownSec={detailCooldownSec}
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
            <div className="space-y-4">
              <div className="h-44 rounded-[var(--kc-r-xl)] animate-skeleton" />
              <div className="h-14 rounded-[var(--kc-r-lg)] animate-skeleton" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-36 rounded-[var(--kc-r-lg)] animate-skeleton" />
                <div className="h-36 rounded-[var(--kc-r-lg)] animate-skeleton" />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-5 animate-page-enter">
              <div className="space-y-4">
                <SensoryAssistantLogo
                  visualState={visualState}
                  riskLevel={effectiveStateData?.risk_level || 'GREEN'}
                  size={104}
                  compact={compactLogo}
                  onToggleCompact={() => setCompactLogo((v) => !v)}
                  lang={lang}
                />

                {effectiveError && (
                  <div className="m3-card rounded-[var(--kc-r-lg)] p-4 bg-[var(--kc-crit-bg)]/60 border-[var(--kc-crit)]/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-[13px] text-[var(--kc-crit)]">
                      <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      <span>{effectiveError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setQaPageState('normal');
                        loadBindingAndState(forceProfile);
                      }}
                      aria-label={copy.retry}
                      className="min-h-[44px] px-3.5 rounded-[var(--kc-r-md)] bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{copy.retry}</span>
                    </button>
                  </div>
                )}

                {/* S5 Offline Digest Banner — ONLY rendered when real backend history exists or explicit QA demo state (explicitly labeled Demo) */}
                {effectiveBinding && showOfflineDigest && !effectiveError && (hasRealDigest || showDemoDigest) && (
                  <div className="m3-card rounded-[var(--kc-r-lg)] px-4 py-3 bg-[var(--kc-surface-2)] flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Clock className="w-4 h-4 text-[var(--kc-primary)] shrink-0 mt-0.5" strokeWidth={1.75} />
                      <div className="text-[12.5px] text-[var(--kc-ink-2)] leading-snug">
                        <span className="font-semibold text-[var(--kc-ink)]">{copy.digestTitle}</span>
                        {hasRealDigest && effectiveStateData?.offline_digest ? (
                          <span>
                            {effectiveStateData.offline_digest.days}d · {effectiveStateData.offline_digest.red_alerts} red ·{' '}
                            {formatSignedCurrency(-Math.abs(effectiveStateData.offline_digest.max_floating_loss), currency)}
                          </span>
                        ) : (
                          <>
                            <span>{effectiveStateData?.risk_level === 'RED' ? copy.digestRed : copy.digestSafe}</span>
                            <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-[var(--kc-notice-bg)] text-[var(--kc-notice-ink)] text-[11px] font-semibold">
                              {copy.demoBadge}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOfflineDigest(false)}
                      aria-label="Dismiss digest"
                      className="min-w-[44px] min-h-[44px] -my-1.5 -mr-2 flex items-center justify-center rounded-full hover:bg-[var(--kc-line-soft)] text-[var(--kc-ink-3)] cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                )}

              {/* Account Strip */}
              {effectiveBinding ? (
                <div className="m3-card rounded-[var(--kc-r-lg)] px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 tabular-nums">
                    <ShieldCheck className="w-4 h-4 text-[var(--kc-ok)] shrink-0" strokeWidth={1.75} />
                    <span className="text-[14px] text-[var(--kc-ink)] truncate">
                      <span className="font-bold">
                        {activePersonaSlot === 'family_demo' ? '88029104' : effectiveBinding.login}
                      </span>
                      <span className="text-[var(--kc-ink-3)]">
                        {activePersonaSlot === 'family_demo'
                          ? ` · ${copy.demoBadge} · `
                          : ` · ${effectiveBinding.server} · `}
                      </span>
                      <span>
                        {copy.equity} {formatCurrency(effectiveStateData?.equity ?? 0, currency)}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAccountSwitcher(true)}
                    aria-label={copy.switchManage}
                    className="min-h-[44px] px-3 text-[13px] font-medium text-[var(--kc-primary)] hover:bg-[var(--kc-primary-soft)] rounded-full transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>{copy.switchManage}</span>
                  </button>
                </div>
              ) : (
                <div className="m3-card rounded-[var(--kc-r-lg)] p-4 flex items-center justify-between gap-3 bg-[var(--kc-surface-2)]">
                  <div>
                    <div className="typo-card-title text-[var(--kc-ink)]">{copy.noAccountBound}</div>
                    <div className="typo-caption mt-0.5">{copy.bindSubtitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bind')}
                    aria-label={copy.bindAccount}
                    className="min-h-[44px] px-5 rounded-[var(--kc-r-md)] bg-[var(--kc-primary)] hover:bg-[var(--kc-primary-press)] text-[var(--kc-ink-inverse)] text-[14px] font-medium transition-colors cursor-pointer shrink-0 m3-press"
                  >
                    {copy.bindAccount}
                  </button>
                </div>
              )}

              {/* ONLY TWO CORE ENTRY CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('sentinel')}
                  aria-label={`${copy.riskSentinel} — ${
                    effectiveStateData ? `${effectiveStateData.risk_score}` : copy.unbound
                  }`}
                  className="m3-card rounded-[var(--kc-r-lg)] p-5 text-left hover:border-[var(--kc-primary)] transition-colors cursor-pointer m3-press flex flex-col justify-between min-h-[152px]"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="typo-card-title text-[var(--kc-ink)]">{copy.riskSentinel}</span>
                    <div className="flex items-center gap-1.5">
                      {effectiveStateData && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold tabular-nums ${
                            effectiveStateData.risk_level === 'RED'
                              ? 'bg-[var(--kc-crit-bg)] text-[var(--kc-crit)]'
                              : effectiveStateData.risk_level === 'PURPLE'
                                ? 'bg-[var(--kc-warn-bg)] text-[var(--kc-warn)]'
                                : 'bg-[var(--kc-ok-bg)] text-[var(--kc-ok)]'
                          }`}
                        >
                          {effectiveStateData.risk_score}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[var(--kc-ink-3)]" strokeWidth={1.75} />
                    </div>
                  </div>

                  <div className="mt-4">
                    {effectiveStateData ? (
                      <>
                        <div
                          className={`text-[24px] sm:text-[26px] leading-tight font-bold tabular-nums ${
                            effectiveStateData.risk_level === 'RED'
                              ? 'text-[var(--kc-crit)]'
                              : effectiveStateData.risk_level === 'PURPLE'
                                ? 'text-[var(--kc-warn)]'
                                : 'text-[var(--kc-ok)]'
                          }`}
                        >
                          {floating < 0 && slBufferUsd !== undefined
                            ? copy.bufferLeftFmt(formatCurrency(slBufferUsd, currency, 0))
                            : copy.safeBufferFmt(formatCurrency(slLimit ?? 0, currency, 0))}
                        </div>
                        <p className="typo-caption mt-1.5 tabular-nums">
                          {copy.pointsToRedline(ddRemainText, formatSignedCurrency(floating, currency))}
                        </p>
                        {isStale && (
                          <p className="text-[11.5px] font-medium text-[var(--kc-notice-ink)] mt-1">
                            {copy.staleBanner}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="typo-body text-[var(--kc-ink-3)]">{copy.bindSubtitle}</p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('review')}
                  aria-label={copy.dailyReview}
                  className="m3-card rounded-[var(--kc-r-lg)] p-5 text-left hover:border-[var(--kc-primary)] transition-colors cursor-pointer m3-press flex flex-col justify-between min-h-[152px]"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="typo-card-title text-[var(--kc-ink)]">{copy.dailyReview}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[var(--kc-notice-bg)] text-[var(--kc-notice-ink)] text-[11px] font-semibold">
                        {copy.demoBadge}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[var(--kc-ink-3)]" strokeWidth={1.75} />
                    </div>
                  </div>

                  <div className="mt-4">
                    {reviewPreview?.review_summary ? (
                      <>
                        <div
                          className={`text-[26px] leading-tight font-bold tabular-nums ${
                            reviewPreview.review_summary.net_pnl >= 0
                              ? 'text-[var(--kc-ok)]'
                              : 'text-[var(--kc-crit)]'
                          }`}
                        >
                          {formatSignedCurrency(reviewPreview.review_summary.net_pnl, currency)}
                        </div>
                        <p className="typo-caption mt-1.5 tabular-nums">
                          {reviewPreview.review_summary.trade_count} {copy.reviewTrades} · {copy.demoDataBadge}
                        </p>
                      </>
                    ) : (
                      <p className="typo-body text-[var(--kc-ink-3)]">{copy.reviewTakeaway}</p>
                    )}
                  </div>
                </button>
                </div>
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{backgroundColor: 'var(--kc-scrim)'}}
        >
          <div className="m3-card-elevated rounded-[var(--kc-r-xl)] max-w-md w-full p-5 space-y-4 bg-[var(--kc-surface)] animate-page-enter">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[var(--kc-primary)]" strokeWidth={1.75} />
                <h3 className="typo-card-title text-[var(--kc-ink)]">{copy.switchManage}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountSwitcher(false)}
                aria-label="Close switcher"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[var(--kc-surface-2)] text-[var(--kc-ink-3)] cursor-pointer"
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
                aria-label={`Select primary account ${effectiveBinding.login}`}
                className={`w-full rounded-[var(--kc-r-lg)] p-3.5 text-left border transition-colors cursor-pointer ${
                  activePersonaSlot === 'primary'
                    ? 'bg-[var(--kc-primary-soft)] border-[var(--kc-primary)]'
                    : 'bg-[var(--kc-surface)] border-[var(--kc-line)] hover:bg-[var(--kc-surface-2)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[14px] text-[var(--kc-ink)]">{effectiveBinding.login}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--kc-ok-bg)] text-[var(--kc-ok)] text-[11px] font-semibold">
                    {copy.connected}
                  </span>
                </div>
                <div className="typo-caption mt-0.5">{effectiveBinding.server} · readonly</div>
              </button>

              {(showQaShell || mockAllowed) && (
                <button
                  type="button"
                  onClick={() => {
                    setActivePersonaSlot('family_demo');
                    setShowAccountSwitcher(false);
                  }}
                  aria-label="Select family watch account demo 88029104"
                  className={`w-full rounded-[var(--kc-r-lg)] p-3.5 text-left border transition-colors cursor-pointer ${
                    activePersonaSlot === 'family_demo'
                      ? 'bg-[var(--kc-primary-soft)] border-[var(--kc-primary)]'
                      : 'bg-[var(--kc-surface)] border-[var(--kc-line)] hover:bg-[var(--kc-surface-2)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[14px] text-[var(--kc-ink)]">88029104</span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--kc-notice-bg)] text-[var(--kc-notice-ink)] text-[11px] font-semibold">
                      {copy.demoBadge}
                    </span>
                  </div>
                  <div className="typo-caption mt-0.5">ICMarketsSC-Demo</div>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-[var(--kc-line-soft)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAccountSwitcher(false);
                  setActiveTab('bind');
                }}
                aria-label={copy.bindAccount}
                className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] border border-[var(--kc-line)] text-[13px] font-medium text-[var(--kc-primary)] hover:bg-[var(--kc-surface-2)] cursor-pointer"
              >
                {copy.bindAccount} / {copy.unbindBtn}
              </button>
              <button
                type="button"
                onClick={() => setShowAccountSwitcher(false)}
                aria-label={copy.confirm}
                className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)] text-[13px] font-medium cursor-pointer"
              >
                {copy.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* §3.3 Red Alert Back-Button Intercept Dialog */}
      {showRedBackGuard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{backgroundColor: 'var(--kc-scrim)'}}
        >
          <div className="m3-card-elevated rounded-[var(--kc-r-xl)] max-w-md w-full p-5 space-y-3 bg-[var(--kc-surface)] animate-page-enter border-[var(--kc-crit)]/40">
            <div className="flex items-center gap-2 text-[var(--kc-crit)]">
              <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
              <h3 className="typo-card-title">{copy.redBackTitle}</h3>
            </div>
            <p className="typo-body text-[var(--kc-ink-2)]">{copy.redBackBody}</p>
            <div className="pt-2 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRedBackGuard(false)}
                aria-label={copy.redBackStay}
                className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] text-[13px] font-medium hover:bg-[var(--kc-crit-press)] cursor-pointer"
              >
                {copy.redBackStay}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRedAcknowledged(true);
                  setShowRedBackGuard(false);
                  setActiveTab('home');
                }}
                aria-label={copy.redBackLeave}
                className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] border border-[var(--kc-line)] bg-[var(--kc-surface)] text-[13px] font-medium text-[var(--kc-ink)] hover:bg-[var(--kc-surface-2)] cursor-pointer"
              >
                {copy.redBackLeave}
              </button>
            </div>
          </div>
        </div>
      )}

      {enableLandingPreview && landingModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{backgroundColor: 'var(--kc-scrim)'}}
        >
          <div className="bg-[var(--kc-surface)] rounded-[var(--kc-r-xl)] border border-[var(--kc-line)] w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden m3-shadow-3">
            <div className="px-4 py-3 border-b border-[var(--kc-line)] flex flex-wrap items-center justify-between gap-2 bg-[var(--kc-surface-2)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold text-[var(--kc-ink)]">web_landing/</span>
                {[
                  {label: 'index.html', url: '/landing/index.html'},
                  {label: 'city_keeva_zh.html', url: '/landing/city_keeva_zh.html'},
                  {label: 'studio.html', url: '/landing/studio.html'},
                ].map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setLandingModalUrl(item.url)}
                    aria-label={`Preview ${item.label}`}
                    className={`px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer ${
                      landingModalUrl === item.url
                        ? 'bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)]'
                        : 'bg-[var(--kc-surface)] border border-[var(--kc-line)] text-[var(--kc-ink)]'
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
                  className="inline-flex items-center gap-1 text-[12px] text-[var(--kc-primary)] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Open
                </a>
                <button
                  type="button"
                  onClick={() => setLandingModalUrl(null)}
                  aria-label="Close landing preview"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[var(--kc-line-soft)] text-[var(--kc-ink-3)] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
            <iframe
              src={landingModalUrl}
              title="KeepOne Web Landing Preview"
              className="flex-1 w-full border-0 bg-[var(--kc-surface)]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
