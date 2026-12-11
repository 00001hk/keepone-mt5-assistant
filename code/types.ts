export type RiskLevel = "GREEN" | "PURPLE" | "RED";

export type AssistantVisualState =
  | "IDLE"
  | "SCANNING"
  | "TESTING_CONNECTION"
  | "CONNECTED"
  | "ALERT_HIGH_RISK";

export type Mt5ErrorCode =
  | "bad_credentials"
  | "readonly_required"
  | "server_unreachable"
  | "timeout"
  | "rate_limited"
  | "account_disabled"
  | "not_bound"
  | "no_credentials"
  | "unauthorized";

export interface Mt5AccountInfo {
  balance: number;
  equity: number;
  currency: string;
  leverage: number;
}

export interface Mt5Position {
  ticket: number | string;
  symbol: string;
  side: "buy" | "sell";
  lots: number;
  open: number;
  price?: number;
  profit: number;
  sl?: number;
  tp?: number;
}

export interface Mt5PositionsSummary {
  count: number;
  floating: number;
  list?: Mt5Position[];
}

export interface Mt5TestResponse {
  ok: boolean;
  rtt_ms?: number;
  account?: Mt5AccountInfo;
  positions?: Mt5PositionsSummary;
  /** 后端同时给 code 与 error_code（同值），任取其一 */
  code?: Mt5ErrorCode | string;
  error_code?: Mt5ErrorCode | string;
}

export interface Mt5Binding {
  login: string;
  server: string;
  kind?: string;
  permission: "readonly";
  bound_at: string;
}

export interface Mt5BindResponse {
  ok: boolean;
  binding?: Mt5Binding;
  /** 后端同时给 code 与 error_code（同值），任取其一 */
  code?: Mt5ErrorCode | string;
  error_code?: Mt5ErrorCode | string;
}

export interface Mt5StateResponse {
  equity: number;
  balance: number;
  floating: number;
  currency?: string;
  risk_score: number; // 0 - 100, calculated on server
  risk_level: RiskLevel; // GREEN <50, PURPLE 50-74, RED >=75
  stale: boolean;
  as_of: string;
  distance_to_drawdown_pct?: number;
  drawdown_pct?: number;
  positions?: Mt5PositionsSummary | null;
  code?: string;
  single_trade_sl_limit?: number;
  dynamic_tp_target?: number;
  offline_digest?: {
    days: number;
    red_alerts: number;
    max_floating_loss: number;
  } | null;
}

export interface Mt5UnbindResponse {
  ok: boolean;
  removed: string[];
}

export interface HermesRouteRequest {
  action: "OCR_BIND" | "CHAT" | "DAILY_REVIEW" | "SENTINEL_ADVICE";
  image_base64?: string;
  message?: string;
  context?: Record<string, unknown>;
}

export interface HermesRouteResponse {
  agent: "vision" | "sentinel" | "review";
  reply_text: string;
  rules_version: string;
  extracted_credentials?: {
    login?: string;
    server?: string;
    readonly_password?: string;
  };
  review_summary?: {
    trade_count: number;
    net_pnl: number;
    max_single_loss: number;
    avg_hold_minutes: number;
    over_held: boolean;
    emotional_flags: string[];
    tp_trail_count: number;
    tp_trail_note: string;
  };
}
