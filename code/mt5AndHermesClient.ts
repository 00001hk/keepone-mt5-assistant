import type {
  HermesRouteRequest,
  HermesRouteResponse as ContractHermesRouteResponse,
  Mt5BindResponse,
  Mt5Binding,
  Mt5StateResponse,
  Mt5TestResponse,
  Mt5UnbindResponse,
} from './types';
import {getCopy, type Lang} from './i18n';

export type {Lang};
export type ForceProfile = 'green' | 'purple' | 'red';

export interface HermesRouteResponse extends ContractHermesRouteResponse {
  ok?: boolean;
  demo?: boolean;
}

export interface SessionInfo {
  authenticated: boolean;
  user: {email: string; session: string} | null;
}

function resolveEndpointBases(): {apiBase: string; aiRouteUrl: string} {
  const envBase =
    typeof import.meta !== 'undefined'
      ? (import.meta as {env?: Record<string, string | undefined>}).env?.VITE_MT5_API_BASE
      : undefined;
  if (envBase) {
    const clean = envBase.replace(/\/+$/, '');
    const root = clean.endsWith('/api/mt5') ? clean.slice(0, -'/api/mt5'.length) : clean;
    return {
      apiBase: `${root}/api/mt5`,
      aiRouteUrl: `${root}/api/ai/hermes-route`,
    };
  }
  return {
    apiBase: '/api/mt5',
    aiRouteUrl: '/api/ai/hermes-route',
  };
}

const {apiBase: API_BASE, aiRouteUrl: AI_ROUTE_URL} = resolveEndpointBases();

/** Only permit demo-login in explicit local/mock preview environments; NEVER on production domains */
export function isMockPreviewEnv(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  if (host === 'keepone.win' || host.endsWith('.keepone.win') || host === '00001.hk' || host.endsWith('.00001.hk')) {
    return false;
  }
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    window.location.protocol === 'file:'
  );
}

/** Real kc_sso login entry URL on production sites */
export function resolveKcSsoLoginUrl(): string {
  if (typeof window === 'undefined') return '/login';
  const next = encodeURIComponent(window.location.href);
  if (window.location.hostname.includes('00001.hk')) {
    return `/login?next=${next}`;
  }
  if (window.location.hostname.includes('keepone.win')) {
    return `/login?next=${next}`;
  }
  return `https://keepone.win/login?next=${next}`;
}

export function getLocalizedErrorMessage(code?: string, lang: Lang = 'zh'): string {
  const copy = getCopy(lang);
  if (code && copy.errors[code]) {
    return copy.errors[code];
  }
  return copy.errors.bad_credentials;
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T & {retryAfterSec?: number}> {
  const controller = new AbortController();
  // Per docs/api-contract.md: upstream cold start 4-10s, frontend timeout 25s
  const timer = window.setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: 'include', // Uses real kc_sso cookie
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    });

    if (res.status === 429) {
      const retryHeader = res.headers.get('Retry-After');
      const retryAfterSec = retryHeader ? Number(retryHeader) || 600 : 600;
      return {
        ok: false,
        code: 'rate_limited',
        error_code: 'rate_limited',
        retryAfterSec,
      } as unknown as T & {retryAfterSec?: number};
    }

    if (res.status === 400 || res.status === 401 || res.status === 404 || res.status >= 500) {
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const nestedErr = (body?.error as Record<string, unknown> | undefined) || undefined;
      const code = String(body?.code || body?.error_code || nestedErr?.code || '');
      return {
        ...body,
        ok: false,
        code,
        error_code: code,
      } as unknown as T & {retryAfterSec?: number};
    }

    return (await res.json()) as T & {retryAfterSec?: number};
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {ok: false, code: 'timeout', error_code: 'timeout'} as unknown as T & {retryAfterSec?: number};
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

const IS_FILE_PROTOCOL = typeof window !== 'undefined' && window.location.protocol === 'file:';

// Offline state used ONLY when dist/preview.html is opened directly via file://
const fileMockState: {
  authed: boolean;
  email: string;
  binding: Mt5Binding | null;
} = {
  authed: false,
  email: 'studio-demo@keepone.win',
  binding: null,
};

function buildFileMockStateResponse(
  profile: ForceProfile = 'green',
  detail = false,
): Mt5StateResponse & {ok?: boolean; retryAfterSec?: number} {
  const sl = 80;
  const tp = 60;
  const ddLimit = 8;
  const balance = 10000;
  const floating = profile === 'red' ? -92.4 : profile === 'purple' ? -52.5 : -18.2;
  const equity = Number((balance + floating).toFixed(2));
  const ddPct = Number(((Math.max(0, balance - equity) / balance) * 100).toFixed(2));
  const score = profile === 'red' ? 92 : profile === 'purple' ? 66 : 23;
  const risk_level = profile === 'red' ? 'RED' : profile === 'purple' ? 'PURPLE' : 'GREEN';
  const list = detail
    ? [
        {
          ticket: 5829104,
          symbol: 'XAUUSD',
          side: 'buy' as const,
          lots: 0.1,
          open: 2348.2,
          price: profile === 'red' ? 2341.1 : profile === 'purple' ? 2344.8 : 2346.9,
          profit: profile === 'red' ? -71.0 : profile === 'purple' ? -34.0 : -13.0,
          sl: 2338.0,
          tp: 2362.0,
        },
        {
          ticket: 5829188,
          symbol: 'EURUSD',
          side: 'sell' as const,
          lots: 0.25,
          open: 1.0842,
          price: profile === 'red' ? 1.0851 : 1.0844,
          profit: profile === 'red' ? -21.4 : profile === 'purple' ? -18.5 : -5.2,
          sl: 1.087,
        },
      ]
    : undefined;

  return {
    ok: true,
    risk_score: score,
    risk_level,
    distance_to_drawdown_pct: Number(Math.max(0, ddLimit - ddPct).toFixed(2)),
    drawdown_pct: ddPct,
    single_trade_sl_limit: sl,
    dynamic_tp_target: tp,
    balance,
    equity,
    floating,
    currency: 'USD',
    positions: detail
      ? {
          count: list?.length || 0,
          floating,
          list,
        }
      : null,
    stale: false,
    as_of: new Date().toISOString(),
  };
}

export const authApi = {
  /** §5.5 GET /api/auth/session (production + mock) */
  getSession(): Promise<SessionInfo> {
    if (IS_FILE_PROTOCOL) {
      return Promise.resolve({
        authenticated: fileMockState.authed,
        user: fileMockState.authed ? {email: fileMockState.email, session: 'file_preview'} : null,
      });
    }
    return fetch('/api/auth/session', {credentials: 'include'})
      .then((r) => (r.ok ? r.json() : {authenticated: false, user: null}))
      .catch(() => ({authenticated: false, user: null}));
  },
  /** §5.5 POST /api/auth/logout (production + mock) */
  logout(): Promise<{ok: boolean}> {
    if (IS_FILE_PROTOCOL) {
      fileMockState.authed = false;
      return Promise.resolve({ok: true});
    }
    return fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    }).then((r) => r.json());
  },
  /** Mock preview ONLY — blocked on production hosts */
  mockDemoLogin(email = 'studio-demo@keepone.win'): Promise<{ok: boolean; email: string}> {
    if (!isMockPreviewEnv()) {
      return Promise.reject(new Error('demo-login is disabled outside mock preview'));
    }
    if (IS_FILE_PROTOCOL) {
      fileMockState.authed = true;
      fileMockState.email = email;
      return Promise.resolve({ok: true, email});
    }
    return fetch('/api/auth/demo-login', {
      method: 'POST',
      credentials: 'include',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email}),
    }).then((r) => r.json());
  },
};

export const mt5Api = {
  testConnection(payload: {
    login: string;
    server: string;
    investor_password: string;
  }): Promise<Mt5TestResponse & {retryAfterSec?: number}> {
    if (IS_FILE_PROTOCOL) {
      if (payload.investor_password.toLowerCase().includes('master')) {
        return Promise.resolve({ok: false, code: 'readonly_required', error_code: 'readonly_required'});
      }
      if (payload.server.toLowerCase().includes('bad')) {
        return Promise.resolve({ok: false, code: 'server_unreachable', error_code: 'server_unreachable'});
      }
      return Promise.resolve({
        ok: true,
        rtt_ms: 210,
        account: {
          currency: 'USD',
          balance: 10000,
          equity: 10000,
          leverage: 100,
        },
        positions: {count: 2, floating: -18.2},
      });
    }
    return requestJson<Mt5TestResponse>(`${API_BASE}/test`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  bindAccount(payload: {
    login: string;
    server: string;
    investor_password: string;
  }): Promise<Mt5BindResponse & {retryAfterSec?: number}> {
    if (IS_FILE_PROTOCOL) {
      fileMockState.binding = {
        login: payload.login || '1515448353',
        server: payload.server || 'FTMO-Demo',
        kind: (payload.server || '').toLowerCase().includes('demo') ? 'demo' : 'live',
        permission: 'readonly',
        bound_at: new Date().toISOString(),
      };
      return Promise.resolve({ok: true, binding: fileMockState.binding});
    }
    return requestJson<Mt5BindResponse>(`${API_BASE}/bind`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getBinding(): Promise<{ok?: boolean; binding: Mt5Binding | null; code?: string; retryAfterSec?: number}> {
    if (IS_FILE_PROTOCOL) {
      return Promise.resolve({ok: true, binding: fileMockState.binding});
    }
    return requestJson<{ok?: boolean; binding: Mt5Binding | null; code?: string}>(`${API_BASE}/binding`, {
      method: 'GET',
    });
  },
  /** Supports GET /api/mt5/state and GET /api/mt5/state?detail=1 (20s min interval) */
  getState(
    forceProfile?: ForceProfile,
    detail = false,
  ): Promise<Mt5StateResponse & {ok?: boolean; retryAfterSec?: number}> {
    if (IS_FILE_PROTOCOL) {
      return Promise.resolve(buildFileMockStateResponse(forceProfile || 'green', detail));
    }
    const params = new URLSearchParams();
    if (forceProfile) params.set('force_profile', forceProfile);
    if (detail) params.set('detail', '1');
    const qs = params.toString();
    return requestJson<Mt5StateResponse & {ok?: boolean}>(`${API_BASE}/state${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },
  unbindAccount(): Promise<Mt5UnbindResponse & {retryAfterSec?: number}> {
    if (IS_FILE_PROTOCOL) {
      const oldLogin = fileMockState.binding?.login;
      fileMockState.binding = null;
      return Promise.resolve({ok: true, removed: oldLogin ? [oldLogin] : []});
    }
    return requestJson<Mt5UnbindResponse>(`${API_BASE}/unbind`, {
      method: 'POST',
    });
  },
};

export const hermesApi = {
  route(payload: HermesRouteRequest): Promise<HermesRouteResponse & {retryAfterSec?: number}> {
    if (IS_FILE_PROTOCOL) {
      return Promise.resolve({
        ok: true,
        demo: true,
        agent: payload.action === 'DAILY_REVIEW' ? 'review' : payload.action === 'OCR_BIND' ? 'vision' : 'sentinel',
        rules_version: 'preview-file-v1',
        reply_text: '当前运行于离线单文件预览模式（演示数据）。',
        review_summary: {
          trade_count: 4,
          net_pnl: -38.4,
          max_single_loss: -28.0,
          avg_hold_minutes: 34,
          over_held: true,
          emotional_flags: ['情绪追单 ×1', '提前止盈 ×1'],
          tp_trail_count: 1,
          tp_trail_note: '动态止盈线曾上调 1 次后手动早退',
        },
      });
    }
    return requestJson<HermesRouteResponse>(AI_ROUTE_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
