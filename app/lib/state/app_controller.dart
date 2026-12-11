import 'dart:async';
import 'dart:ui' show PlatformDispatcher;
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config/app_config.dart';
import '../l10n/kc_strings.dart';
import '../models/mt5_models.dart';
import '../services/device_bridge.dart';
import '../services/kc_api_client.dart';

enum AppTab {
  home,
  bind,
  sentinel,
  review,
}

class AppController extends ChangeNotifier {
  AppController({
    KcApiClient? apiClient,
    bool enableDevicePersistence = true,
  })  : _enableDevicePersistence = enableDevicePersistence,
        apiClient = apiClient ??
            KcApiClient(
              baseUrl: AppConfig.defaultApiBase,
              onCookieUpdated: (token) {
                if (!enableDevicePersistence) return;
                if (token == null || token.isEmpty) {
                  DeviceBridge.clearKcSso();
                } else {
                  DeviceBridge.saveKcSso(token);
                }
              },
            );

  static const String _prefLangKey = 'kc_selected_lang';
  static const String _prefApiBaseKey = 'kc_api_base';

  final bool _enableDevicePersistence;
  final KcApiClient apiClient;

  bool _initializing = true;
  bool _loadingState = false;
  bool _deskMode = false;
  bool _redAcknowledged = false;
  bool _reducedMotionOverride = false;
  bool _offlineDigestDismissed = false;

  AppTab _activeTab = AppTab.home;
  QaPageState _qaState = QaPageState.normal;
  String? _qaForceProfile;
  KcLang? _manualLang;

  SessionInfo _session = const SessionInfo(authenticated: false);
  Mt5Binding? _binding;
  Mt5StateResponse? _stateData;
  HermesRouteResponse? _reviewData;
  String? _lastErrorCode;
  int _detailCooldownSec = 0;
  Timer? _cooldownTimer;

  bool get initializing => _initializing;
  bool get loadingState => _loadingState;
  bool get deskMode => _deskMode;
  bool get redAcknowledged => _redAcknowledged;
  bool get reducedMotionOverride => _reducedMotionOverride;
  bool get offlineDigestDismissed => _offlineDigestDismissed;

  AppTab get activeTab => _activeTab;
  QaPageState get qaState => AppConfig.allowQaPanel ? _qaState : QaPageState.normal;
  String? get qaForceProfile => _qaForceProfile;
  KcLang? get manualLang => _manualLang;

  KcLang get effectiveLang =>
      _manualLang ?? KcLang.fromSystemLocale(PlatformDispatcher.instance.locale);

  KcStrings get strings => KcStrings.of(effectiveLang);

  SessionInfo get rawSession => _session;
  bool get isAuthenticated =>
      qaState == QaPageState.loggedOut ? false : _session.authenticated;

  Mt5Binding? get effectiveBinding =>
      qaState == QaPageState.empty ? null : _binding;

  Mt5StateResponse? get effectiveState {
    if (qaState == QaPageState.empty) return null;
    if (qaState == QaPageState.stale && _stateData != null) {
      return _stateData!.copyWith(stale: true, clearPositions: true);
    }
    return _stateData;
  }

  HermesRouteResponse? get effectiveReview =>
      qaState == QaPageState.empty ? null : _reviewData;

  String? get effectiveErrorCode {
    if (qaState == QaPageState.error) return 'network_error';
    return _lastErrorCode;
  }

  bool get isStale => effectiveState?.stale == true;
  bool get isUnackedRed =>
      effectiveState?.riskLevel == RiskLevel.red && !_redAcknowledged;

  int get detailCooldownSec => _detailCooldownSec;

  AssistantVisualState get visualState {
    if (_loadingState) return AssistantVisualState.scanning;
    if (isUnackedRed) return AssistantVisualState.alertHighRisk;
    if (effectiveBinding != null) return AssistantVisualState.connected;
    return AssistantVisualState.idle;
  }

  Future<void> bootstrap() async {
    _initializing = true;
    notifyListeners();

    try {
      if (_enableDevicePersistence) {
        final prefs = await SharedPreferences.getInstance();
        final savedLang = prefs.getString(_prefLangKey);
        if (savedLang != null && savedLang.isNotEmpty) {
          _manualLang = KcLang.fromCode(savedLang);
        }
        final savedBase = prefs.getString(_prefApiBaseKey);
        if (savedBase != null && savedBase.isNotEmpty) {
          apiClient.updateBaseUrl(savedBase);
        }
        final storedCookie = await DeviceBridge.readKcSso();
        if (storedCookie != null && storedCookie.isNotEmpty) {
          apiClient.setKcSso(storedCookie);
        }
        DeviceBridge.listenDeepLinks((route) {
          if (route == 'sentinel' && _session.authenticated) {
            _activeTab = AppTab.sentinel;
            notifyListeners();
          }
        });
        final initialRoute = await DeviceBridge.getInitialDeepLink();
        if (initialRoute == 'sentinel') {
          _activeTab = AppTab.sentinel;
        }
      }

      await checkSessionAndLoad();
    } finally {
      _initializing = false;
      notifyListeners();
    }
  }

  Future<void> checkSessionAndLoad() async {
    final res = await apiClient.getSession();
    if (res.isSuccess && res.data != null) {
      _session = res.data!;
      _lastErrorCode = null;
      if (_session.authenticated) {
        await refreshDashboard(detail: false);
      } else {
        _binding = null;
        _stateData = null;
        _reviewData = null;
      }
    } else {
      _session = const SessionInfo(authenticated: false);
      _lastErrorCode = res.errorCode;
    }
    notifyListeners();
  }

  Future<bool> signInWithWebView() async {
    final base = apiClient.baseUrl;
    final token = await DeviceBridge.openKcSsoWebLogin(
      loginUrl: '$base/login',
      cookieDomainUrl: base,
    );
    if (token == null || token.isEmpty) {
      return false;
    }
    return verifyAndApplyKcSso(token);
  }

  Future<bool> verifyAndApplyKcSso(String token, {String? customBaseUrl}) async {
    if (customBaseUrl != null && customBaseUrl.trim().isNotEmpty) {
      apiClient.updateBaseUrl(customBaseUrl.trim());
      if (_enableDevicePersistence) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString(_prefApiBaseKey, apiClient.baseUrl);
      }
    }
    apiClient.setKcSso(token);
    await checkSessionAndLoad();
    return _session.authenticated;
  }

  Future<void> updateApiBase(String url) async {
    apiClient.updateBaseUrl(url);
    if (_enableDevicePersistence) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefApiBaseKey, apiClient.baseUrl);
    }
    notifyListeners();
  }

  Future<void> logout() async {
    await exitDeskMode();
    await apiClient.logout();
    _session = const SessionInfo(authenticated: false);
    _binding = null;
    _stateData = null;
    _reviewData = null;
    _redAcknowledged = false;
    _activeTab = AppTab.home;
    _lastErrorCode = null;
    notifyListeners();
  }

  Future<void> refreshDashboard({bool detail = false}) async {
    if (!_session.authenticated) return;
    _loadingState = true;
    _lastErrorCode = null;
    notifyListeners();

    try {
      final bindRes = await apiClient.getBinding();
      if (!bindRes.isSuccess) {
        if (bindRes.errorCode == 'unauthorized') {
          _session = const SessionInfo(authenticated: false);
          _binding = null;
          _stateData = null;
        } else {
          _lastErrorCode = bindRes.errorCode;
        }
        return;
      }

      _binding = bindRes.data;
      if (_binding != null) {
        final shouldDetail = detail && _detailCooldownSec == 0;
        final stateRes = await apiClient.getState(
          forceProfile: _qaForceProfile,
          detail: shouldDetail,
        );
        if (shouldDetail) {
          _startDetailCooldown();
        }
        if (stateRes.isSuccess && stateRes.data != null) {
          _stateData = stateRes.data;
          if (_stateData!.riskLevel != RiskLevel.red) {
            _redAcknowledged = false;
          }
        } else if (stateRes.errorCode == 'not_bound') {
          _binding = null;
          _stateData = null;
        } else {
          _lastErrorCode = stateRes.errorCode;
        }
      } else {
        _stateData = null;
      }

      final reviewRes = await apiClient.routeHermes(action: 'DAILY_REVIEW');
      if (reviewRes.isSuccess && reviewRes.data != null) {
        _reviewData = reviewRes.data;
      }
    } finally {
      _loadingState = false;
      notifyListeners();
    }
  }

  Future<void> fetchDetailPositions() async {
    if (effectiveBinding == null || _detailCooldownSec > 0) return;
    _loadingState = true;
    notifyListeners();
    try {
      final stateRes = await apiClient.getState(
        forceProfile: _qaForceProfile,
        detail: true,
      );
      _startDetailCooldown();
      if (stateRes.isSuccess && stateRes.data != null) {
        _stateData = stateRes.data;
        _lastErrorCode = null;
      } else {
        _lastErrorCode = stateRes.errorCode;
      }
    } finally {
      _loadingState = false;
      notifyListeners();
    }
  }

  void _startDetailCooldown() {
    _cooldownTimer?.cancel();
    _detailCooldownSec = AppConfig.detailCooldown.inSeconds;
    _cooldownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_detailCooldownSec <= 1) {
        _detailCooldownSec = 0;
        timer.cancel();
      } else {
        _detailCooldownSec -= 1;
      }
      notifyListeners();
    });
  }

  void onBoundSuccess(Mt5Binding binding) {
    _binding = binding;
    _redAcknowledged = false;
    _activeTab = AppTab.home;
    notifyListeners();
    refreshDashboard(detail: true);
  }

  Future<bool> unbindCurrentAccount() async {
    final res = await apiClient.unbindAccount();
    if (res.isSuccess) {
      _binding = null;
      _stateData = null;
      _redAcknowledged = false;
      _activeTab = AppTab.home;
      notifyListeners();
      return true;
    }
    _lastErrorCode = res.errorCode;
    notifyListeners();
    return false;
  }

  void selectTab(AppTab tab) {
    _activeTab = tab;
    notifyListeners();
  }

  void acknowledgeRedRisk() {
    _redAcknowledged = true;
    notifyListeners();
  }

  Future<void> enterDeskMode() async {
    _deskMode = true;
    notifyListeners();
    await DeviceBridge.setDeskMode(enabled: true, brightness: 0.15);
  }

  Future<void> exitDeskMode() async {
    if (!_deskMode) return;
    _deskMode = false;
    notifyListeners();
    await DeviceBridge.setDeskMode(enabled: false);
  }

  void dismissOfflineDigest() {
    _offlineDigestDismissed = true;
    notifyListeners();
  }

  Future<void> setLanguage(KcLang? lang) async {
    _manualLang = lang;
    notifyListeners();
    if (_enableDevicePersistence) {
      final prefs = await SharedPreferences.getInstance();
      if (lang == null) {
        await prefs.remove(_prefLangKey);
      } else {
        await prefs.setString(_prefLangKey, lang.code);
      }
    }
  }

  // QA Inspector Controls (only reachable when kDebugMode || QA_PANEL=true)
  void setQaState(QaPageState state) {
    if (!AppConfig.allowQaPanel) return;
    _qaState = state;
    if (state == QaPageState.demo) {
      _offlineDigestDismissed = false;
    }
    notifyListeners();
  }

  Future<void> setQaForceProfile(String? profile) async {
    if (!AppConfig.allowQaPanel) return;
    _qaForceProfile = profile;
    if (profile != 'red') {
      _redAcknowledged = false;
    }
    notifyListeners();
    if (_binding != null) {
      await refreshDashboard(detail: _detailCooldownSec == 0);
    }
  }

  void toggleReducedMotionOverride() {
    if (!AppConfig.allowQaPanel) return;
    _reducedMotionOverride = !_reducedMotionOverride;
    notifyListeners();
  }

  @override
  void dispose() {
    _cooldownTimer?.cancel();
    if (_deskMode) {
      DeviceBridge.setDeskMode(enabled: false);
    }
    super.dispose();
  }
}

class AppScope extends InheritedNotifier<AppController> {
  const AppScope({
    super.key,
    required AppController controller,
    required super.child,
  }) : super(notifier: controller);

  static AppController of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope not found in widget tree');
    return scope!.notifier!;
  }
}
