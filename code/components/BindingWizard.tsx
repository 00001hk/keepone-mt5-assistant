import {useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  HelpCircle,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import type {Mt5Binding, Mt5TestResponse} from '../types';
import {formatCurrency, getCopy, type Lang} from '../i18n';
import {getLocalizedErrorMessage, hermesApi, mt5Api} from '../mt5AndHermesClient';
import {LockedModuleCard} from './LockedModuleCard';

interface BindingWizardProps {
  lang: Lang;
  binding: Mt5Binding | null;
  onBindingChanged: (binding: Mt5Binding | null) => void;
  onTestingStateChange?: (testing: boolean) => void;
  onDone?: () => void;
  prefillMessage?: string;
  presetErrorCode?: string | null;
}

const BROKER_PRESETS = [
  {label: 'FTMO Demo', server: 'FTMO-Demo'},
  {label: 'FTMO Server', server: 'FTMO-Server'},
  {label: 'IC Markets', server: 'ICMarketsSC-Demo'},
  {label: 'Exness', server: 'Exness-MT5Trial'},
];

export function BindingWizard({
  lang,
  binding,
  onBindingChanged,
  onTestingStateChange,
  onDone,
  prefillMessage,
  presetErrorCode = null,
}: BindingWizardProps) {
  const copy = getCopy(lang);
  const [selectedBroker, setSelectedBroker] = useState<string>(binding?.server || '');
  const [login, setLogin] = useState(binding?.login || '');
  const [server, setServer] = useState(binding?.server || '');
  const [investorPassword, setInvestorPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showReadonlyModal, setShowReadonlyModal] = useState(false);
  const [showGuideCollapse, setShowGuideCollapse] = useState(false);
  const [showUnbindModal, setShowUnbindModal] = useState(false);

  const [testing, setTesting] = useState(false);
  const [bindingBusy, setBindingBusy] = useState(false);
  const [unbinding, setUnbinding] = useState(false);

  const [testResult, setTestResult] = useState<Mt5TestResponse | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(presetErrorCode);
  const [errorText, setErrorText] = useState<string | null>(
    presetErrorCode ? getLocalizedErrorMessage(presetErrorCode, lang) : null,
  );
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  const [ocrNotice, setOcrNotice] = useState<string | null>(prefillMessage || null);
  const [ocrBusy, setOcrBusy] = useState(false);

  const loginInputRef = useRef<HTMLInputElement>(null);
  const serverInputRef = useRef<HTMLInputElement>(null);
  const pwdInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (presetErrorCode) {
      setErrorCode(presetErrorCode);
      setErrorText(getLocalizedErrorMessage(presetErrorCode, lang));
    }
  }, [presetErrorCode, lang]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const t = window.setInterval(() => {
      setRetryCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [retryCountdown]);

  const isLoginErr = errorCode === 'bad_credentials' || errorCode === 'account_disabled';
  const isServerErr = errorCode === 'server_unreachable' || errorCode === 'bad_credentials';
  const isPwdErr = errorCode === 'bad_credentials' || errorCode === 'readonly_required';
  const isGlobalErr =
    errorCode === 'timeout' ||
    errorCode === 'rate_limited' ||
    errorCode === 'bad_request' ||
    errorCode === 'unauthorized';

  const handleFieldEdit = () => {
    if (testResult?.ok) setTestResult(null);
    setErrorCode(null);
    setErrorText(null);
  };

  const handleSelectBrokerPreset = (presetServer: string) => {
    setSelectedBroker(presetServer);
    setServer(presetServer);
    handleFieldEdit();
  };

  const handleTest = async () => {
    setErrorCode(null);
    setErrorText(null);
    setTestResult(null);
    setTesting(true);
    onTestingStateChange?.(true);

    try {
      const res = await mt5Api.testConnection({
        login: login.trim(),
        server: server.trim(),
        investor_password: investorPassword.trim(),
      });
      if (res.ok) {
        setTestResult(res);
      } else {
        const code = res.code || res.error_code || 'bad_credentials';
        setErrorCode(code);
        setErrorText(getLocalizedErrorMessage(code, lang));
        if (code === 'readonly_required') {
          pwdInputRef.current?.focus();
        } else if (code === 'server_unreachable') {
          serverInputRef.current?.focus();
        } else if (code === 'rate_limited') {
          setRetryCountdown(res.retryAfterSec || 600);
        } else if (code === 'bad_credentials' || code === 'account_disabled') {
          loginInputRef.current?.focus();
        }
      }
    } catch {
      setErrorCode('timeout');
      setErrorText(getLocalizedErrorMessage('timeout', lang));
    } finally {
      setTesting(false);
      onTestingStateChange?.(false);
    }
  };

  const handleBind = async () => {
    if (!testResult?.ok) return;
    setBindingBusy(true);
    setErrorCode(null);
    setErrorText(null);
    try {
      const res = await mt5Api.bindAccount({
        login: login.trim(),
        server: server.trim(),
        investor_password: investorPassword.trim(),
      });
      if (res.ok && res.binding) {
        onBindingChanged(res.binding);
        setInvestorPassword('');
        onDone?.();
      } else {
        const code = res.code || res.error_code || 'bad_credentials';
        setErrorCode(code);
        setErrorText(getLocalizedErrorMessage(code, lang));
      }
    } finally {
      setBindingBusy(false);
    }
  };

  const handleConfirmUnbind = async () => {
    setUnbinding(true);
    try {
      const res = await mt5Api.unbindAccount();
      if (res.ok) {
        setShowUnbindModal(false);
        onBindingChanged(null);
        setTestResult(null);
        setLogin('');
        setServer('');
        setSelectedBroker('');
        setInvestorPassword('');
      }
    } finally {
      setUnbinding(false);
    }
  };

  const handleOcrFile = async (file: File) => {
    setOcrBusy(true);
    setOcrNotice(null);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });
      const res = await hermesApi.route({
        action: 'OCR_BIND',
        image_base64: base64.slice(0, 50000),
      });
      if (res.extracted_credentials?.login || res.extracted_credentials?.server) {
        if (res.extracted_credentials.login) setLogin(res.extracted_credentials.login);
        if (res.extracted_credentials.server) setServer(res.extracted_credentials.server);
        setOcrNotice(res.reply_text);
      } else {
        setOcrNotice(res.reply_text);
      }
    } finally {
      setOcrBusy(false);
    }
  };

  const currentStep = binding ? 3 : testResult?.ok ? 3 : testing ? 2 : 1;
  const rttSeconds = testResult?.rtt_ms !== undefined ? (testResult.rtt_ms / 1000).toFixed(1) : '—';

  return (
    <div className="space-y-4 animate-page-enter">
      {/* S1 Security Reassurance First */}
      <div className="m3-card rounded-[var(--kc-r-lg)] p-4 bg-[var(--kc-surface-2)] space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[var(--kc-ok)] shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <div className="typo-card-title text-[var(--kc-ink)]">{copy.readonlyTitle}</div>
              <p className="typo-caption mt-0.5">{copy.readonlySub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideCollapse((v) => !v)}
            aria-expanded={showGuideCollapse}
            aria-label={copy.whereToFind}
            className="min-h-[44px] px-2.5 text-[12px] text-[var(--kc-primary)] inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>{copy.whereToFind}</span>
            {showGuideCollapse ? <ChevronUp className="w-4 h-4" strokeWidth={1.75} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.75} />}
          </button>
        </div>

        {showGuideCollapse && (
          <div className="pt-2 border-t border-[var(--kc-line)] text-[12.5px] text-[var(--kc-ink-2)] leading-relaxed">
            {copy.whereGuide}
          </div>
        )}
      </div>

      {/* Step bar 1-2-3 */}
      <div className="m3-card rounded-[var(--kc-r-lg)] p-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            {n: 1, label: `1. ${copy.brokerPresetsLabel.split('（')[0].split('(')[0]}`},
            {n: 2, label: `2. ${copy.testLink}`},
            {n: 3, label: `3. ${copy.confirmBind}`},
          ].map((s) => {
            const completed = (s.n === 1 && testResult?.ok) || (s.n === 2 && testResult?.ok) || Boolean(binding);
            const active = currentStep === s.n && !completed;
            return (
              <div
                key={s.n}
                className={`rounded-[var(--kc-r-md)] px-2.5 py-2 text-[12.5px] font-medium flex items-center justify-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-[var(--kc-primary)] border-[var(--kc-primary)] text-[var(--kc-ink-inverse)]'
                    : completed
                      ? 'bg-[var(--kc-primary-soft)] border-[var(--kc-primary)]/30 text-[var(--kc-primary-ink)]'
                      : 'bg-[var(--kc-surface-2)] border-[var(--kc-line)] text-[var(--kc-ink-3)]'
                }`}
              >
                {completed && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />}
                <span className="truncate">{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bound account card */}
      {binding && (
        <div className="m3-card rounded-[var(--kc-r-lg)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[var(--kc-ok-bg)] text-[var(--kc-ok)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="typo-card-title text-[var(--kc-ink)] truncate">
                {binding.login} · {binding.server}
              </div>
              <div className="typo-caption">
                readonly · {new Date(binding.bound_at).toLocaleString()}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowUnbindModal(true)}
            aria-label={copy.unbindBtn}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full text-[13px] font-medium text-[var(--kc-crit)] bg-[var(--kc-surface)] border border-[var(--kc-line)] hover:bg-[var(--kc-crit-bg)] transition-colors cursor-pointer m3-press"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            <span>{copy.unbindBtn}</span>
          </button>
        </div>
      )}

      {/* Main Binding Form */}
      <div className="m3-card rounded-[var(--kc-r-xl)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="typo-card-title text-[var(--kc-ink)]">{copy.bindAccount}</h1>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label={copy.uploadScreenshotAria}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleOcrFile(f);
                e.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={ocrBusy}
              aria-label={`${copy.uploadScreenshotAria} (${copy.demoBadge})`}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--kc-primary-ink)] bg-[var(--kc-primary-soft)] hover:bg-[var(--kc-primary-tint)] px-3.5 rounded-full transition-colors cursor-pointer disabled:opacity-50 m3-press"
            >
              {ocrBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <ImagePlus className="w-4 h-4" strokeWidth={1.75} />
              )}
              <span>
                {copy.uploadScreenshotAria} ({copy.demoBadge})
              </span>
            </button>
          </div>
        </div>

        <div>
          <div className="text-[12.5px] font-medium text-[var(--kc-ink-2)] mb-2">{copy.brokerPresetsLabel}</div>
          <div className="flex flex-wrap gap-2">
            {BROKER_PRESETS.map((b) => {
              const active = selectedBroker === b.server && server === b.server;
              return (
                <button
                  key={b.server}
                  type="button"
                  onClick={() => handleSelectBrokerPreset(b.server)}
                  aria-label={b.label}
                  className={`min-h-[44px] px-3.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer m3-press ${
                    active
                      ? 'bg-[var(--kc-primary-soft)] border-[var(--kc-primary)] text-[var(--kc-primary-ink)]'
                      : 'bg-[var(--kc-surface)] border-[var(--kc-line)] text-[var(--kc-ink-2)] hover:bg-[var(--kc-surface-2)]'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </div>

        {ocrNotice && (
          <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-notice-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--kc-notice-ink)] flex items-center justify-between gap-2">
            <span>{ocrNotice}</span>
            <span className="shrink-0 px-2 py-0.5 rounded bg-[var(--kc-surface)] font-semibold text-[11px]">
              {copy.demoBadge}
            </span>
          </div>
        )}

        <div>
          <label htmlFor="mt5-server-input" className="block text-[12.5px] font-medium text-[var(--kc-ink-2)] mb-1.5">
            {copy.serverLabel}
          </label>
          <input
            id="mt5-server-input"
            ref={serverInputRef}
            type="text"
            value={server}
            aria-label={copy.serverLabel}
            aria-invalid={isServerErr}
            aria-describedby={isServerErr && errorText ? 'err-server' : undefined}
            onChange={(e) => {
              setServer(e.target.value);
              handleFieldEdit();
            }}
            placeholder="FTMO-Demo"
            className={`w-full h-[50px] rounded-[var(--kc-r-md)] border px-3.5 text-[14px] text-[var(--kc-ink)] placeholder:text-[var(--kc-ink-4)] outline-none transition-all ${
              isServerErr
                ? 'border-[var(--kc-crit)] ring-2 ring-[var(--kc-crit)]/25'
                : 'border-[var(--kc-line)] focus:border-[var(--kc-primary)] focus:ring-2 focus:ring-[var(--kc-primary)]'
            }`}
          />
          {isServerErr && errorText && (
            <p id="err-server" role="alert" className="mt-1.5 text-[12.5px] text-[var(--kc-crit)] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{errorText}</span>
            </p>
          )}
        </div>

        <div>
          <label htmlFor="mt5-login-input" className="block text-[12.5px] font-medium text-[var(--kc-ink-2)] mb-1.5">
            {copy.loginLabel}
          </label>
          <input
            id="mt5-login-input"
            ref={loginInputRef}
            type="text"
            value={login}
            aria-label={copy.loginLabel}
            aria-invalid={isLoginErr}
            aria-describedby={isLoginErr && errorText ? 'err-login' : undefined}
            onChange={(e) => {
              setLogin(e.target.value);
              handleFieldEdit();
            }}
            placeholder="1515448353"
            className={`w-full h-[50px] rounded-[var(--kc-r-md)] border px-3.5 text-[14px] text-[var(--kc-ink)] placeholder:text-[var(--kc-ink-4)] outline-none transition-all ${
              isLoginErr
                ? 'border-[var(--kc-crit)] ring-2 ring-[var(--kc-crit)]/25'
                : 'border-[var(--kc-line)] focus:border-[var(--kc-primary)] focus:ring-2 focus:ring-[var(--kc-primary)]'
            }`}
          />
          {isLoginErr && errorText && (
            <p id="err-login" role="alert" className="mt-1.5 text-[12.5px] text-[var(--kc-crit)] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{errorText}</span>
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="mt5-pwd-input" className="block text-[12.5px] font-medium text-[var(--kc-ink-2)]">
              {copy.pwdLabel}
            </label>
            <button
              type="button"
              onClick={() => setShowReadonlyModal(true)}
              aria-label={copy.whatIsReadonly}
              className="min-h-[44px] inline-flex items-center gap-1 text-[12.5px] text-[var(--kc-primary)] hover:underline cursor-pointer px-1"
            >
              <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{copy.whatIsReadonly}</span>
            </button>
          </div>
          <div className="relative">
            <input
              id="mt5-pwd-input"
              ref={pwdInputRef}
              type={showPassword ? 'text' : 'password'}
              value={investorPassword}
              aria-label={copy.pwdLabel}
              aria-invalid={isPwdErr}
              aria-describedby={isPwdErr && errorText ? 'err-password' : undefined}
              onChange={(e) => {
                setInvestorPassword(e.target.value);
                handleFieldEdit();
              }}
              placeholder="••••••••"
              className={`w-full h-[50px] rounded-[var(--kc-r-md)] border pl-3.5 pr-12 text-[14px] text-[var(--kc-ink)] placeholder:text-[var(--kc-ink-4)] outline-none transition-all ${
                isPwdErr
                  ? 'border-[var(--kc-crit)] ring-2 ring-[var(--kc-crit)]/25'
                  : 'border-[var(--kc-line)] focus:border-[var(--kc-primary)] focus:ring-2 focus:ring-[var(--kc-primary)]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--kc-ink-3)] hover:text-[var(--kc-ink)] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
            </button>
          </div>
          {isPwdErr && errorText && (
            <p id="err-password" role="alert" className="mt-1.5 text-[12.5px] text-[var(--kc-crit)] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{errorText}</span>
            </p>
          )}
        </div>

        {isGlobalErr && errorText && (
          <div
            role="alert"
            className="rounded-[var(--kc-r-md)] bg-[var(--kc-crit-bg)] border border-[var(--kc-crit)]/30 px-4 py-3 flex items-start gap-2 text-[13px] text-[var(--kc-crit)]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <div className="font-medium">{errorText}</div>
              {retryCountdown > 0 && <div className="text-[12px] mt-0.5 tabular-nums">{retryCountdown}s</div>}
            </div>
          </div>
        )}

        {testing && (
          <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-primary-soft)] px-4 py-3 text-[13px] text-[var(--kc-primary-ink)] flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.75} />
            <span>{copy.connectingText}</span>
          </div>
        )}

        {testResult?.ok && testResult.account && (
          <div className="rounded-[var(--kc-r-md)] bg-[var(--kc-ok-bg)] border border-[var(--kc-ok)]/30 px-4 py-3 text-[13px] font-medium text-[var(--kc-ok)] flex items-center gap-2 tabular-nums">
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>
              {rttSeconds} s · {testResult.account.currency}{' '}
              {formatCurrency(testResult.account.balance, testResult.account.currency)} ·{' '}
              {testResult.positions?.count ?? 0} pos
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || retryCountdown > 0 || !login.trim() || !server.trim() || !investorPassword.trim()}
            aria-label={copy.testLink}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-[var(--kc-r-md)] text-[14px] font-medium bg-[var(--kc-surface)] border border-[var(--kc-primary)] text-[var(--kc-primary)] hover:bg-[var(--kc-primary-soft)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed m3-press"
          >
            {testing ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} /> : <Wifi className="w-4 h-4" strokeWidth={1.75} />}
            <span>{retryCountdown > 0 ? `${retryCountdown}s` : copy.testLink}</span>
          </button>

          <button
            type="button"
            onClick={handleBind}
            disabled={!testResult?.ok || bindingBusy}
            aria-label={copy.confirmBind}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 rounded-[var(--kc-r-md)] text-[14px] font-medium bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)] hover:bg-[var(--kc-primary-press)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed m3-press"
          >
            {bindingBusy ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} /> : <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />}
            <span>{copy.confirmBind}</span>
          </button>
        </div>
      </div>

      <LockedModuleCard
        titleZh="真实截图自动填表"
        titleEn="Real Screenshot Auto-Fill"
        descZh="真实视觉识别通道尚未接入，当前请先选券商并手动填表"
        descEn="Vision OCR channel is pending; please select broker and enter credentials manually"
        countdownZh="待视觉模型接入"
        countdownEn="Pending Vision Model"
        lang={lang}
      />

      {showReadonlyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{backgroundColor: 'var(--kc-scrim)'}}
        >
          <div className="m3-card-elevated rounded-[var(--kc-r-xl)] max-w-md w-full p-5 space-y-3 bg-[var(--kc-surface)] animate-page-enter">
            <div className="flex items-center justify-between">
              <h3 className="typo-card-title text-[var(--kc-ink)]">{copy.whatIsReadonly}</h3>
              <button
                type="button"
                onClick={() => setShowReadonlyModal(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[var(--kc-surface-2)] text-[var(--kc-ink-3)] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="typo-body text-[var(--kc-ink-2)]">{copy.whereGuide}</p>
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setShowReadonlyModal(false)}
                aria-label={copy.confirm}
                className="min-h-[44px] px-5 rounded-[var(--kc-r-md)] bg-[var(--kc-primary)] text-[var(--kc-ink-inverse)] text-[14px] font-medium hover:bg-[var(--kc-primary-press)] cursor-pointer"
              >
                {copy.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {showUnbindModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{backgroundColor: 'var(--kc-scrim)'}}
        >
          <div className="m3-card-elevated rounded-[var(--kc-r-xl)] max-w-md w-full p-5 space-y-3 bg-[var(--kc-surface)] animate-page-enter">
            <h3 className="typo-card-title text-[var(--kc-ink)]">{copy.unbindModalTitle}</h3>
            <p className="typo-body text-[var(--kc-ink-2)]">{copy.unbindModalBody}</p>
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUnbindModal(false)}
                aria-label={copy.cancel}
                className="min-h-[44px] px-4 rounded-[var(--kc-r-md)] border border-[var(--kc-line)] bg-[var(--kc-surface)] text-[14px] font-medium text-[var(--kc-ink-2)] hover:bg-[var(--kc-surface-2)] cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmUnbind}
                disabled={unbinding}
                aria-label={copy.unbindBtn}
                className="min-h-[44px] px-5 rounded-[var(--kc-r-md)] bg-[var(--kc-crit)] text-[var(--kc-ink-inverse)] text-[14px] font-medium hover:bg-[var(--kc-crit-press)] cursor-pointer disabled:opacity-50"
              >
                {copy.unbindBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
