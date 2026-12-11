import 'package:flutter/foundation.dart';

class AppConfig {
  const AppConfig._();

  static const String defaultApiBase = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'https://keepone.win',
  );

  static const bool qaPanelDefined = bool.fromEnvironment(
    'QA_PANEL',
    defaultValue: false,
  );

  static const bool pushEnabled = bool.fromEnvironment(
    'PUSH_ENABLED',
    defaultValue: false,
  );

  static bool get allowQaPanel => kDebugMode || qaPanelDefined;

  static const Duration apiTimeout = Duration(seconds: 25);
  static const Duration detailCooldown = Duration(seconds: 20);
}
