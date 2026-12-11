import type {
  HermesRouteRequest,
  HermesRouteResponse as ContractHermesRouteResponse,
  Mt5BindResponse,
  Mt5Binding,
  Mt5ErrorCode,
  Mt5StateResponse,
  Mt5TestResponse,
  Mt5UnbindResponse,
} from './types';

export type Lang = 'zh' | 'en';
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

export const ERROR_CODE_MESSAGES: Record<Mt5ErrorCode, string> = {
  bad_credentials: '账号、服务器或只读密码不正确',
  readonly_required: '请填「只读（投资者）密码」，不是交易密码',
  server_unreachable: '连不到这个服务器，检查服务器名',
  timeout: '连接超时，稍后再试',
  rate_limited: '尝试太频繁，请 10 分钟后再试',
  account_disabled: '该账户已被停用',
};

export const ERROR_CODE_MESSAGES_EN: Record<Mt5ErrorCode, string> = {
  bad_credentials: 'Account, server, or read-only password is incorrect',
  readonly_required: 'Please use the Read-Only (Investor) password, not the master trading password',
  server_unreachable: 'Cannot reach this server, please verify the server name',
  timeout: 'Connection timed out, please try again shortly',
  rate_limited: 'Too many attempts, please retry in 10 minutes',
  account_disabled: 'This account has been disabled',
};

export function getChineseErrorMessage(code?: string, fallback = '校验未通过，请检查输入信息'): string {
  if (!code) return fallback;
  if (code in ERROR_CODE_MESSAGES) {
    return ERROR_CODE_MESSAGES[code as Mt5ErrorCode];
  }
  return fallback;
}

export function getLocalizedErrorMessage(
  code?: string,
  lang: Lang = 'zh',
  fallbackZh = '校验未通过，请检查输入信息',
  fallbackEn = 'Verification failed, please check your input',
): string {
  if (!code) return lang === 'zh' ? fallbackZh : fallbackEn;
  if (code in ERROR_CODE_MESSAGES) {
    return lang === 'zh'
      ? ERROR_CODE_MESSAGES[code as Mt5ErrorCode]
      : ERROR_CODE_MESSAGES_EN[code as Mt5ErrorCode];
  }
  if (code === 'bad_request') {
    return lang === 'zh' ? '请完整填写账号、服务器与只读密码' : 'Please fill in account, server, and investor password';
  }
  if (code === 'unauthorized') {
    return lang === 'zh' ? '请先登录 KeepOne 会话' : 'Please sign in first';
  }
  return lang === 'zh' ? fallbackZh : fallbackEn;
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T & {retryAfterSec?: number}> {
  const controller = new AbortController();
  // Per docs/api-contract.md: upstream cold start 4-10s, frontend timeout 25s
  const timer = window.setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: 'include', // Uses kc_sso session cookie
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

export const authApi = {
  getSession(): Promise<SessionInfo> {
    return fetch('/api/auth/session', {credentials: 'include'})
      .then((r) => (r.ok ? r.json() : {authenticated: false, user: null}))
      .catch(() => ({authenticated: false, user: null}));
  },
  demoLogin(email = 'studio-demo@keepone.win'): Promise<{ok: boolean; email: string}> {
    return fetch('/api/auth/demo-login', {
      method: 'POST',
      credentials: 'include',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email}),
    }).then((r) => r.json());
  },
  logout(): Promise<{ok: boolean}> {
    return fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    }).then((r) => r.json());
  },
};

export const mt5Api = {
  testConnection(payload: {login: string; server: string; investor_password: string}) {
    return requestJson<Mt5TestResponse>(`${API_BASE}/test`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  bindAccount(payload: {login: string; server: string; investor_password: string}) {
    return requestJson<Mt5BindResponse>(`${API_BASE}/bind`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getBinding() {
    return requestJson<{ok?: boolean; binding: Mt5Binding | null; code?: string}>(`${API_BASE}/binding`, {
      method: 'GET',
    });
  },
  getState(forceProfile?: ForceProfile) {
    const query = forceProfile ? `?force_profile=${encodeURIComponent(forceProfile)}` : '';
    return requestJson<Mt5StateResponse & {ok?: boolean}>(`${API_BASE}/state${query}`, {
      method: 'GET',
    });
  },
  unbindAccount() {
    return requestJson<Mt5UnbindResponse>(`${API_BASE}/unbind`, {
      method: 'POST',
    });
  },
};

export const hermesApi = {
  route(payload: HermesRouteRequest) {
    return requestJson<HermesRouteResponse>(AI_ROUTE_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
