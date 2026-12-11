import 'dart:async';
import 'package:flutter/services.dart';

class DeviceBridge {
  DeviceBridge._();

  static const MethodChannel _channel = MethodChannel('hk.keepone.mt5assist/device');

  static Future<String?> getInitialDeepLink() async {
    try {
      return await _channel.invokeMethod<String>('getInitialDeepLink');
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  static void listenDeepLinks(void Function(String route) onRoute) {
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'onDeepLink' && call.arguments is String) {
        onRoute(call.arguments as String);
      }
    });
  }

  static Future<void> setDeskMode({required bool enabled, double brightness = 0.15}) async {
    try {
      await _channel.invokeMethod<bool>('setDeskMode', <String, dynamic>{
        'enabled': enabled,
        'brightness': brightness,
      });
    } on MissingPluginException {
      // Safe no-op in widget tests or desktop hosts
    } on PlatformException {
      // Ignore unsupported window flags
    }
  }

  static Future<String?> openKcSsoWebLogin({
    required String loginUrl,
    required String cookieDomainUrl,
  }) async {
    try {
      return await _channel.invokeMethod<String>('openKcSsoWebLogin', <String, dynamic>{
        'loginUrl': loginUrl,
        'cookieDomainUrl': cookieDomainUrl,
      });
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  static Future<void> saveKcSso(String token) async {
    try {
      await _channel.invokeMethod<bool>('saveKcSso', <String, dynamic>{'token': token});
    } on MissingPluginException {
      // Safe no-op in tests
    } on PlatformException {
      // Ignore keystore failures on unsupported hosts
    }
  }

  static Future<String?> readKcSso() async {
    try {
      return await _channel.invokeMethod<String>('readKcSso');
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  static Future<void> clearKcSso() async {
    try {
      await _channel.invokeMethod<bool>('clearKcSso');
    } on MissingPluginException {
      // Safe no-op in tests
    } on PlatformException {
      // Ignore keystore failures
    }
  }
}
