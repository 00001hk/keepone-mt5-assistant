import type {
  HermesRouteRequest,
  HermesRouteResponse,
  Mt5BindResponse,
  Mt5Binding,
  Mt5ErrorCode,
  Mt5StateResponse,
  Mt5TestResponse,
  Mt5UnbindResponse,
} from "./types";

// 本地联调改成 http://127.0.0.1:8787/api/mt5（见 mock/README.md）
const API_BASE = "https://keepone.win/api/mt5";
const AI_ROUTE_URL = "https://keepone.win/api/ai/hermes-route";

export const ERROR_CODE_MESSAGES: Record<Mt5ErrorCode, string> = {
  bad_credentials: "账号、服务器或只读密码不正确",
  readonly_required: "请填「只读（投资者）密码」，不是交易密码",
  server_unreachable: "连不到这个服务器，检查服务器名",
  timeout: "连接超时，稍后再试",
  rate_limited: "尝试太频繁，请 10 分钟后再试",
  account_disabled: "该账户已被停用",
};

export function getChineseErrorMessage(code?: string, fallback = "校验未通过，请检查输入信息"): string {
  if (!code) return fallback;
  if (code in ERROR_CODE_MESSAGES) {
    return ERROR_CODE_MESSAGES[code as Mt5ErrorCode];
  }
  return fallback;
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include", // Uses kc_sso session cookie
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

  if (res.status === 429) {
    return { ok: false, code: "rate_limited", error_code: "rate_limited" } as unknown as T;
  }
  if (res.status === 401 || res.status === 404 || res.status >= 500) {
    // 统一结构：{ok:false, code} 或 {error:{code}}
    const body = await res.json().catch(() => ({} as any));
    const code = body?.code || body?.error_code || body?.error?.code;
    return { ...body, ok: false, code, error_code: code } as unknown as T;
  }

  const data = (await res.json()) as T;
  return data;
}

export const mt5Api = {
  testConnection(payload: { login: string; server: string; investor_password: string }): Promise<Mt5TestResponse> {
    return requestJson<Mt5TestResponse>(`${API_BASE}/test`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  bindAccount(payload: { login: string; server: string; investor_password: string }): Promise<Mt5BindResponse> {
    return requestJson<Mt5BindResponse>(`${API_BASE}/bind`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getBinding(): Promise<{ binding: Mt5Binding | null }> {
    return requestJson<{ binding: Mt5Binding | null }>(`${API_BASE}/binding`, {
      method: "GET",
    });
  },

  getState(): Promise<Mt5StateResponse> {
    return requestJson<Mt5StateResponse>(`${API_BASE}/state`, {
      method: "GET",
    });
  },

  unbindAccount(): Promise<Mt5UnbindResponse> {
    return requestJson<Mt5UnbindResponse>(`${API_BASE}/unbind`, {
      method: "POST",
    });
  },
};

export const hermesApi = {
  route(payload: HermesRouteRequest): Promise<HermesRouteResponse> {
    return requestJson<HermesRouteResponse>(AI_ROUTE_URL, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
