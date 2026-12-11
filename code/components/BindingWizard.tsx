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
import {getLocalizedErrorMessage, hermesApi, mt5Api, type Lang} from '../mt5AndHermesClient';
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
  // S1 UX: Reassurance first (read-only explained before form), broker chips -> credentials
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
        setOcrNotice(
          res.reply_text ||
            (lang === 'zh' ? '识图暂未接通，请手动填写以下三项。' : 'OCR unavailable, please fill manually.'),
        );
      }
    } finally {
      setOcrBusy(false);
    }
  };

  const currentStep = binding ? 3 : testResult?.ok ? 3 : testing ? 2 : 1;
  const rttSeconds = testResult?.rtt_ms !== undefined ? (testResult.rtt_ms / 1000).toFixed(1) : '—';

  return (
    <div className="space-y-4 animate-page-enter">
      {/* S1 Security Reassurance First: Explain Read-Only Password BEFORE asking for input */}
      <div className="m3-card rounded-[16px] p-4 bg-[#F8F9FA] space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#188038] shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <div className="typo-card-title text-[#0F1319]">
                {lang === 'zh' ? '只需「只读密码」，不能下单也不能出金' : 'Read-Only Password Only — Cannot Trade or Withdraw'}
              </div>
              <p className="typo-caption mt-0.5">
                {lang === 'zh'
                  ? '准备三项即可完成：券商服务器 + MT5 账号 + 投资者只读密码（60 秒内完成）。'
                  : 'Prepare 3 items: Broker server, MT5 login, and investor read-only password.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideCollapse((v) => !v)}
            className="min-h-[44px] px-2.5 text-[12px] text-[#1A73E8] inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>{lang === 'zh' ? '在哪里找？' : 'Where?'}</span>
            {showGuideCollapse ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {showGuideCollapse && (
          <div className="pt-2 border-t border-[#DADCE0] text-[12.5px] text-[#3B4452] leading-relaxed">
            {lang === 'zh'
              ? '打开券商开户邮件或 MT5 客户端「设置 → 账户信息」，找到标注为 Investor / Read-Only 的只读密码；切勿填写 Master 交易密码。'
              : 'Find the Investor / Read-Only password in your broker welcome email or MT5 account details. Never enter your Master trading password.'}
          </div>
        )}
      </div>

      {/* Step bar 1-2-3 */}
      <div className="m3-card rounded-[16px] p-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            {n: 1, zh: '1. 选券商与账号', en: '1. Broker & Login'},
            {n: 2, zh: '2. 测试联通', en: '2. Test Link'},
            {n: 3, zh: '3. 确认绑定', en: '3. Confirm'},
          ].map((s) => {
            const completed = (s.n === 1 && testResult?.ok) || (s.n === 2 && testResult?.ok) || Boolean(binding);
            const active = currentStep === s.n && !completed;
            return (
              <div
                key={s.n}
                className={`rounded-[12px] px-2.5 py-2 text-[12.5px] font-medium flex items-center justify-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-[#1A73E8] border-[#1A73E8] text-white'
                    : completed
                      ? 'bg-[#E8F0FE] border-[#1A73E8]/30 text-[#1967D2]'
                      : 'bg-[#F8F9FA] border-[#DADCE0] text-[#6B7684]'
                }`}
              >
                {completed && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />}
                <span className="truncate">{lang === 'zh' ? s.zh : s.en}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bound account card */}
      {binding && (
        <div className="m3-card rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E6F4EA] text-[#188038] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <div className="typo-card-title text-[#0F1319]">
                {binding.login} · {binding.server}
              </div>
              <div className="typo-caption">
                {lang === 'zh' ? '只读权限已绑定' : 'Read-only bound'} · {new Date(binding.bound_at).toLocaleString()}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowUnbindModal(true)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full text-[13px] font-medium text-[#D93025] bg-white border border-[#DADCE0] hover:bg-red-50 transition-colors cursor-pointer m3-press"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            <span>{lang === 'zh' ? '解绑账号' : 'Unbind'}</span>
          </button>
        </div>
      )}

      {/* Main Binding Form: Step 1 (Broker preset chips -> Login -> Readonly Password) */}
      <div className="m3-card rounded-[20px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="typo-card-title text-[#0F1319]">
            {lang === 'zh' ? '选择券商并填写只读凭据' : 'Select Broker & Enter Credentials'}
          </h1>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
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
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#1967D2] bg-[#E8F0FE] hover:bg-[#D2E3FC] px-3.5 rounded-full transition-colors cursor-pointer disabled:opacity-50 m3-press"
            >
              {ocrBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <ImagePlus className="w-4 h-4" strokeWidth={1.75} />
              )}
              <span>{lang === 'zh' ? '上传截图（演示）' : 'Scan Screenshot (Demo)'}</span>
            </button>
          </div>
        </div>

        {/* S1 Improvement: Quick Broker Preset Chips auto-fill server name */}
        <div>
          <div className="text-[12.5px] font-medium text-[#3B4452] mb-2">
            {lang === 'zh' ? '常用券商快捷选择（自动带出服务器）' : 'Quick Broker Presets (Auto-fills Server)'}
          </div>
          <div className="flex flex-wrap gap-2">
            {BROKER_PRESETS.map((b) => {
              const active = selectedBroker === b.server && server === b.server;
              return (
                <button
                  key={b.server}
                  type="button"
                  onClick={() => handleSelectBrokerPreset(b.server)}
                  className={`min-h-[44px] px-3.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer m3-press ${
                    active
                      ? 'bg-[#E8F0FE] border-[#1A73E8] text-[#1967D2]'
                      : 'bg-white border-[#DADCE0] text-[#3B4452] hover:bg-[#F8F9FA]'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </div>

        {ocrNotice && (
          <div className="rounded-[12px] bg-[#FEF7E0] px-3.5 py-2.5 text-[12.5px] text-[#7A5B00] flex items-center justify-between gap-2">
            <span>{ocrNotice}</span>
            <span className="shrink-0 px-2 py-0.5 rounded bg-white/70 font-semibold text-[11px]">
              {lang === 'zh' ? '演示' : 'Demo'}
            </span>
          </div>
        )}

        <div>
          <label className="block text-[12.5px] font-medium text-[#3B4452] mb-1.5">
            {lang === 'zh' ? '交易服务器 (Server)' : 'Broker Server'}
          </label>
          <input
            ref={serverInputRef}
            type="text"
            value={server}
            onChange={(e) => {
              setServer(e.target.value);
              handleFieldEdit();
            }}
            placeholder={lang === 'zh' ? '点击上方券商或手动输入服务器名' : 'Select above or enter server name'}
            className={`w-full h-[50px] rounded-[12px] border px-3.5 text-[14px] text-[#0F1319] placeholder:text-[#AEB6C2] outline-none transition-all ${
              isServerErr
                ? 'border-[#D93025] ring-2 ring-[#D93025]/25'
                : 'border-[#DADCE0] focus:border-[#1A73E8] focus:ring-2 focus:ring-[#1A73E8]'
            }`}
          />
          {isServerErr && errorText && (
            <p className="mt-1.5 text-[12.5px] text-[#D93025] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{errorText}</span>
            </p>
          )}
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-[#3B4452] mb-1.5">
            {lang === 'zh' ? 'MT5 账号 (Login)' : 'MT5 Account Login'}
          </label>
          <input
            ref={loginInputRef}
            type="text"
            value={login}
            onChange={(e) => {
              setLogin(e.target.value);
              handleFieldEdit();
            }}
            placeholder={lang === 'zh' ? '输入你的 MT5 数字账号' : 'Enter your MT5 login ID'}
            className={`w-full h-[50px] rounded-[12px] border px-3.5 text-[14px] text-[#0F1319] placeholder:text-[#AEB6C2] outline-none transition-all ${
              isLoginErr
                ? 'border-[#D93025] ring-2 ring-[#D93025]/25'
                : 'border-[#DADCE0] focus:border-[#1A73E8] focus:ring-2 focus:ring-[#1A73E8]'
            }`}
          />
          {isLoginErr && errorText && (
            <p className="mt-1.5 text-[12.5px] text-[#D93025] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{errorText}</span>
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[12.5px] font-medium text-[#3B4452]">
              {lang === 'zh' ? '只读（投资者）密码' : 'Read-Only (Investor) Password'}
            </label>
            <button
              type="button"
              onClick={() => setShowReadonlyModal(true)}
              className="min-h-[44px] inline-flex items-center gap-1 text-[12.5px] text-[#1A73E8] hover:underline cursor-pointer px-1"
            >
              <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{lang === 'zh' ? '什么是只读密码？' : 'What is investor password?'}</span>
            </button>
          </div>
          <div className="relative">
            <input
              ref={pwdInputRef}
              type={showPassword ? 'text' : 'password'}
              value={investorPassword}
              onChange={(e) => {
                setInvestorPassword(e.target.value);
                handleFieldEdit();
              }}
              placeholder={lang === 'zh' ? '请输入投资者只读密码' : 'Enter read-only investor password'}
              className={`w-full h-[50px] rounded-[12px] border pl-3.5 pr-12 text-[14px] text-[#0F1319] placeholder:text-[#AEB6C2] outline-none transition-all ${
                isPwdErr
                  ? 'border-[#D93025] ring-2 ring-[#D93025]/25'
                  : 'border-[#DADCE0] focus:border-[#1A73E8] focus:ring-2 focus:ring-[#1A73E8]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#6B7684] hover:text-[#0F1319] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
            </button>
          </div>
          {isPwdErr && errorText && (
            <p className="mt-1.5 text-[12.5px] text-[#D93025] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>{errorText}</span>
            </p>
          )}
        </div>

        {isGlobalErr && errorText && (
          <div className="rounded-[12px] bg-[#FCE8E6] border border-[#D93025]/30 px-4 py-3 flex items-start gap-2 text-[13px] text-[#D93025]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <div className="font-medium">{errorText}</div>
              {retryCountdown > 0 && (
                <div className="text-[12px] mt-0.5">
                  {lang === 'zh' ? `请等待 ${retryCountdown} 秒后再试` : `Retry in ${retryCountdown}s`}
                </div>
              )}
            </div>
          </div>
        )}

        {testing && (
          <div className="rounded-[12px] bg-[#E8F0FE] px-4 py-3 text-[13px] text-[#1967D2] flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.75} />
            <span>{lang === 'zh' ? '正在连接，通常 4–10 秒...' : 'Connecting, usually takes 4–10s...'}</span>
          </div>
        )}

        {testResult?.ok && testResult.account && (
          <div className="rounded-[12px] bg-[#E6F4EA] border border-[#188038]/30 px-4 py-3 text-[13px] font-medium text-[#188038] flex items-center gap-2 tabular-nums">
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>
              {lang === 'zh'
                ? `延迟 ${rttSeconds} s · ${testResult.account.currency} ${testResult.account.balance.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})} · 持仓 ${testResult.positions?.count ?? 0} 单`
                : `Latency ${rttSeconds} s · ${testResult.account.currency} ${testResult.account.balance.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})} · ${testResult.positions?.count ?? 0} positions`}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || retryCountdown > 0 || !login.trim() || !server.trim() || !investorPassword.trim()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-[12px] text-[14px] font-medium bg-white border border-[#1A73E8] text-[#1A73E8] hover:bg-[#E8F0FE] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed m3-press"
          >
            {testing ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} /> : <Wifi className="w-4 h-4" strokeWidth={1.75} />}
            <span>
              {retryCountdown > 0 ? `${retryCountdown}s` : lang === 'zh' ? '测试联通' : 'Test Connection'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleBind}
            disabled={!testResult?.ok || bindingBusy}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 rounded-[12px] text-[14px] font-medium bg-[#1A73E8] text-white hover:bg-[#1765CC] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed m3-press"
          >
            {bindingBusy ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} /> : <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />}
            <span>{lang === 'zh' ? '确认绑定' : 'Confirm Bind'}</span>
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
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="m3-card-elevated rounded-[20px] max-w-md w-full p-5 space-y-3 bg-white animate-page-enter">
            <div className="flex items-center justify-between">
              <h3 className="typo-card-title text-[#0F1319]">
                {lang === 'zh' ? '什么是只读（投资者）密码？' : 'What is the Read-Only Password?'}
              </h3>
              <button
                type="button"
                onClick={() => setShowReadonlyModal(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#F8F9FA] text-[#6B7684] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="typo-body text-[#3B4452]">
              {lang === 'zh'
                ? 'MT5 账户有两把密码：交易密码（可以下单、改单、出金）与投资者密码（只能看净值与持仓）。KeepOne 仅接收只读密码，绝无法代你下单或动用资金。'
                : 'MT5 accounts have two passwords: Master (can trade and transfer) and Investor (view-only). KeepOne only accepts the Investor password and cannot place orders or move funds.'}
            </p>
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setShowReadonlyModal(false)}
                className="min-h-[44px] px-5 rounded-[12px] bg-[#1A73E8] text-white text-[14px] font-medium hover:bg-[#1765CC] cursor-pointer"
              >
                {lang === 'zh' ? '我知道了' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showUnbindModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="m3-card-elevated rounded-[20px] max-w-md w-full p-5 space-y-3 bg-white animate-page-enter">
            <h3 className="typo-card-title text-[#0F1319]">
              {lang === 'zh' ? '确认解绑当前 MT5 账号？' : 'Confirm Unbind MT5 Account?'}
            </h3>
            <p className="typo-body text-[#3B4452]">
              {lang === 'zh'
                ? '确认后将删除本机保存的只读凭据，解绑后无法继续监控风险与接收提醒。'
                : 'Unbinding will delete locally saved read-only credentials and stop risk alerts.'}
            </p>
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUnbindModal(false)}
                className="min-h-[44px] px-4 rounded-[12px] border border-[#DADCE0] bg-white text-[14px] font-medium text-[#3B4452] hover:bg-[#F8F9FA] cursor-pointer"
              >
                {lang === 'zh' ? '取消' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmUnbind}
                disabled={unbinding}
                className="min-h-[44px] px-5 rounded-[12px] bg-[#D93025] text-white text-[14px] font-medium hover:bg-red-700 cursor-pointer disabled:opacity-50"
              >
                {unbinding ? (lang === 'zh' ? '解绑中...' : 'Unbinding...') : lang === 'zh' ? '确认解绑' : 'Confirm Unbind'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
