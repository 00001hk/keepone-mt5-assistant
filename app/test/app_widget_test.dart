import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:keepone_mt5_assist/app.dart';
import 'package:keepone_mt5_assist/l10n/kc_strings.dart';
import 'package:keepone_mt5_assist/services/kc_api_client.dart';
import 'package:keepone_mt5_assist/state/app_controller.dart';

MockClient _buildFakeBackend({
  bool authenticated = true,
  bool bound = true,
  String riskLevel = 'GREEN',
  bool stale = false,
  bool includePositions = true,
  String? testErrorCode,
}) {
  return MockClient((req) async {
    final path = req.url.path;
    if (path == '/api/auth/session') {
      return http.Response(
        jsonEncode({
          'authenticated': authenticated,
          if (authenticated)
            'user': {'email': 'qa@keepone.win', 'session': 'kc_sso'},
        }),
        200,
      );
    }
    if (path == '/api/mt5/binding') {
      return http.Response(
        jsonEncode({
          'binding': bound
              ? {
                  'login': '8812345',
                  'server': 'FTMO-Demo',
                  'permission': 'readonly',
                  'bound_at': '2026-12-11T08:00:00Z',
                  'balance': 10000.0,
                  'equity': 9900.0,
                  'currency': 'USD',
                }
              : null,
        }),
        200,
      );
    }
    if (path == '/api/mt5/state') {
      return http.Response(
        jsonEncode({
          'equity': riskLevel == 'RED' ? 9120.0 : 9900.0,
          'balance': 10000.0,
          'floating': riskLevel == 'RED' ? -880.0 : -100.0,
          'currency': 'USD',
          'risk_score': riskLevel == 'RED' ? 92 : 25,
          'risk_level': riskLevel,
          'stale': stale,
          'as_of': '2026-12-11T08:05:00Z',
          'distance_to_drawdown_pct': riskLevel == 'RED' ? 0.8 : 8.2,
          'drawdown_pct': riskLevel == 'RED' ? 88.0 : 12.0,
          'single_trade_sl_limit': 80.0,
          'dynamic_tp_target': 60.0,
          'positions': includePositions
              ? {
                  'count': 1,
                  'floating': -100.0,
                  'list': [
                    {
                      'ticket': '777111',
                      'symbol': 'EURUSD',
                      'side': 'buy',
                      'lots': 0.2,
                      'open': 1.0550,
                      'price': 1.0500,
                      'profit': -100.0,
                    },
                  ],
                }
              : null,
        }),
        200,
      );
    }
    if (path == '/api/ai/hermes-route') {
      return http.Response(
        jsonEncode({
          'ok': true,
          'demo': true,
          'agent': 'review',
          'reply_text': 'Demo review takeaway: cut losing positions earlier.',
          'rules_version': 'v1',
          'review_summary': {
            'trade_count': 3,
            'net_pnl': -44.0,
            'max_single_loss': -30.0,
            'avg_hold_minutes': 42,
            'over_held': true,
            'emotional_flags': ['Hold too long'],
            'tp_trail_count': 2,
            'tp_trail_note': 'Trailing TP active',
            'sparkline_points': [10.0, -15.0, -44.0],
          },
        }),
        200,
      );
    }
    if (path == '/api/mt5/test') {
      if (testErrorCode != null) {
        return http.Response(
          jsonEncode({'ok': false, 'code': testErrorCode}),
          400,
        );
      }
      return http.Response(
        jsonEncode({
          'ok': true,
          'rtt_ms': 120,
          'account': {
            'balance': 10000.0,
            'equity': 10000.0,
            'currency': 'USD',
            'leverage': 100,
          },
        }),
        200,
      );
    }
    return http.Response(jsonEncode({'ok': true}), 200);
  });
}

Future<AppController> _bootController({
  required MockClient client,
  KcLang lang = KcLang.en,
}) async {
  final api = KcApiClient(baseUrl: 'https://keepone.win', httpClient: client);
  final ctrl = AppController(apiClient: api, enableDevicePersistence: false);
  await ctrl.setLanguage(lang);
  await ctrl.bootstrap();
  return ctrl;
}

void main() {
  testWidgets('unauthenticated user sees kc_sso login screen without demo login',
      (tester) async {
    final ctrl = await _bootController(
      client: _buildFakeBackend(authenticated: false),
      lang: KcLang.en,
    );
    addTearDown(ctrl.dispose);

    await tester.pumpWidget(KeepOneMt5App(controller: ctrl));
    await tester.pump();

    expect(find.text(KcStrings.of(KcLang.en).ssoSignIn), findsOneWidget);
    expect(find.textContaining('模拟登录'), findsNothing);
  });

  testWidgets('home screen renders at 390x844 with Demo badge and no fake offline digest',
      (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final ctrl = await _bootController(
      client: _buildFakeBackend(authenticated: true, bound: true),
      lang: KcLang.en,
    );
    addTearDown(ctrl.dispose);

    await tester.pumpWidget(KeepOneMt5App(controller: ctrl));
    await tester.pump();

    final s = KcStrings.of(KcLang.en);
    expect(find.textContaining('8812345'), findsOneWidget);
    expect(find.text(s.demoBadge), findsOneWidget);
    expect(find.textContaining(s.digestTitle), findsNothing);
  });

  testWidgets('desktop 1440x900 renders NavigationRail', (tester) async {
    tester.view.physicalSize = const Size(1440, 900);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final ctrl = await _bootController(
      client: _buildFakeBackend(authenticated: true, bound: true),
      lang: KcLang.en,
    );
    addTearDown(ctrl.dispose);

    await tester.pumpWidget(KeepOneMt5App(controller: ctrl));
    await tester.pump();

    expect(find.byType(NavigationRail), findsOneWidget);
  });

  testWidgets('red unacknowledged state guards navigation and allows acknowledge + desk mode',
      (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final ctrl = await _bootController(
      client: _buildFakeBackend(riskLevel: 'RED'),
      lang: KcLang.en,
    );
    ctrl.selectTab(AppTab.sentinel);
    addTearDown(ctrl.dispose);

    await tester.pumpWidget(KeepOneMt5App(controller: ctrl));
    await tester.pump();

    final s = KcStrings.of(ctrl.effectiveLang);
    expect(find.text(s.redAckBtn), findsOneWidget);

    await tester.tap(find.byIcon(Icons.home_outlined));
    await tester.pump();
    expect(find.text(s.redBackTitle), findsOneWidget);

    await tester.tap(find.text(s.redBackStay));
    await tester.pump();
    expect(find.text(s.redAckBtn), findsOneWidget);

    await tester.tap(find.text(s.redAckBtn));
    await tester.pump();

    expect(find.text(s.redAckBtn), findsNothing);
    expect(find.text(s.deskMode), findsOneWidget);

    await tester.tap(find.text(s.deskMode));
    await tester.pump();

    expect(find.text(s.exitDesk), findsOneWidget);
  });

  testWidgets('stale snapshot shows non-live banner and positions:null shows hint',
      (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final ctrl = await _bootController(
      client: _buildFakeBackend(stale: true, includePositions: false),
      lang: KcLang.en,
    );
    ctrl.selectTab(AppTab.sentinel);
    addTearDown(ctrl.dispose);

    await tester.pumpWidget(KeepOneMt5App(controller: ctrl));
    await tester.pump();

    final s = KcStrings.of(ctrl.effectiveLang);
    expect(find.textContaining(s.staleBannerPrefix), findsOneWidget);
    expect(find.text(s.positionsNullHint), findsOneWidget);
    expect(find.text(s.positionsEmpty), findsNothing);
  });

  testWidgets('bind screen expands readonly guide on readonly_required error',
      (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final ctrl = await _bootController(
      client: _buildFakeBackend(bound: false, testErrorCode: 'readonly_required'),
      lang: KcLang.en,
    );
    ctrl.selectTab(AppTab.bind);
    addTearDown(ctrl.dispose);

    await tester.pumpWidget(KeepOneMt5App(controller: ctrl));
    await tester.pump();

    final s = KcStrings.of(ctrl.effectiveLang);
    final fields = find.byType(TextField);
    await tester.enterText(fields.at(0), 'FTMO-Demo');
    await tester.enterText(fields.at(1), '8812345');
    await tester.enterText(fields.at(2), 'master_pwd');
    await tester.ensureVisible(find.text(s.testLink));
    await tester.pump();
    await tester.tap(find.text(s.testLink));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));

    await tester.drag(find.byType(ListView), const Offset(0, 400));
    await tester.pump();

    expect(find.text(s.whereGuide), findsOneWidget);
  });

  testWidgets('390x844 with textScaler 1.3 renders all tabs without overflow',
      (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    final ctrl = await _bootController(
      client: _buildFakeBackend(authenticated: true, bound: true),
      lang: KcLang.en,
    );
    addTearDown(ctrl.dispose);

    await tester.pumpWidget(
      KeepOneMt5App(
        controller: ctrl,
        textScaler: const TextScaler.linear(1.3),
      ),
    );
    await tester.pump();
    expect(tester.takeException(), isNull);

    final s = KcStrings.of(ctrl.effectiveLang);
    // 只看当前页最外层的滚动容器：ListView 内的 TextField 也会带 Scrollable，
    // 不取 .first 会让 drag() 命中多个目标而报 ambiguous。
    final listScrollable = find
        .descendant(
          of: find.byType(ListView).first,
          matching: find.byType(Scrollable),
        )
        .first;

    ctrl.selectTab(AppTab.bind);
    await tester.pump();
    await tester.scrollUntilVisible(
      find.text(s.ocrLockTitle),
      200,
      scrollable: listScrollable,
    );
    await tester.pump();
    expect(find.text(s.ocrLockTitle), findsOneWidget);
    expect(tester.takeException(), isNull);

    ctrl.selectTab(AppTab.sentinel);
    await tester.pump();
    await tester.scrollUntilVisible(
      find.text(s.pushLockTitle),
      200,
      scrollable: listScrollable,
    );
    await tester.pump();
    expect(find.text(s.pushLockTitle), findsOneWidget);
    expect(tester.takeException(), isNull);

    ctrl.selectTab(AppTab.review);
    await tester.pump();
    await tester.scrollUntilVisible(
      find.text(s.reviewTimelineLockTitle),
      200,
      scrollable: listScrollable,
    );
    await tester.pump();
    expect(find.text(s.reviewTimelineLockTitle), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
