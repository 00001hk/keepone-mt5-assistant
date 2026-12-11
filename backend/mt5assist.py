"""MT5 assistant (App) — 只读联通校验 + 绑定。

产品口径写死：只提醒 · 不下单 · 不托管资金。本模块不包含任何下单/改单调用。

上游是 B 侧的校验器（独立 wine 进程连 MT5）：
    POST https://agent.00001.hk/api/mt5/test   header X-Api-Token
B 的应答已满足 App 契约：
    {"ok": true, "rtt_ms": 1685, "server_time": "...",
     "account": {"login","server","currency","balance","equity","leverage"},
     "positions": {"count", "floating"}}
    失败: {"ok": false, "code": bad_credentials|readonly_required|
           server_unreachable|timeout|rate_limited|account_disabled}

A 侧职责：
  * 加一把自己的限流（10 次 / 10 分钟 / 用户+账号），把 B 的密码从浏览器链路里隔离出去；
  * 绑定落 `mt5_account`（一 email 一账号，permission=readonly），密码只写 600 文件；
  * 对外只暴露 /api/mt5/test|bind|binding|state|unbind。
"""

from __future__ import annotations

import logging
import os
import time
from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from sqlalchemy import select

from .models import Mt5Account, utcnow

log = logging.getLogger(__name__)

router = APIRouter(prefix="/api/mt5")

UPSTREAM_URL = os.environ.get("MT5_ASSIST_URL", "https://agent.00001.hk/api/mt5/test")
UPSTREAM_TOKEN = os.environ.get("MT5_ASSIST_TOKEN", "")  # 只从环境读，仓库里不留 token
UPSTREAM_TIMEOUT = float(os.environ.get("MT5_ASSIST_TIMEOUT", "25"))

RATE_MAX = 10
RATE_WINDOW = 600.0
STATE_FRESH_S = 90.0

# 哨兵阈值（服务端算，前端只显示；可用环境变量覆盖，老板/Studio 不用改代码）
SL_LIMIT_USD = float(os.environ.get("MT5_SL_LIMIT_USD", "80"))
TP_TARGET_USD = float(os.environ.get("MT5_TP_TARGET_USD", "60"))
TP_GIVEBACK = float(os.environ.get("MT5_TP_GIVEBACK", "0.30"))
DD_LIMIT_PCT = float(os.environ.get("MT5_DD_LIMIT_PCT", "8"))  # 8% 回撤红线


# in-process；单 worker 部署足够，重启即清空（不落库，避免带账号的隐私数据留痕）
_HITS: dict[str, list[float]] = {}


_STATUS = {"rate_limited": 429, "timeout": 504, "not_bound": 404,
           "bad_request": 400, "no_credentials": 409}


def _status_for(code: str, default: int = 502) -> int:
    return _STATUS.get(code, default)


def _err(code: str, status: int = 400, **extra: Any) -> JSONResponse:
    body = {"ok": False, "code": code, "error_code": code}
    body.update({k: v for k, v in extra.items() if v is not None})
    return JSONResponse(body, status_code=status)


def _rate_ok(key: str) -> bool:
    now = time.monotonic()
    hits = [t for t in _HITS.get(key, []) if now - t < RATE_WINDOW]
    if len(hits) >= RATE_MAX:
        _HITS[key] = hits
        return False
    hits.append(now)
    _HITS[key] = hits
    return True


def _ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for") or ""
    return (fwd.split(",")[0].strip() or request.headers.get("x-real-ip")
            or (request.client.host if request.client else ""))


async def _email(request: Request) -> str:
    from .sso import require_user_or_sso

    return await require_user_or_sso(request)


def _age_seconds(stamp: datetime | None) -> float:
    """SQLite 存的是 naive UTC，Postgres 是 aware；统一成「多少秒前」。"""
    if stamp is None:
        return 1e9
    if stamp.tzinfo is None:
        stamp = stamp.replace(tzinfo=timezone.utc)
    return (datetime.now(timezone.utc) - stamp).total_seconds()


def _payload(body: dict[str, Any]) -> tuple[str, str, str]:
    login = str(body.get("login") or "").strip()
    server = str(body.get("server") or "").strip()
    pwd = str(body.get("investor_password") or body.get("password") or "").strip()
    return login, server, pwd


def _norm(data: Any, wall_ms: int, status: int) -> dict[str, Any]:
    """把上游应答收敛成 App 契约；非 JSON / 5xx 给机器可读 code。"""
    if not isinstance(data, dict):
        return {"ok": False, "code": "server_unreachable"}
    if not data.get("ok"):
        code = str(data.get("code") or data.get("error") or "").strip() or "bad_credentials"
        if code not in {
            "bad_credentials", "readonly_required", "server_unreachable",
            "timeout", "rate_limited", "account_disabled",
        }:
            code = "server_unreachable" if status >= 500 else "bad_credentials"
        return {"ok": False, "code": code, "error_code": code}
    acc = data.get("account") if isinstance(data.get("account"), dict) else {}
    pos = data.get("positions") if isinstance(data.get("positions"), dict) else {}
    return {
        "ok": True,
        "rtt_ms": int(data.get("rtt_ms") or wall_ms),
        "server_time": data.get("server_time") or "",
        "account": {
            "login": str(acc.get("login") or ""),
            "server": str(acc.get("server") or ""),
            "currency": str(acc.get("currency") or ""),
            "balance": acc.get("balance"),
            "equity": acc.get("equity"),
            "leverage": acc.get("leverage"),
        },
        "positions": {"count": int(pos.get("count") or 0),
                      "floating": pos.get("floating") or 0},
    }


async def _upstream(login: str, server: str, password: str) -> dict[str, Any]:
    started = time.monotonic()
    try:
        timeout = httpx.Timeout(UPSTREAM_TIMEOUT, connect=10.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            r = await client.post(
                UPSTREAM_URL,
                json={"login": login, "server": server, "investor_password": password},
                headers={"X-Api-Token": UPSTREAM_TOKEN,
                         "User-Agent": "keepone-mt5-assist/1.0"},
            )
        wall = int((time.monotonic() - started) * 1000)
        try:
            data = r.json()
        except ValueError:
            data = {"ok": False, "code": "server_unreachable" if r.status_code >= 500 else "timeout"}
        return _norm(data, wall, r.status_code)
    except httpx.TimeoutException:
        return {"ok": False, "code": "timeout"}
    except Exception as exc:  # noqa: BLE001 - 上游/网络异常统一成机器可读 code
        log.warning("mt5 upstream failed: %s", type(exc).__name__)
        return {"ok": False, "code": "server_unreachable"}


def _risk(balance: float | None, equity: float | None, floating: float | None) -> dict[str, Any]:
    """服务端算风险分：单笔止损压力 与 账户回撤 取更紧的那个，映射到 0–100。

    口径（对外文档同款）：
      loss_ratio = max(0, -floating) / SL_LIMIT_USD
      dd_ratio   = max(0, (balance - equity)) / balance / (DD_LIMIT_PCT/100)
      score      = min(1, max(loss_ratio, dd_ratio)) * 100
    绿 <50 / 紫 50–74 / 红 >=75（与界面三色一致）。
    """
    bal = float(balance or 0) or 0.0
    eq = float(equity if equity is not None else bal) or bal
    fl = float(floating or 0)
    loss_ratio = max(0.0, -fl) / SL_LIMIT_USD if SL_LIMIT_USD > 0 else 0.0
    dd_pct = (max(0.0, bal - eq) / bal * 100) if bal > 0 else 0.0
    dd_ratio = (dd_pct / DD_LIMIT_PCT) if DD_LIMIT_PCT > 0 else 0.0
    score = int(round(min(1.0, max(loss_ratio, dd_ratio)) * 100))
    level = "RED" if score >= 75 else ("PURPLE" if score >= 50 else "GREEN")
    return {
        "risk_score": score,
        "risk_level": level,
        "distance_to_drawdown_pct": round(max(0.0, DD_LIMIT_PCT - dd_pct), 2),
        "single_trade_sl_limit": SL_LIMIT_USD,
        "dynamic_tp_target": TP_TARGET_USD,
        "drawdown_pct": round(dd_pct, 2),
    }


def _public(row: Mt5Account | None) -> dict[str, Any] | None:
    if row is None:
        return None
    return {
        "login": str(row.mt5_login),
        "server": row.mt5_server or "",
        "kind": row.kind,
        "permission": row.permission,
        "bound_at": row.last_test_at.isoformat() if row.last_test_at else None,
        "balance": float(row.last_balance) if row.last_balance is not None else None,
        "equity": float(row.last_equity) if row.last_equity is not None else None,
        "currency": getattr(row, "last_currency", "") or "",
    }


async def _binding_row(session, email: str) -> Mt5Account | None:
    rows = (await session.execute(
        select(Mt5Account).where(Mt5Account.user_email == email.lower())
        .order_by(Mt5Account.id.desc()).limit(1)
    )).scalars().all()
    return rows[0] if rows else None


# --- 接口 -------------------------------------------------------------------


@router.post("/test")
async def mt5_test(request: Request):
    """联通校验：一条请求换一个「能不能连、余额多少、几笔持仓」。"""
    email = await _email(request)
    try:
        body = await request.json()
    except Exception:  # noqa: BLE001
        return _err("bad_request", 400)
    login, server, pwd = _payload(body if isinstance(body, dict) else {})
    if not login or not server or not pwd:
        return _err("bad_request", 400, hint="login/server/investor_password 都要填")
    if not _rate_ok(f"{email}|{login}") or not _rate_ok(f"ip|{_ip(request)}|{login}"):
        return _err("rate_limited", 429)
    result = await _upstream(login, server, pwd)
    if not result.get("ok"):
        code = result["code"]
        status = 401 if code in ("bad_credentials", "readonly_required",
                                 "account_disabled") else _status_for(code)
        headers = {"Retry-After": str(int(RATE_WINDOW))} if code == "rate_limited" else None
        return JSONResponse(result, status_code=status, headers=headers)
    return result


@router.post("/bind")
async def mt5_bind(request: Request):
    """先真连一次（失败不允许绑），再把只读账号落到 mt5_account。"""
    from . import mt5accounts as legacy

    email = await _email(request)
    try:
        body = await request.json()
    except Exception:  # noqa: BLE001
        return _err("bad_request", 400)
    login, server, pwd = _payload(body if isinstance(body, dict) else {})
    if not login.isdigit() or not server or not pwd:
        return _err("bad_request", 400, hint="login 必须是数字账号")
    if not _rate_ok(f"{email}|{login}"):
        return _err("rate_limited", 429)

    result = await _upstream(login, server, pwd)
    if not result.get("ok"):
        code = result["code"]
        status = 401 if code in ("bad_credentials", "readonly_required",
                                 "account_disabled") else _status_for(code)
        headers = {"Retry-After": str(int(RATE_WINDOW))} if code == "rate_limited" else None
        return JSONResponse(result, status_code=status, headers=headers)

    acc = result["account"]
    kind = "demo" if "demo" in server.lower() or "demo" in (acc.get("server") or "").lower() else "live"
    now = utcnow()
    async with request.app.state.db.session_factory() as session:
        row = (await session.execute(
            select(Mt5Account).where(
                Mt5Account.user_email == email.lower(),
                Mt5Account.mt5_login == int(login),
            )
        )).scalars().first()
        if row is None:
            row = Mt5Account(user_email=email.lower(), mt5_login=int(login))
            session.add(row)
        row.mt5_server = server
        row.kind = kind
        row.permission = "readonly"
        row.status = "active"
        row.password_set = True
        row.last_test_at = now
        row.last_test_ok = True
        row.last_test_ms = int(result.get("rtt_ms") or 0)
        row.last_balance = acc.get("balance")
        row.last_equity = acc.get("equity")
        if hasattr(row, "last_currency"):
            row.last_currency = acc.get("currency") or ""
        await session.commit()
        legacy._write_password(request.app.state.settings, email, int(login), pwd)
        saved = _public(row)

    return {"ok": True, "binding": saved, "account": acc, "positions": result["positions"]}


@router.get("/binding")
async def mt5_binding(request: Request):
    email = await _email(request)
    async with request.app.state.db.session_factory() as session:
        row = await _binding_row(session, email)
        return {"ok": True, "binding": _public(row)}


@router.get("/state")
async def mt5_state(request: Request):
    """绑定后的权益/持仓概览。90s 内直接用上次结果，不重复打上游。"""
    from . import mt5accounts as legacy

    email = await _email(request)
    async with request.app.state.db.session_factory() as session:
        row = await _binding_row(session, email)
        if row is None:
            return _err("not_bound", 404)
        fresh = _age_seconds(row.last_test_at) < STATE_FRESH_S
        base = {
            "ok": True,
            "login": str(row.mt5_login),
            "server": row.mt5_server or "",
            "currency": getattr(row, "last_currency", "") or "",
            "balance": float(row.last_balance) if row.last_balance is not None else None,
            "equity": float(row.last_equity) if row.last_equity is not None else None,
            "as_of": row.last_test_at.isoformat() if row.last_test_at else None,
        }
        if fresh:
            return {**base,
                    **_risk(row.last_balance, row.last_equity, None),
                    "stale": False, "positions": None}

        pwd = legacy._read_password(request.app.state.settings, email, int(row.mt5_login))
        if not pwd:
            return {**base, **_risk(row.last_balance, row.last_equity, None),
                    "stale": True, "positions": None, "code": "no_credentials"}

        result = await _upstream(str(row.mt5_login), row.mt5_server or "", pwd)
        if not result.get("ok"):
            return {**base, **_risk(row.last_balance, row.last_equity, None),
                    "stale": True, "positions": None, "code": result.get("code")}
        acc = result["account"]
        row.last_test_at = utcnow()
        row.last_test_ok = True
        row.last_balance = acc.get("balance")
        row.last_equity = acc.get("equity")
        if hasattr(row, "last_currency"):
            row.last_currency = acc.get("currency") or ""
        await session.commit()
        floating = (result.get("positions") or {}).get("floating")
        return {
            "ok": True,
            "stale": False,
            "login": str(row.mt5_login),
            "server": row.mt5_server or "",
            "currency": acc.get("currency") or "",
            "balance": acc.get("balance"),
            "equity": acc.get("equity"),
            "floating": floating or 0,
            "as_of": row.last_test_at.isoformat(),
            "positions": result["positions"],
            **_risk(acc.get("balance"), acc.get("equity"), floating),
        }


@router.post("/unbind")
async def mt5_unbind(request: Request):
    from . import mt5accounts as legacy

    email = await _email(request)
    async with request.app.state.db.session_factory() as session:
        rows = (await session.execute(
            select(Mt5Account).where(Mt5Account.user_email == email.lower())
        )).scalars().all()
        logins = [int(r.mt5_login) for r in rows]
        for r in rows:
            await session.delete(r)
        await session.commit()
    for login in logins:
        legacy._drop_password(request.app.state.settings, email, login)
    return {"ok": True, "removed": logins}

# --- 多 Hermes 路由（演示版） -------------------------------------------------
# 前端（Google Studio 方案）会调 /api/ai/hermes-route：识图填表 / 对话 / 复盘。
# 真实的多 Hermes 编排还没接（需要模型额度与视觉通道），这里先给结构化演示应答，
# 明确带 `demo: true` 与 rules_version=demo-*，前端可以照此联调，不得当成真实分析。

ai_router = APIRouter(prefix="/api/ai")


@ai_router.post("/hermes-route")
async def hermes_route(request: Request):
    email = await _email(request)
    try:
        body = await request.json()
    except Exception:  # noqa: BLE001
        return _err("bad_request", 400)
    body = body if isinstance(body, dict) else {}
    action = str(body.get("action") or "CHAT").upper()
    base = {"ok": True, "demo": True, "rules_version": "demo-2026-12-11",
            "user": email}

    if action == "OCR_BIND":
        return {**base, "agent": "vision", "extracted_credentials": None,
                "reply_text": "识图填表还没接（演示）：请手动填账号、服务器和只读密码，"
                              "先用「测试联通」验证，成功后再确认绑定。"}

    if action == "DAILY_REVIEW":
        return {**base, "agent": "review",
                "reply_text": "演示数据：今日 4 笔、净盈亏 −$128.50；其中 1 笔是无计划加仓（情绪单），"
                              "黄金多单止盈上移过 2 次。真实复盘等持仓明细接口接通后替换。",
                "review_summary": {
                    "trade_count": 4, "net_pnl": -128.50, "max_single_loss": -96.20,
                    "avg_hold_minutes": 73, "over_held": True,
                    "emotional_flags": ["无计划加仓", "止损被手动撤掉"],
                    "tp_trail_count": 2, "tp_trail_note": "第 2 笔止盈上移 2 次后被打回原线",
                }}

    if action == "SENTINEL_ADVICE":
        return {**base, "agent": "sentinel",
                "reply_text": "演示：单笔止损线 −$80 偏紧，按你现在的 0.10 手黄金，"
                              "价格逆向 8 美元就到线；建议把仓位降到 0.05 手或把线放到 −$120。"}

    return {**base, "agent": "sentinel",
            "reply_text": "我是 KeepOne 风险助理：只看你绑定的 MT5 账户，提醒风险和每天复盘，"
                          "不下单、不托管资金。想让我做什么？（本例为演示应答）"}
