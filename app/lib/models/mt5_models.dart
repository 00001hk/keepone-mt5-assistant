enum RiskLevel {
  green,
  purple,
  red;

  static RiskLevel fromString(String? raw) {
    switch (raw?.toUpperCase()) {
      case 'RED':
        return RiskLevel.red;
      case 'PURPLE':
        return RiskLevel.purple;
      default:
        return RiskLevel.green;
    }
  }
}

enum AssistantVisualState {
  idle,
  scanning,
  testingConnection,
  connected,
  alertHighRisk,
}

enum QaPageState {
  normal,
  empty,
  loading,
  stale,
  error,
  loggedOut,
  locked,
  demo,
}

class SessionInfo {
  const SessionInfo({
    required this.authenticated,
    this.email,
    this.sessionType,
  });

  final bool authenticated;
  final String? email;
  final String? sessionType;

  factory SessionInfo.fromJson(Map<String, dynamic> json) {
    final userMap = json['user'] as Map<String, dynamic>?;
    return SessionInfo(
      authenticated: json['authenticated'] == true,
      email: userMap?['email']?.toString(),
      sessionType: userMap?['session']?.toString(),
    );
  }
}

class Mt5AccountInfo {
  const Mt5AccountInfo({
    required this.balance,
    required this.equity,
    required this.currency,
    required this.leverage,
    this.login,
    this.server,
  });

  final double balance;
  final double equity;
  final String currency;
  final int leverage;
  final String? login;
  final String? server;

  factory Mt5AccountInfo.fromJson(Map<String, dynamic> json) {
    return Mt5AccountInfo(
      balance: (json['balance'] as num?)?.toDouble() ?? 0.0,
      equity: (json['equity'] as num?)?.toDouble() ?? 0.0,
      currency: json['currency']?.toString() ?? 'USD',
      leverage: (json['leverage'] as num?)?.toInt() ?? 100,
      login: json['login']?.toString(),
      server: json['server']?.toString(),
    );
  }
}

class Mt5Position {
  const Mt5Position({
    required this.ticket,
    required this.symbol,
    required this.side,
    required this.lots,
    required this.openPrice,
    required this.profit,
    this.currentPrice,
    this.sl,
    this.tp,
  });

  final String ticket;
  final String symbol;
  final String side; // "buy" | "sell"
  final double lots;
  final double openPrice;
  final double? currentPrice;
  final double profit;
  final double? sl;
  final double? tp;

  factory Mt5Position.fromJson(Map<String, dynamic> json) {
    return Mt5Position(
      ticket: json['ticket']?.toString() ?? '',
      symbol: json['symbol']?.toString() ?? '',
      side: (json['side']?.toString() ?? 'buy').toLowerCase(),
      lots: (json['lots'] as num?)?.toDouble() ?? 0.0,
      openPrice: (json['open'] as num?)?.toDouble() ?? 0.0,
      currentPrice: (json['price'] as num?)?.toDouble(),
      profit: (json['profit'] as num?)?.toDouble() ?? 0.0,
      sl: (json['sl'] as num?)?.toDouble(),
      tp: (json['tp'] as num?)?.toDouble(),
    );
  }
}

class Mt5PositionsSummary {
  const Mt5PositionsSummary({
    required this.count,
    required this.floating,
    this.list,
  });

  final int count;
  final double floating;
  final List<Mt5Position>? list;

  factory Mt5PositionsSummary.fromJson(Map<String, dynamic> json) {
    final rawList = json['list'] as List<dynamic>?;
    return Mt5PositionsSummary(
      count: (json['count'] as num?)?.toInt() ?? 0,
      floating: (json['floating'] as num?)?.toDouble() ?? 0.0,
      list: rawList
          ?.whereType<Map<String, dynamic>>()
          .map(Mt5Position.fromJson)
          .toList(),
    );
  }
}

class Mt5Binding {
  const Mt5Binding({
    required this.login,
    required this.server,
    required this.permission,
    required this.boundAt,
    this.kind,
    this.balance,
    this.equity,
    this.currency,
  });

  final String login;
  final String server;
  final String permission;
  final String boundAt;
  final String? kind;
  final double? balance;
  final double? equity;
  final String? currency;

  factory Mt5Binding.fromJson(Map<String, dynamic> json) {
    return Mt5Binding(
      login: json['login']?.toString() ?? '',
      server: json['server']?.toString() ?? '',
      permission: json['permission']?.toString() ?? 'readonly',
      boundAt: json['bound_at']?.toString() ?? '',
      kind: json['kind']?.toString(),
      balance: (json['balance'] as num?)?.toDouble(),
      equity: (json['equity'] as num?)?.toDouble(),
      currency: json['currency']?.toString(),
    );
  }
}

class Mt5OfflineDigest {
  const Mt5OfflineDigest({
    required this.days,
    required this.redAlerts,
    required this.maxFloatingLoss,
  });

  final int days;
  final int redAlerts;
  final double maxFloatingLoss;

  factory Mt5OfflineDigest.fromJson(Map<String, dynamic> json) {
    return Mt5OfflineDigest(
      days: (json['days'] as num?)?.toInt() ?? 7,
      redAlerts: (json['red_alerts'] as num?)?.toInt() ?? 0,
      maxFloatingLoss: (json['max_floating_loss'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

class Mt5TestResponse {
  const Mt5TestResponse({
    required this.ok,
    this.rttMs,
    this.account,
    this.positions,
    this.code,
    this.retryAfterSec,
  });

  final bool ok;
  final int? rttMs;
  final Mt5AccountInfo? account;
  final Mt5PositionsSummary? positions;
  final String? code;
  final int? retryAfterSec;

  factory Mt5TestResponse.fromJson(Map<String, dynamic> json, {int? retryAfterSec}) {
    return Mt5TestResponse(
      ok: json['ok'] == true,
      rttMs: (json['rtt_ms'] as num?)?.toInt(),
      account: json['account'] is Map<String, dynamic>
          ? Mt5AccountInfo.fromJson(json['account'] as Map<String, dynamic>)
          : null,
      positions: json['positions'] is Map<String, dynamic>
          ? Mt5PositionsSummary.fromJson(json['positions'] as Map<String, dynamic>)
          : null,
      code: (json['code'] ?? json['error_code'])?.toString(),
      retryAfterSec: retryAfterSec,
    );
  }
}

class Mt5BindResponse {
  const Mt5BindResponse({
    required this.ok,
    this.binding,
    this.code,
    this.retryAfterSec,
  });

  final bool ok;
  final Mt5Binding? binding;
  final String? code;
  final int? retryAfterSec;

  factory Mt5BindResponse.fromJson(Map<String, dynamic> json, {int? retryAfterSec}) {
    return Mt5BindResponse(
      ok: json['ok'] == true,
      binding: json['binding'] is Map<String, dynamic>
          ? Mt5Binding.fromJson(json['binding'] as Map<String, dynamic>)
          : null,
      code: (json['code'] ?? json['error_code'])?.toString(),
      retryAfterSec: retryAfterSec,
    );
  }
}

class Mt5StateResponse {
  const Mt5StateResponse({
    required this.equity,
    required this.balance,
    required this.floating,
    required this.currency,
    required this.riskScore,
    required this.riskLevel,
    required this.stale,
    required this.asOf,
    this.distanceToDrawdownPct,
    this.drawdownPct,
    this.positions,
    this.code,
    this.singleTradeSlLimit,
    this.dynamicTpTarget,
    this.offlineDigest,
  });

  final double equity;
  final double balance;
  final double floating;
  final String currency;
  final int riskScore;
  final RiskLevel riskLevel;
  final bool stale;
  final String asOf;
  final double? distanceToDrawdownPct;
  final double? drawdownPct;
  final Mt5PositionsSummary? positions;
  final String? code;
  final double? singleTradeSlLimit;
  final double? dynamicTpTarget;
  final Mt5OfflineDigest? offlineDigest;

  Mt5StateResponse copyWith({
    bool? stale,
    Mt5PositionsSummary? positions,
    bool clearPositions = false,
  }) {
    return Mt5StateResponse(
      equity: equity,
      balance: balance,
      floating: floating,
      currency: currency,
      riskScore: riskScore,
      riskLevel: riskLevel,
      stale: stale ?? this.stale,
      asOf: asOf,
      distanceToDrawdownPct: distanceToDrawdownPct,
      drawdownPct: drawdownPct,
      positions: clearPositions ? null : (positions ?? this.positions),
      code: code,
      singleTradeSlLimit: singleTradeSlLimit,
      dynamicTpTarget: dynamicTpTarget,
      offlineDigest: offlineDigest,
    );
  }

  factory Mt5StateResponse.fromJson(Map<String, dynamic> json) {
    return Mt5StateResponse(
      equity: (json['equity'] as num?)?.toDouble() ?? 0.0,
      balance: (json['balance'] as num?)?.toDouble() ?? 0.0,
      floating: (json['floating'] as num?)?.toDouble() ?? 0.0,
      currency: json['currency']?.toString() ?? 'USD',
      riskScore: (json['risk_score'] as num?)?.toInt() ?? 0,
      riskLevel: RiskLevel.fromString(json['risk_level']?.toString()),
      stale: json['stale'] == true,
      asOf: json['as_of']?.toString() ?? '',
      distanceToDrawdownPct: (json['distance_to_drawdown_pct'] as num?)?.toDouble(),
      drawdownPct: (json['drawdown_pct'] as num?)?.toDouble(),
      positions: json['positions'] is Map<String, dynamic>
          ? Mt5PositionsSummary.fromJson(json['positions'] as Map<String, dynamic>)
          : null,
      code: (json['code'] ?? json['error_code'])?.toString(),
      singleTradeSlLimit: (json['single_trade_sl_limit'] as num?)?.toDouble(),
      dynamicTpTarget: (json['dynamic_tp_target'] as num?)?.toDouble(),
      offlineDigest: json['offline_digest'] is Map<String, dynamic>
          ? Mt5OfflineDigest.fromJson(json['offline_digest'] as Map<String, dynamic>)
          : null,
    );
  }
}

class ReviewSummary {
  const ReviewSummary({
    required this.tradeCount,
    required this.netPnl,
    required this.maxSingleLoss,
    required this.avgHoldMinutes,
    required this.overHeld,
    required this.emotionalFlags,
    required this.tpTrailCount,
    required this.tpTrailNote,
    this.sparklinePoints,
  });

  final int tradeCount;
  final double netPnl;
  final double maxSingleLoss;
  final int avgHoldMinutes;
  final bool overHeld;
  final List<String> emotionalFlags;
  final int tpTrailCount;
  final String tpTrailNote;
  final List<double?>? sparklinePoints;

  factory ReviewSummary.fromJson(Map<String, dynamic> json) {
    final rawFlags = json['emotional_flags'] as List<dynamic>? ?? const [];
    final rawSpark = json['sparkline_points'] as List<dynamic>?;
    return ReviewSummary(
      tradeCount: (json['trade_count'] as num?)?.toInt() ?? 0,
      netPnl: (json['net_pnl'] as num?)?.toDouble() ?? 0.0,
      maxSingleLoss: (json['max_single_loss'] as num?)?.toDouble() ?? 0.0,
      avgHoldMinutes: (json['avg_hold_minutes'] as num?)?.toInt() ?? 0,
      overHeld: json['over_held'] == true,
      emotionalFlags: rawFlags.map((e) => e.toString()).toList(),
      tpTrailCount: (json['tp_trail_count'] as num?)?.toInt() ?? 0,
      tpTrailNote: json['tp_trail_note']?.toString() ?? '',
      sparklinePoints: rawSpark?.map((e) => (e as num?)?.toDouble()).toList(),
    );
  }
}

class HermesRouteResponse {
  const HermesRouteResponse({
    required this.ok,
    required this.demo,
    required this.agent,
    required this.replyText,
    required this.rulesVersion,
    this.reviewSummary,
    this.hasExtractedCredentials = false,
  });

  final bool ok;
  final bool demo;
  final String agent;
  final String replyText;
  final String rulesVersion;
  final ReviewSummary? reviewSummary;
  final bool hasExtractedCredentials;

  factory HermesRouteResponse.fromJson(Map<String, dynamic> json) {
    return HermesRouteResponse(
      ok: json['ok'] != false,
      demo: json['demo'] != false,
      agent: json['agent']?.toString() ?? 'sentinel',
      replyText: json['reply_text']?.toString() ?? '',
      rulesVersion: json['rules_version']?.toString() ?? '',
      reviewSummary: json['review_summary'] is Map<String, dynamic>
          ? ReviewSummary.fromJson(json['review_summary'] as Map<String, dynamic>)
          : null,
      hasExtractedCredentials: json['extracted_credentials'] != null,
    );
  }
}
