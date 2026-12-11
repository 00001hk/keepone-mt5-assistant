import 'dart:ui' show FontFeature;
import 'package:flutter/material.dart';

/// Single source of truth for all colors, typography tiers, radii, spacing, and motion durations.
/// Hex color literals MUST live exclusively in this file.
class KcTokens {
  const KcTokens._();

  static const Color bg = Color(0xFFFFFFFF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surface2 = Color(0xFFF8F9FA);
  static const Color surfaceMuted = Color(0xFFF1F3F4);

  static const Color line = Color(0xFFDADCE0);
  static const Color lineSoft = Color(0xFFE9ECF0);

  static const Color ink = Color(0xFF0F1319);
  static const Color ink2 = Color(0xFF3B4452);
  static const Color ink3 = Color(0xFF6B7684);
  static const Color ink4 = Color(0xFFAEB6C2);
  static const Color inkInverse = Color(0xFFFFFFFF);

  static const Color primary = Color(0xFF1A73E8);
  static const Color primaryPress = Color(0xFF1765CC);
  static const Color primarySoft = Color(0xFFE8F0FE);
  static const Color primaryInk = Color(0xFF1967D2);

  static const Color ok = Color(0xFF188038);
  static const Color okBg = Color(0xFFE6F4EA);
  static const Color warn = Color(0xFF7C3AED);
  static const Color warnBg = Color(0xFFF3E8FF);
  static const Color crit = Color(0xFFD93025);
  static const Color critPress = Color(0xFFB31412);
  static const Color critBg = Color(0xFFFCE8E6);

  static const Color noticeBg = Color(0xFFFEF7E0);
  static const Color noticeInk = Color(0xFF7A5B00);
  static const Color noticeDot = Color(0xFFB06000);

  // Fullscreen high-risk & Desk Mode palette
  static const Color alertBg = Color(0xFF1F0708);
  static const Color alertCard = Color(0xFF2C0B0D);
  static const Color alertNum = Color(0xFFFF6B6B);
  static const Color alertInk = Color(0xFFFEE2E2);
  static const Color alertInkSoft = Color(0xFFFECACA);
  static const Color alertTint1 = Color(0xFFF28B82);
  static const Color alertTint2 = Color(0xFFC5221F);
  static const Color alertTint3 = Color(0xFFA50E0E);
  static const Color alertTint4 = Color(0xFF8C1D18);
  static const Color deskBg = Color(0xFF000000);

  // Google 4-color sensory logo palette (restricted to brand mark)
  static const Color gBlue = Color(0xFF4285F4);
  static const Color gRed = Color(0xFFEA4335);
  static const Color gYellow = Color(0xFFFBBC05);
  static const Color gGreen = Color(0xFF34A853);

  static const Color glassWhite = Color(0x99FFFFFF);
  static const Color shadowBase = Color(0x14000000);
}

class KcRadii {
  const KcRadii._();

  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 20;
}

class KcSpacing {
  const KcSpacing._();

  static const double xs = 8;
  static const double sm = 12;
  static const double md = 16;
  static const double lg = 24;
  static const double xl = 32;
  static const double xxl = 48;
}

class KcDurations {
  const KcDurations._();

  static const Duration fast = Duration(milliseconds: 90);
  static const Duration base = Duration(milliseconds: 220);
  static const Duration slow = Duration(milliseconds: 320);
  static const Curve ease = Cubic(0.2, 0.0, 0.0, 1.0);
}

@immutable
class KcTheme extends ThemeExtension<KcTheme> {
  const KcTheme({
    required this.bg,
    required this.surface,
    required this.surface2,
    required this.surfaceMuted,
    required this.line,
    required this.lineSoft,
    required this.ink,
    required this.ink2,
    required this.ink3,
    required this.ink4,
    required this.inkInverse,
    required this.primary,
    required this.primaryPress,
    required this.primarySoft,
    required this.primaryInk,
    required this.ok,
    required this.okBg,
    required this.warn,
    required this.warnBg,
    required this.crit,
    required this.critPress,
    required this.critBg,
    required this.noticeBg,
    required this.noticeInk,
    required this.noticeDot,
    required this.alertBg,
    required this.alertCard,
    required this.alertNum,
    required this.alertInk,
    required this.alertInkSoft,
    required this.alertTint1,
    required this.alertTint2,
    required this.alertTint3,
    required this.alertTint4,
    required this.deskBg,
    required this.gBlue,
    required this.gRed,
    required this.gYellow,
    required this.gGreen,
    required this.glassWhite,
    required this.shadowBase,
  });

  static const KcTheme light = KcTheme(
    bg: KcTokens.bg,
    surface: KcTokens.surface,
    surface2: KcTokens.surface2,
    surfaceMuted: KcTokens.surfaceMuted,
    line: KcTokens.line,
    lineSoft: KcTokens.lineSoft,
    ink: KcTokens.ink,
    ink2: KcTokens.ink2,
    ink3: KcTokens.ink3,
    ink4: KcTokens.ink4,
    inkInverse: KcTokens.inkInverse,
    primary: KcTokens.primary,
    primaryPress: KcTokens.primaryPress,
    primarySoft: KcTokens.primarySoft,
    primaryInk: KcTokens.primaryInk,
    ok: KcTokens.ok,
    okBg: KcTokens.okBg,
    warn: KcTokens.warn,
    warnBg: KcTokens.warnBg,
    crit: KcTokens.crit,
    critPress: KcTokens.critPress,
    critBg: KcTokens.critBg,
    noticeBg: KcTokens.noticeBg,
    noticeInk: KcTokens.noticeInk,
    noticeDot: KcTokens.noticeDot,
    alertBg: KcTokens.alertBg,
    alertCard: KcTokens.alertCard,
    alertNum: KcTokens.alertNum,
    alertInk: KcTokens.alertInk,
    alertInkSoft: KcTokens.alertInkSoft,
    alertTint1: KcTokens.alertTint1,
    alertTint2: KcTokens.alertTint2,
    alertTint3: KcTokens.alertTint3,
    alertTint4: KcTokens.alertTint4,
    deskBg: KcTokens.deskBg,
    gBlue: KcTokens.gBlue,
    gRed: KcTokens.gRed,
    gYellow: KcTokens.gYellow,
    gGreen: KcTokens.gGreen,
    glassWhite: KcTokens.glassWhite,
    shadowBase: KcTokens.shadowBase,
  );

  final Color bg;
  final Color surface;
  final Color surface2;
  final Color surfaceMuted;
  final Color line;
  final Color lineSoft;
  final Color ink;
  final Color ink2;
  final Color ink3;
  final Color ink4;
  final Color inkInverse;
  final Color primary;
  final Color primaryPress;
  final Color primarySoft;
  final Color primaryInk;
  final Color ok;
  final Color okBg;
  final Color warn;
  final Color warnBg;
  final Color crit;
  final Color critPress;
  final Color critBg;
  final Color noticeBg;
  final Color noticeInk;
  final Color noticeDot;
  final Color alertBg;
  final Color alertCard;
  final Color alertNum;
  final Color alertInk;
  final Color alertInkSoft;
  final Color alertTint1;
  final Color alertTint2;
  final Color alertTint3;
  final Color alertTint4;
  final Color deskBg;
  final Color gBlue;
  final Color gRed;
  final Color gYellow;
  final Color gGreen;
  final Color glassWhite;
  final Color shadowBase;

  TextStyle get heroTitle => TextStyle(
        fontSize: 26,
        height: 34 / 26,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.2,
        color: ink,
      );

  TextStyle get numHero => TextStyle(
        fontSize: 44,
        height: 50 / 44,
        fontWeight: FontWeight.w700,
        fontFeatures: const [FontFeature.tabularFigures()],
        color: ink,
      );

  TextStyle get cardTitle => TextStyle(
        fontSize: 16,
        height: 24 / 16,
        fontWeight: FontWeight.w700,
        color: ink,
      );

  TextStyle get body => TextStyle(
        fontSize: 14,
        height: 22 / 14,
        fontWeight: FontWeight.w400,
        color: ink2,
      );

  TextStyle get caption => TextStyle(
        fontSize: 12.5,
        height: 19 / 12.5,
        fontWeight: FontWeight.w400,
        color: ink3,
      );

  TextStyle get tabularBody => body.copyWith(
        fontFeatures: const [FontFeature.tabularFigures()],
      );

  @override
  KcTheme copyWith({Color? bg}) {
    return KcTheme.light;
  }

  @override
  KcTheme lerp(ThemeExtension<KcTheme>? other, double t) {
    if (other is! KcTheme) return this;
    return t < 0.5 ? this : other;
  }
}

extension KcThemeContext on BuildContext {
  KcTheme get kc => Theme.of(this).extension<KcTheme>() ?? KcTheme.light;
}

ThemeData buildKeepOneTheme() {
  const t = KcTheme.light;
  final colorScheme = ColorScheme.fromSeed(
    seedColor: t.primary,
    brightness: Brightness.light,
    surface: t.surface,
    primary: t.primary,
    error: t.crit,
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: t.bg,
    extensions: const <ThemeExtension<dynamic>>[KcTheme.light],
    appBarTheme: AppBarTheme(
      backgroundColor: t.surface,
      foregroundColor: t.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: t.cardTitle.copyWith(fontSize: 17),
    ),
    cardTheme: CardTheme(
      color: t.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(KcRadii.lg),
        side: BorderSide(color: t.line),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        minimumSize: const WidgetStatePropertyAll<Size>(Size(48, 48)),
        backgroundColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.disabled)) return t.lineSoft;
          if (states.contains(WidgetState.pressed)) return t.primaryPress;
          return t.primary;
        }),
        foregroundColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.disabled)) return t.ink3;
          return t.inkInverse;
        }),
        shape: WidgetStatePropertyAll<OutlinedBorder>(
          RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(KcRadii.md),
          ),
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: ButtonStyle(
        minimumSize: const WidgetStatePropertyAll<Size>(Size(44, 44)),
        side: WidgetStatePropertyAll<BorderSide>(BorderSide(color: t.line)),
        foregroundColor: WidgetStatePropertyAll<Color>(t.ink),
        shape: WidgetStatePropertyAll<OutlinedBorder>(
          RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(KcRadii.md),
          ),
        ),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: t.surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(KcRadii.md),
        borderSide: BorderSide(color: t.line),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(KcRadii.md),
        borderSide: BorderSide(color: t.line),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(KcRadii.md),
        borderSide: BorderSide(color: t.primary, width: 1.5),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(KcRadii.md),
        borderSide: BorderSide(color: t.crit, width: 1.5),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(KcRadii.md),
        borderSide: BorderSide(color: t.crit, width: 1.5),
      ),
    ),
  );
}
