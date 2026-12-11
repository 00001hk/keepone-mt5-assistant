import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'config/app_config.dart';
import 'l10n/kc_strings.dart';
import 'models/mt5_models.dart';
import 'screens/bind_screen.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'screens/review_screen.dart';
import 'screens/sentinel_screen.dart';
import 'state/app_controller.dart';
import 'theme/kc_tokens.dart';
import 'widgets/qa_inspector_bar.dart';
import 'widgets/sensory_logo.dart';
import 'widgets/status_pill.dart';

class KeepOneMt5App extends StatelessWidget {
  const KeepOneMt5App({
    super.key,
    required this.controller,
    this.textScaler,
  });

  final AppController controller;
  final TextScaler? textScaler;

  @override
  Widget build(BuildContext context) {
    return AppScope(
      controller: controller,
      child: AnimatedBuilder(
        animation: controller,
        builder: (context, _) {
          return MaterialApp(
            title: 'KeepOne MT5 Assistant',
            debugShowCheckedModeBanner: false,
            theme: buildKeepOneTheme(),
            locale: controller.effectiveLang.locale,
            supportedLocales:
                KcLang.values.map((lang) => lang.locale).toList(),
            localizationsDelegates: const [
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            builder: textScaler == null
                ? null
                : (ctx, child) {
                    return MediaQuery(
                      data: MediaQuery.of(ctx).copyWith(textScaler: textScaler),
                      child: child ?? const SizedBox.shrink(),
                    );
                  },
            home: _buildRoot(context),
          );
        },
      ),
    );
  }

  Widget _buildRoot(BuildContext context) {
    if (controller.initializing) {
      return const _SplashLoadingView();
    }
    if (!controller.isAuthenticated) {
      return const LoginScreen();
    }
    return const _MainShell();
  }
}

class _SplashLoadingView extends StatelessWidget {
  const _SplashLoadingView();

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    return Scaffold(
      backgroundColor: t.bg,
      body: const Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SensoryLogoMark(
              visualState: AssistantVisualState.scanning,
              size: 72,
            ),
            SizedBox(height: 18),
            SizedBox(
              width: 24,
              height: 24,
              child: CircularProgressIndicator(strokeWidth: 2.5),
            ),
          ],
        ),
      ),
    );
  }
}

class _MainShell extends StatelessWidget {
  const _MainShell();

  Future<void> _handleTabSelection(
    BuildContext context,
    AppController ctrl,
    AppTab target,
  ) async {
    if (ctrl.activeTab == target) return;
    if (ctrl.activeTab == AppTab.sentinel &&
        ctrl.isUnackedRed &&
        target != AppTab.sentinel) {
      final leave = await _showRedGuardDialog(context, ctrl);
      if (leave) {
        ctrl.acknowledgeRedRisk();
        ctrl.selectTab(target);
      }
      return;
    }
    ctrl.selectTab(target);
  }

  Future<bool> _showRedGuardDialog(
    BuildContext context,
    AppController ctrl,
  ) async {
    final s = ctrl.strings;
    final t = context.kc;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(s.redBackTitle),
        content: Text(s.redBackBody),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(s.redBackStay),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: t.crit),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(s.redBackLeave),
          ),
        ],
      ),
    );
    return confirmed == true;
  }

  Widget _activeScreen(AppTab tab) {
    switch (tab) {
      case AppTab.home:
        return const HomeScreen();
      case AppTab.bind:
        return const BindScreen();
      case AppTab.sentinel:
        return const SentinelScreen();
      case AppTab.review:
        return const ReviewScreen();
    }
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final hideChrome = ctrl.deskMode;

    final canPopNormally =
        !(ctrl.activeTab == AppTab.sentinel && ctrl.isUnackedRed);

    return PopScope(
      canPop: canPopNormally,
      onPopInvokedWithResult: (bool didPop, Object? result) async {
        if (didPop) return;
        final leave = await _showRedGuardDialog(context, ctrl);
        if (leave) {
          ctrl.acknowledgeRedRisk();
          ctrl.selectTab(AppTab.home);
        }
      },
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isWide = constraints.maxWidth >= 600;

          return Scaffold(
            backgroundColor: t.bg,
            appBar: hideChrome
                ? null
                : AppBar(
                    toolbarHeight: 56,
                    titleSpacing: 12,
                    bottom: PreferredSize(
                      preferredSize: const Size.fromHeight(1),
                      child: Divider(color: t.lineSoft, height: 1),
                    ),
                    title: Row(
                      children: [
                        SensoryLogoMark(
                          visualState: ctrl.visualState,
                          riskLevel:
                              ctrl.effectiveState?.riskLevel ?? RiskLevel.green,
                          size: 28,
                          reducedMotion: ctrl.reducedMotionOverride,
                        ),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            s.appName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    actions: [
                      StatusPill(
                        isStale: ctrl.isStale,
                        isBound: ctrl.effectiveBinding != null,
                        strings: s,
                      ),
                      const SizedBox(width: 4),
                      IconButton(
                        onPressed: () =>
                            _handleTabSelection(context, ctrl, AppTab.sentinel),
                        tooltip: s.riskSentinel,
                        icon: Stack(
                          clipBehavior: Clip.none,
                          children: [
                            const Icon(Icons.notifications_none_rounded),
                            if (ctrl.isUnackedRed)
                              Positioned(
                                right: -1,
                                top: -1,
                                child: Container(
                                  width: 8,
                                  height: 8,
                                  decoration: BoxDecoration(
                                    color: t.crit,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                      PopupMenuButton<String>(
                        tooltip: s.followSystemLang,
                        icon: const Icon(Icons.more_vert_rounded),
                        onSelected: (value) {
                          if (value == '_system') {
                            ctrl.setLanguage(null);
                          } else if (value == '_logout') {
                            ctrl.logout();
                          } else {
                            ctrl.setLanguage(KcLang.fromCode(value));
                          }
                        },
                        itemBuilder: (ctx) => [
                          PopupMenuItem<String>(
                            value: '_system',
                            child: Text(
                              '${ctrl.manualLang == null ? "* " : ""}${s.followSystemLang}',
                            ),
                          ),
                          for (final lang in KcLang.values)
                            PopupMenuItem<String>(
                              value: lang.code,
                              child: Text(
                                '${ctrl.manualLang == lang ? "* " : ""}${lang.nativeName}',
                              ),
                            ),
                          const PopupMenuDivider(),
                          PopupMenuItem<String>(
                            value: '_logout',
                            child: Text(
                              s.signOut,
                              style: TextStyle(color: t.crit),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
            body: Column(
              children: [
                if (AppConfig.allowQaPanel && !hideChrome)
                  const QaInspectorBar(),
                Expanded(
                  child: isWide
                      ? Row(
                          children: [
                            if (!hideChrome)
                              NavigationRail(
                                selectedIndex: ctrl.activeTab.index,
                                labelType: NavigationRailLabelType.all,
                                onDestinationSelected: (idx) =>
                                    _handleTabSelection(
                                  context,
                                  ctrl,
                                  AppTab.values[idx],
                                ),
                                destinations: [
                                  NavigationRailDestination(
                                    icon: const Icon(Icons.home_outlined),
                                    selectedIcon: const Icon(Icons.home_rounded),
                                    label: Text(s.appName),
                                  ),
                                  NavigationRailDestination(
                                    icon: const Icon(Icons.link_outlined),
                                    selectedIcon: const Icon(Icons.link_rounded),
                                    label: Text(s.manageBinding),
                                  ),
                                  NavigationRailDestination(
                                    icon: const Icon(Icons.shield_outlined),
                                    selectedIcon:
                                        const Icon(Icons.shield_rounded),
                                    label: Text(s.riskSentinel),
                                  ),
                                  NavigationRailDestination(
                                    icon: const Icon(Icons.insights_outlined),
                                    selectedIcon:
                                        const Icon(Icons.insights_rounded),
                                    label: Text(s.dailyReview),
                                  ),
                                ],
                              ),
                            if (!hideChrome)
                              VerticalDivider(color: t.lineSoft, width: 1),
                            Expanded(
                              child: Center(
                                child: ConstrainedBox(
                                  constraints: hideChrome
                                      ? const BoxConstraints.expand()
                                      : const BoxConstraints(maxWidth: 880),
                                  child: _activeScreen(ctrl.activeTab),
                                ),
                              ),
                            ),
                          ],
                        )
                      : _activeScreen(ctrl.activeTab),
                ),
              ],
            ),
            bottomNavigationBar: (isWide || hideChrome)
                ? null
                : NavigationBar(
                    selectedIndex: ctrl.activeTab.index,
                    onDestinationSelected: (idx) => _handleTabSelection(
                      context,
                      ctrl,
                      AppTab.values[idx],
                    ),
                    destinations: [
                      NavigationDestination(
                        icon: const Icon(Icons.home_outlined),
                        selectedIcon: const Icon(Icons.home_rounded),
                        label: s.appName,
                      ),
                      NavigationDestination(
                        icon: const Icon(Icons.link_outlined),
                        selectedIcon: const Icon(Icons.link_rounded),
                        label: s.manageBinding,
                      ),
                      NavigationDestination(
                        icon: const Icon(Icons.shield_outlined),
                        selectedIcon: const Icon(Icons.shield_rounded),
                        label: s.riskSentinel,
                      ),
                      NavigationDestination(
                        icon: const Icon(Icons.insights_outlined),
                        selectedIcon: const Icon(Icons.insights_rounded),
                        label: s.dailyReview,
                      ),
                    ],
                  ),
          );
        },
      ),
    );
  }
}
