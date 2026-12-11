import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import '../config/app_config.dart';
import '../models/mt5_models.dart';

class ApiResult<T> {
  const ApiResult._({
    this.data,
    this.errorCode,
    this.retryAfterSec,
  });

  factory ApiResult.success(T data) => ApiResult._(data: data);

  factory ApiResult.failure(String code, {int? retryAfterSec}) => ApiResult._(
        errorCode: code,
        retryAfterSec: retryAfterSec,
      );

  final T? data;
  final String? errorCode;
  final int? retryAfterSec;

  bool get isSuccess => data != null && errorCode == null;
}

class KcApiClient {
  KcApiClient({
    required String baseUrl,
    http.Client? httpClient,
    String? initialKcSso,
    this.onCookieUpdated,
  })  : _baseUrl = _normalizeBase(baseUrl),
        _client = httpClient ?? http.Client(),
        _kcSso = initialKcSso;

  String _baseUrl;
  final http.Client _client;
  String? _kcSso;
  final void Function(String? cookie)? onCookieUpdated;

  String get baseUrl => _baseUrl;
  String? get kcSso => _kcSso;

  static String _normalizeBase(String raw) {
    final trimmed = raw.trim().replaceAll(RegExp(r'/+$'), '');
    if (trimmed.endsWith('/api/mt5')) {
      return trimmed.substring(0, trimmed.length - '/api/mt5'.length);
    }
    return trimmed.isEmpty ? AppConfig.defaultApiBase : trimmed;
  }

  void updateBaseUrl(String raw) {
    _baseUrl = _normalizeBase(raw);
  }

  void setKcSso(String? value) {
    final cleaned = value?.trim();
    _kcSso = (cleaned == null || cleaned.isEmpty) ? null : cleaned;
    onCookieUpdated?.call(_kcSso);
  }

  Map<String, String> _headers({bool jsonBody = true}) {
    final map = <String, String>{};
    if (jsonBody) {
      map['Content-Type'] = 'application/json';
    }
    if (_kcSso != null && _kcSso!.isNotEmpty) {
      map['Cookie'] = 'kc_sso=${_kcSso!}';
    }
    return map;
  }

  void _captureCookies(http.Response res) {
    final setCookie = res.headers['set-cookie'];
    if (setCookie == null || setCookie.isEmpty) return;
    final match = RegExp(r'kc_sso=([^;,\s]+)').firstMatch(setCookie);
    if (match != null) {
      final token = match.group(1);
      if (token != null && token.isNotEmpty) {
        _kcSso = token;
        onCookieUpdated?.call(_kcSso);
      }
    }
  }

  Future<http.Response> _get(String path) async {
    final uri = Uri.parse('$_baseUrl$path');
    final res = await _client.get(uri, headers: _headers(jsonBody: false)).timeout(AppConfig.apiTimeout);
    _captureCookies(res);
    return res;
  }

  Future<http.Response> _post(String path, Map<String, dynamic> body) async {
    final uri = Uri.parse('$_baseUrl$path');
    final res = await _client
        .post(uri, headers: _headers(), body: jsonEncode(body))
        .timeout(AppConfig.apiTimeout);
    _captureCookies(res);
    return res;
  }

  String _extractErrorCode(http.Response res) {
    try {
      final body = jsonDecode(res.body);
      if (body is Map<String, dynamic>) {
        final direct = body['code'] ?? body['error_code'];
        if (direct != null && direct.toString().isNotEmpty) {
          return direct.toString();
        }
        final nested = body['error'];
        if (nested is Map<String, dynamic> && nested['code'] != null) {
          return nested['code'].toString();
        }
      }
    } catch (_) {
      // Ignore malformed JSON body
    }
    if (res.statusCode == 401) return 'unauthorized';
    if (res.statusCode == 404) return 'not_bound';
    if (res.statusCode == 429) return 'rate_limited';
    if (res.statusCode == 504) return 'timeout';
    return 'server_unreachable';
  }

  int? _extractRetryAfter(http.Response res) {
    final raw = res.headers['retry-after'];
    if (raw == null) return null;
    return int.tryParse(raw.trim());
  }

  Future<ApiResult<SessionInfo>> getSession() async {
    try {
      final res = await _get('/api/auth/session');
      if (res.statusCode == 200) {
        final decoded = jsonDecode(res.body) as Map<String, dynamic>;
        return ApiResult.success(SessionInfo.fromJson(decoded));
      }
      if (res.statusCode == 401) {
        return ApiResult.success(const SessionInfo(authenticated: false));
      }
      return ApiResult.failure(_extractErrorCode(res));
    } on TimeoutException {
      return ApiResult.failure('timeout');
    } on SocketException {
      return ApiResult.failure('network_error');
    } on http.ClientException {
      return ApiResult.failure('network_error');
    } catch (_) {
      return ApiResult.failure('network_error');
    }
  }

  Future<void> logout() async {
    try {
      await _post('/api/auth/logout', const <String, dynamic>{});
    } catch (_) {
      // Clear local credential regardless of network failure
    } finally {
      setKcSso(null);
    }
  }

  Future<ApiResult<Mt5TestResponse>> testConnection({
    required String login,
    required String server,
    required String investorPassword,
  }) async {
    try {
      final res = await _post('/api/mt5/test', <String, dynamic>{
        'login': login.trim(),
        'server': server.trim(),
        'investor_password': investorPassword.trim(),
      });
      if (res.statusCode == 429) {
        return ApiResult.failure('rate_limited', retryAfterSec: _extractRetryAfter(res) ?? 600);
      }
      final body = jsonDecode(res.body) as Map<String, dynamic>;
      if (res.statusCode == 200 && body['ok'] == true) {
        return ApiResult.success(Mt5TestResponse.fromJson(body));
      }
      return ApiResult.failure(_extractErrorCode(res));
    } on TimeoutException {
      return ApiResult.failure('timeout');
    } on SocketException {
      return ApiResult.failure('network_error');
    } on http.ClientException {
      return ApiResult.failure('network_error');
    } catch (_) {
      return ApiResult.failure('server_unreachable');
    }
  }

  Future<ApiResult<Mt5BindResponse>> bindAccount({
    required String login,
    required String server,
    required String investorPassword,
  }) async {
    try {
      final res = await _post('/api/mt5/bind', <String, dynamic>{
        'login': login.trim(),
        'server': server.trim(),
        'investor_password': investorPassword.trim(),
      });
      if (res.statusCode == 429) {
        return ApiResult.failure('rate_limited', retryAfterSec: _extractRetryAfter(res) ?? 600);
      }
      final body = jsonDecode(res.body) as Map<String, dynamic>;
      if (res.statusCode == 200 && body['ok'] == true) {
        return ApiResult.success(Mt5BindResponse.fromJson(body));
      }
      return ApiResult.failure(_extractErrorCode(res));
    } on TimeoutException {
      return ApiResult.failure('timeout');
    } on SocketException {
      return ApiResult.failure('network_error');
    } on http.ClientException {
      return ApiResult.failure('network_error');
    } catch (_) {
      return ApiResult.failure('server_unreachable');
    }
  }

  Future<ApiResult<Mt5Binding?>> getBinding() async {
    try {
      final res = await _get('/api/mt5/binding');
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body) as Map<String, dynamic>;
        final rawBinding = body['binding'];
        if (rawBinding is Map<String, dynamic>) {
          return ApiResult.success(Mt5Binding.fromJson(rawBinding));
        }
        return ApiResult.success(null);
      }
      return ApiResult.failure(_extractErrorCode(res));
    } on TimeoutException {
      return ApiResult.failure('timeout');
    } on SocketException {
      return ApiResult.failure('network_error');
    } on http.ClientException {
      return ApiResult.failure('network_error');
    } catch (_) {
      return ApiResult.failure('network_error');
    }
  }

  Future<ApiResult<Mt5StateResponse>> getState({
    String? forceProfile,
    bool detail = false,
  }) async {
    try {
      final params = <String, String>{};
      if (forceProfile != null && forceProfile.isNotEmpty) {
        params['force_profile'] = forceProfile;
      }
      if (detail) {
        params['detail'] = '1';
      }
      final query = params.isEmpty ? '' : '?${Uri(queryParameters: params).query}';
      final res = await _get('/api/mt5/state$query');
      if (res.statusCode == 429) {
        return ApiResult.failure('rate_limited', retryAfterSec: _extractRetryAfter(res) ?? 600);
      }
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body) as Map<String, dynamic>;
        return ApiResult.success(Mt5StateResponse.fromJson(body));
      }
      return ApiResult.failure(_extractErrorCode(res));
    } on TimeoutException {
      return ApiResult.failure('timeout');
    } on SocketException {
      return ApiResult.failure('network_error');
    } on http.ClientException {
      return ApiResult.failure('network_error');
    } catch (_) {
      return ApiResult.failure('network_error');
    }
  }

  Future<ApiResult<bool>> unbindAccount() async {
    try {
      final res = await _post('/api/mt5/unbind', const <String, dynamic>{});
      if (res.statusCode == 200) {
        return ApiResult.success(true);
      }
      return ApiResult.failure(_extractErrorCode(res));
    } on TimeoutException {
      return ApiResult.failure('timeout');
    } on SocketException {
      return ApiResult.failure('network_error');
    } on http.ClientException {
      return ApiResult.failure('network_error');
    } catch (_) {
      return ApiResult.failure('network_error');
    }
  }

  Future<ApiResult<HermesRouteResponse>> routeHermes({
    required String action,
    String? message,
    String? imageBase64,
  }) async {
    try {
      final payload = <String, dynamic>{'action': action};
      if (message != null && message.isNotEmpty) payload['message'] = message;
      if (imageBase64 != null && imageBase64.isNotEmpty) payload['image_base64'] = imageBase64;
      final res = await _post('/api/ai/hermes-route', payload);
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body) as Map<String, dynamic>;
        return ApiResult.success(HermesRouteResponse.fromJson(body));
      }
      return ApiResult.failure(_extractErrorCode(res));
    } on TimeoutException {
      return ApiResult.failure('timeout');
    } on SocketException {
      return ApiResult.failure('network_error');
    } on http.ClientException {
      return ApiResult.failure('network_error');
    } catch (_) {
      return ApiResult.failure('network_error');
    }
  }
}
