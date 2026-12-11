#!/usr/bin/env python3
"""KeepOne · MT5 Assistant —— 本地 mock 后端（零依赖，纯标准库）。

和真服务同路径、同字段、同错误码，数据是假的可预测值，供前端（Google Studio）
在没有登录态的情况下把界面跑通。真服务见 README 的「连真服务」。

    python3 mock/server.py [--port 8787]
"""

from __future__ import annotations

import argparse
import json
import random
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

RATE_MAX = 10
RATE_WINDOW = 600
STATE_FRESH = 90

_lock = threading.Lock()
_hits: dict[str, list[float]] = {}
_state: dict[str, dict] = {}  # cookie -> binding dict

DEMO_BALANCE = 97803.04
DEMO_LOGIN = "1515448353"
DEMO_SERVER = "FTMO-Demo"


def _risk(balance: float, equity: float, floating: float) -> dict:
    sl, tp, dd_limit = 80.0, 60.0, 8.0
    loss_ratio = max(0.0, -floating) / sl
    dd_pct = (max(0.0, balance - equity) / balance * 100) if balance else 0.0
    dd_ratio = dd_pct / dd_limit
    score = int(round(min(1.0, max(loss_ratio, dd_ratio)) * 100))
    return {
        "risk_score": score,
        "risk_level": "RED" if score >= 75 else ("PURPLE" if score >= 50 else "GREEN"),
        "distance_to_drawdown_pct": round(max(0.0, dd_limit - dd_pct), 2),
        "single_trade_sl_limit": sl,
        "dynamic_tp_target": tp,
        "drawdown_pct": round(dd_pct, 2),
    }


def _auth(headers) -> bool:
    cookie = headers.get("Cookie", "") or ""
    if "kc_sso=" in cookie:
        return True
    return bool(headers.get("X-KC-SSO"))


def _rate(login: str) -> bool:
    now = time.monotonic()
    with _lock:
        hits = [t for t in _hits.get(login, []) if now - t < RATE_WINDOW]
        if len(hits) >= RATE_MAX:
            _hits[login] = hits
            return False
        hits.append(now)
        _hits[login] = hits
        return True


def _validate(body: dict) -> tuple[dict, int]:
    login = str(body.get("login") or "").strip()
    server = str(body.get("server") or "").strip()
    pwd = str(body.get("investor_password") or body.get("password") or "").strip()
    if not login or not server or not pwd:
        return {"ok": False, "code": "bad_request", "error_code": "bad_request"}, 400
    if not _rate(login):
        return {"ok": False, "code": "rate_limited", "error_code": "rate_limited"}, 429
    if "bad" in server.lower():
        return {"ok": False, "code": "server_unreachable", "error_code": "server_unreachable"}, 502
    if "master" in pwd.lower():
        return {"ok": False, "code": "readonly_required", "error_code": "readonly_required"}, 401
    if pwd == "wrong" or login != DEMO_LOGIN:
        return {"ok": False, "code": "bad_credentials", "error_code": "bad_credentials"}, 401
    rtt = random.randint(1800, 9000)
    return {
        "ok": True,
        "rtt_ms": rtt,
        "server_time": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "account": {"login": login, "server": server, "currency": "USD",
                    "balance": DEMO_BALANCE, "equity": DEMO_BALANCE, "leverage": 100},
        "positions": {"count": 0, "floating": 0},
    }, 200


POSITIONS_SAMPLE = [
    {"ticket": 139027441, "symbol": "XAUUSD", "side": "buy", "lots": 0.10,
     "open": 3412.50, "price": 3418.90, "profit": 64.00, "sl": 3404.20, "tp": 3424.00},
    {"ticket": 139027688, "symbol": "US100", "side": "sell", "lots": 0.02,
     "open": 21480.0, "price": 21502.5, "profit": -22.50, "sl": 21560.0, "tp": 21340.0},
]


def _profile(force: str | None, base: dict) -> dict:
    """mock 专用：直接造绿/紫/红三种状态。"""
    if force == "red":
        float_pnl = -72.0
    elif force == "purple":
        float_pnl = -44.0
    else:
        float_pnl = 12.0
    bal = DEMO_BALANCE
    eq = bal + float_pnl
    return {**base, "floating": float_pnl,
            "equity": round(eq, 2),
            "positions": {"count": 2, "floating": float_pnl, "list": POSITIONS_SAMPLE},
            **_risk(bal, eq, float_pnl)}


class Handler(BaseHTTPRequestHandler):
    server_version = "kc-mt5-mock/1.0"

    def log_message(self, format, *args):  # 安静点
        pass

    # --- helpers ---
    def _json(self, payload, status=200, extra_headers=None):
        raw = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Credentials", "true")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-KC-SSO")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(raw)

    def _unauthorized(self):
        self._json({"error": {"message": "not signed in", "type": "invalid_request_error",
                              "code": "unauthorized"}}, 401)

    def _body(self) -> dict:
        length = int(self.headers.get("Content-Length") or 0)
        if not length:
            return {}
        try:
            data = json.loads(self.rfile.read(length) or b"{}")
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def _cookie(self) -> str:
        raw = self.headers.get("Cookie", "") or ""
        for part in raw.split(";"):
            k, _, v = part.strip().partition("=")
            if k == "kc_sso":
                return v or "anon"
        return "anon"

    def do_OPTIONS(self):
        self._json({}, 204)

    def do_GET(self):
        path, _, query = self.path.partition("?")
        if not _auth(self.headers):
            return self._unauthorized()
        binding = _state.get(self._cookie())
        if path == "/api/auth/session":
            if not _auth(self.headers):
                return self._json({"authenticated": False, "user": None})
            return self._json({"authenticated": True,
                               "user": {"email": "studio-demo@keepone.win", "session": "mock-kc_sso"}})
        if path == "/api/mt5/binding":
            return self._json({"ok": True, "binding": binding})
        if path == "/api/mt5/state":
            if not binding:
                return self._json({"ok": False, "code": "not_bound", "error_code": "not_bound"}, 404)
            force = None
            detail = False
            for kv in query.split("&"):
                k, _, v = kv.partition("=")
                if k == "force_profile":
                    force = v
                if k in ("detail", "detail=1") and v in ("1", "true", ""):
                    detail = True
            base = {
                "ok": True, "stale": False, "login": binding["login"],
                "server": binding["server"], "currency": "USD", "balance": DEMO_BALANCE,
                "as_of": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            if force or detail:
                return self._json(_profile(force, base))
            # 缓存窗口内：只给汇总，不给逐笔（与真服务一致）
            return self._json({**base, "equity": DEMO_BALANCE, "floating": 0,
                               "positions": None,
                               **_risk(DEMO_BALANCE, DEMO_BALANCE, 0)})
        return self._json({"detail": "not found"}, 404)

    def do_POST(self):
        path = self.path.partition("?")[0]
        body = self._body()
        # 登录相关不需要登录态（仅 mock）
        if path == "/api/auth/demo-login":
            email = str(body.get("email") or "studio-demo@keepone.win")
            return self._json({"ok": True, "email": email}, 200,
                              {"Set-Cookie": "kc_sso=mock-demo; Path=/; SameSite=Lax"})
        if path == "/api/auth/logout":
            return self._json({"ok": True})
        if not _auth(self.headers):
            return self._unauthorized()

        if path == "/api/mt5/test":
            payload, status = _validate(body)
            headers = {"Retry-After": str(RATE_WINDOW)} if status == 429 else None
            return self._json(payload, status, headers)

        if path == "/api/mt5/bind":
            payload, status = _validate(body)
            if not payload.get("ok"):
                return self._json(payload, status)
            binding = {
                "login": str(body.get("login")).strip(),
                "server": str(body.get("server")).strip(),
                "kind": "demo" if "demo" in str(body.get("server")).lower() else "live",
                "permission": "readonly",
                "bound_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "balance": DEMO_BALANCE, "equity": DEMO_BALANCE, "currency": "USD",
            }
            _state[self._cookie()] = binding
            return self._json({"ok": True, "binding": binding,
                               "account": payload["account"], "positions": {**payload["positions"], "list": []}})

        if path == "/api/mt5/unbind":
            old = _state.pop(self._cookie(), None)
            return self._json({"ok": True, "removed": [old["login"]] if old else []})

        if path == "/api/ai/hermes-route":
            action = str(body.get("action") or "CHAT").upper()
            base = {"ok": True, "demo": True, "rules_version": "mock-2026-12-11"}
            if action == "DAILY_REVIEW":
                return self._json({**base, "agent": "review",
                                   "reply_text": "演示：今日 4 笔、净盈亏 −$128.50，其中 1 笔情绪单。",
                                   "review_summary": {"trade_count": 4, "net_pnl": -128.5,
                                                      "max_single_loss": -96.2, "avg_hold_minutes": 73,
                                                      "over_held": True,
                                                      "emotional_flags": ["无计划加仓", "止损被手动撤掉"],
                                                      "tp_trail_count": 2,
                                                      "tp_trail_note": "第 2 笔止盈上移 2 次后被打回原线"}})
            if action == "SENTINEL_ADVICE":
                return self._json({**base, "agent": "sentinel",
                                   "reply_text": "演示：单笔 −$80 偏紧，0.10 手黄金逆向 8 美元就到线。"})
            if action == "OCR_BIND":
                return self._json({**base, "agent": "vision", "extracted_credentials": None,
                                   "reply_text": "演示：识图还没接，请手动填。"})
            return self._json({**base, "agent": "sentinel",
                               "reply_text": "我是 KeepOne 风险助理：只看不下单。想让我做什么？（演示应答）"})

        return self._json({"detail": "not found"}, 404)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8787)
    ap.add_argument("--host", default="0.0.0.0")
    args = ap.parse_args()
    srv = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"mock MT5 assistant on http://{args.host}:{args.port}")
    print("demo login 1515448353 / FTMO-Demo, investor_password 任意（'wrong' 触发错密码）")
    srv.serve_forever()


if __name__ == "__main__":
    main()
