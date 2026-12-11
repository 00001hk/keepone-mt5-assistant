import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:keepone_mt5_assist/l10n/kc_strings.dart';
import 'package:keepone_mt5_assist/models/mt5_models.dart';
import 'package:keepone_mt5_assist/services/kc_api_client.dart';

void main() {
  group('KcApiClient & formatting contract', () {
    test('attaches kc_sso Cookie and captures Set-Cookie updates', () async {
      String? capturedCookieHeader;
      String? callbackToken;

      final mockClient = MockClient((req) async {
        capturedCookieHeader = req.headers['Cookie'];
        return http.Response(
          jsonEncode({
            'authenticated': true,
            'user': {'email': 'trader@keepone.win', 'session': 'kc_sso'},
          }),
          200,
          headers: {
            'content-type': 'application/json',
            'set-cookie': 'kc_sso=refreshed_tok_999; Path=/; HttpOnly',
          },
        );
      });

      final api = KcApiClient(
        baseUrl: 'https://keepone.win',
        httpClient: mockClient,
        initialKcSso: 'initial_tok_123',
        onCookieUpdated: (tok) => callbackToken = tok,
      );

      final res = await api.getSession();
      expect(capturedCookieHeader, 'kc_sso=initial_tok_123');
      expect(res.isSuccess, true);
      expect(res.data?.authenticated, true);
      expect(res.data?.email, 'trader@keepone.win');
      expect(api.kcSso, 'refreshed_tok_999');
      expect(callbackToken, 'refreshed_tok_999');
    });

    test('parses 429 rate_limited with Retry-After seconds', () async {
      final mockClient = MockClient((req) async {
        return http.Response(
          jsonEncode({'ok': false, 'code': 'rate_limited'}),
          429,
          headers: {'retry-after': '480'},
        );
      });

      final api = KcApiClient(
        baseUrl: 'https://keepone.win',
        httpClient: mockClient,
      );

      final res = await api.testConnection(
        login: '123456',
        server: 'FTMO-Demo',
        investorPassword: 'ro_password',
      );

      expect(res.isSuccess, false);
      expect(res.errorCode, 'rate_limited');
      expect(res.retryAfterSec, 480);
    });

    test('parses GET /api/mt5/state?detail=1 with per-ticket positions', () async {
      Uri? requestedUri;
      final mockClient = MockClient((req) async {
        requestedUri = req.url;
        return http.Response(
          jsonEncode({
            'equity': 9850.5,
            'balance': 10000.0,
            'floating': -149.5,
            'currency': 'USD',
            'risk_score': 78,
            'risk_level': 'PURPLE',
            'stale': false,
            'as_of': '2026-12-11T08:00:00Z',
            'distance_to_drawdown_pct': 3.5,
            'drawdown_pct': 65.0,
            'single_trade_sl_limit': 80.0,
            'dynamic_tp_target': 60.0,
            'positions': {
              'count': 1,
              'floating': -149.5,
              'list': [
                {
                  'ticket': '901234',
                  'symbol': 'XAUUSD',
                  'side': 'buy',
                  'lots': 0.5,
                  'open': 2650.0,
                  'price': 2647.01,
                  'profit': -149.5,
                },
              ],
            },
          }),
          200,
        );
      });

      final api = KcApiClient(
        baseUrl: 'https://keepone.win',
        httpClient: mockClient,
      );

      final res = await api.getState(detail: true);
      expect(requestedUri?.queryParameters['detail'], '1');
      expect(res.isSuccess, true);
      expect(res.data?.riskLevel, RiskLevel.purple);
      expect(res.data?.positions?.list?.length, 1);
      expect(res.data?.positions?.list?.first.symbol, 'XAUUSD');
      expect(res.data?.singleTradeSlLimit, 80.0);
      expect(res.data?.dynamicTpTarget, 60.0);
    });

    test('handles positions: null and stale: true safely', () async {
      final mockClient = MockClient((req) async {
        return http.Response(
          jsonEncode({
            'equity': 10000.0,
            'balance': 10000.0,
            'floating': 0.0,
            'currency': 'USD',
            'risk_score': 12,
            'risk_level': 'GREEN',
            'stale': true,
            'as_of': '2026-12-11T07:50:00Z',
            'positions': null,
          }),
          200,
        );
      });

      final api = KcApiClient(
        baseUrl: 'https://keepone.win',
        httpClient: mockClient,
      );

      final res = await api.getState(detail: false);
      expect(res.isSuccess, true);
      expect(res.data?.stale, true);
      expect(res.data?.positions, isNull);
    });

    test('currency formatting strictly uses U+2212 minus and comma grouping', () {
      expect(formatCurrency(-1234.5), '\u2212\$1,234.50');
      expect(formatSignedCurrency(-44.0), '\u2212\$44.00');
      expect(formatSignedCurrency(1250.25), '+\$1,250.25');
      expect(formatCurrency(-44.0).contains('-'), false);
    });

    test('all 7 supported languages provide localized strings', () {
      expect(KcLang.values.length, 7);
      for (final lang in KcLang.values) {
        final s = KcStrings.of(lang);
        expect(s.appName.isNotEmpty, true);
        expect(s.errorFor('readonly_required').isNotEmpty, true);
      }
    });
  });
}
