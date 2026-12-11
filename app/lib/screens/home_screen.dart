import 'package:flutter/material.dart';
import '../l10n/kc_strings.dart';
import '../models/mt5_models.dart';
import '../state/app_controller.dart';
import '../theme/kc_tokens.dart';
import '../widgets/hermes_bottom_bar.dart';
import '../widgets/locked_module_card.dart';
import '../widgets/sensory_logo.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  String _riskBadgeText(KcStrings s, RiskLevel level, bool acked) {
    switch (level) {
      case RiskLevel.red:
        return acked ? s.highRiskAckedBadge : s.highRiskAlertBadge;
      case RiskLevel.purple:
        return s.cautionBadge;
      case RiskLevel.green:
        return s.safeBadge;
    }
  }

  Color _riskColor(KcTheme t, RiskLevel level) {
    switch (level) {
      case RiskLevel.red:
        return t.crit;
      case RiskLevel.purple:
        return t.warn;
      case RiskLevel.green:
        return t.ok;
    }
  }

  Color _riskBgColor(KcTheme t, RiskLevel level) {
    switch (level) {
      case RiskLevel.red:
        return t.critBg;
      case RiskLevel.purple:
        return t.warnBg;
      case RiskLevel.green:
        return t.okBg;
    }
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final binding = ctrl.effectiveBinding;
    final state = ctrl.effectiveState;
    final review = ctrl.effectiveReview;
    final errCode = ctrl.effectiveErrorCode;

    if (ctrl.qaState == QaPageState.locked) {
      return Padding(
        padding: const EdgeInsets.all(16),
        child: LockedModuleCard(
          title: s.ocrLockTitle,
          description: s.ocrLockDesc,
        ),
      );
    }

    final isLoadingInitial = ctrl.qaState == QaPageState.loading ||
        (ctrl.loadingState && state == null && binding != null);

    return Column(
      children: [
        Expanded(
          child: RefreshIndicator(
            onRefresh: () => ctrl.refreshDashboard(detail: false),
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
              children: [
                if (errCode != null) ...[
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: t.critBg,
                      borderRadius: BorderRadius.circular(KcRadii.md),
                      border: Border.all(color: t.crit),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.error_outline, color: t.crit, size: 20),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            s.errorFor(errCode),
                            style: t.body.copyWith(color: t.critPress),
                          ),
                        ),
                        TextButton(
                          onPressed: () => ctrl.refreshDashboard(detail: false),
                          child: Text(s.retry),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                if (ctrl.isStale && state != null) ...[
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: t.noticeBg,
                      borderRadius: BorderRadius.circular(KcRadii.md),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.history_toggle_off, color: t.noticeDot, size: 20),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            state.asOf.isEmpty
                                ? s.staleBannerPrefix
                                : '${s.staleBannerPrefix} (${state.asOf})',
                            style: t.body.copyWith(color: t.noticeInk),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                if (binding != null &&
                    !ctrl.offlineDigestDismissed &&
                    (state?.offlineDigest != null ||
                        ctrl.qaState == QaPageState.demo)) ...[
                  _OfflineDigestCard(
                    digest: state?.offlineDigest ??
                        const Mt5OfflineDigest(
                          days: 7,
                          redAlerts: 2,
                          maxFloatingLoss: -44.0,
                        ),
                    isDemo: state?.offlineDigest == null ||
                        ctrl.qaState == QaPageState.demo,
                    currency: state?.currency ?? binding.currency ?? 'USD',
                    onDismiss: ctrl.dismissOfflineDigest,
                  ),
                  const SizedBox(height: 12),
                ],
                if (binding == null) ...[
                  _UnboundHeroCard(
                    onBindTap: () => ctrl.selectTab(AppTab.bind),
                  ),
                ] else ...[
                  _AccountStrip(
                    binding: binding,
                    state: state,
                    onManageTap: () => ctrl.selectTab(AppTab.bind),
                  ),
                  const SizedBox(height: 12),
                  if (isLoadingInitial)
                    const _HomeLoadingSkeleton()
                  else if (state != null)
                    _SentinelHeroCard(
                      state: state,
                      visualState: ctrl.visualState,
                      redAcknowledged: ctrl.redAcknowledged,
                      reducedMotion: ctrl.reducedMotionOverride,
                      badgeText: _riskBadgeText(
                        s,
                        state.riskLevel,
                        ctrl.redAcknowledged,
                      ),
                      accentColor: _riskColor(t, state.riskLevel),
                      badgeBg: _riskBgColor(t, state.riskLevel),
                      onTap: () => ctrl.selectTab(AppTab.sentinel),
                    ),
                ],
                const SizedBox(height: 12),
                _DailyReviewSummaryCard(
                  review: review,
                  currency: state?.currency ?? binding?.currency ?? 'USD',
                  onTap: () => ctrl.selectTab(AppTab.review),
                ),
              ],
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: HermesBottomBar(
            onJumpToBind: () => ctrl.selectTab(AppTab.bind),
          ),
        ),
      ],
    );
  }
}

class _OfflineDigestCard extends StatelessWidget {
  const _OfflineDigestCard({
    required this.digest,
    required this.isDemo,
    required this.currency,
    required this.onDismiss,
  });

  final Mt5OfflineDigest digest;
  final bool isDemo;
  final String currency;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final lossText = formatCurrency(digest.maxFloatingLoss, currency: currency);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: t.surface2,
        borderRadius: BorderRadius.circular(KcRadii.md),
        border: Border.all(color: t.line),
      ),
      child: Row(
        children: [
          Expanded(
            child: Wrap(
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 4,
              children: [
                Text(
                  '${s.digestTitle}${digest.days}d · ${digest.redAlerts} alerts · $lossText',
                  style: t.tabularBody.copyWith(color: t.ink),
                ),
                if (isDemo)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(
                      color: t.noticeBg,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      s.demoBadge,
                      style: t.caption.copyWith(
                        color: t.noticeInk,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          IconButton(
            onPressed: onDismiss,
            icon: Icon(Icons.close, size: 18, color: t.ink3),
            constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
          ),
        ],
      ),
    );
  }
}

class _UnboundHeroCard extends StatelessWidget {
  const _UnboundHeroCard({required this.onBindTap});

  final VoidCallback onBindTap;

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                SensoryLogoMark(
                  visualState: AssistantVisualState.idle,
                  size: 52,
                  reducedMotion: ctrl.reducedMotionOverride,
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(s.noAccountBound, style: t.cardTitle),
                      const SizedBox(height: 4),
                      Text(s.bindSubtitle, style: t.caption),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: onBindTap,
                child: Text(s.bindAccount),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AccountStrip extends StatelessWidget {
  const _AccountStrip({
    required this.binding,
    required this.state,
    required this.onManageTap,
  });

  final Mt5Binding binding;
  final Mt5StateResponse? state;
  final VoidCallback onManageTap;

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final equity = state?.equity ?? binding.equity;
    final currency = state?.currency ?? binding.currency ?? 'USD';

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: t.surface2,
        borderRadius: BorderRadius.circular(KcRadii.md),
        border: Border.all(color: t.line),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${binding.login} · ${binding.server}',
                  style: t.tabularBody.copyWith(
                    color: t.ink,
                    fontWeight: FontWeight.w600,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                if (equity != null)
                  Text(
                    '${s.equityLabel} ${formatCurrency(equity, currency: currency)}',
                    style: t.caption.copyWith(color: t.ink2),
                  ),
              ],
            ),
          ),
          TextButton(
            onPressed: onManageTap,
            child: Text(s.manageBinding),
          ),
        ],
      ),
    );
  }
}

class _SentinelHeroCard extends StatelessWidget {
  const _SentinelHeroCard({
    required this.state,
    required this.visualState,
    required this.redAcknowledged,
    required this.reducedMotion,
    required this.badgeText,
    required this.accentColor,
    required this.badgeBg,
    required this.onTap,
  });

  final Mt5StateResponse state;
  final AssistantVisualState visualState;
  final bool redAcknowledged;
  final bool reducedMotion;
  final String badgeText;
  final Color accentColor;
  final Color badgeBg;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;

    final heroMetric = state.distanceToDrawdownPct != null
        ? s.bufferLeftFmt('${state.distanceToDrawdownPct!.toStringAsFixed(1)}%')
        : (state.singleTradeSlLimit != null
            ? s.safeBufferFmt(
                formatCurrency(state.singleTradeSlLimit!, currency: state.currency),
              )
            : '${state.riskScore} / 100');

    final pts = state.distanceToDrawdownPct != null
        ? state.distanceToDrawdownPct!.toStringAsFixed(1)
        : '—';
    final floatingFmt = formatSignedCurrency(
      state.floating,
      currency: state.currency,
    );

    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(KcRadii.lg),
        side: BorderSide(
          color: state.riskLevel == RiskLevel.red && !redAcknowledged
              ? t.crit
              : t.line,
          width: state.riskLevel == RiskLevel.red ? 1.5 : 1.0,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(KcRadii.lg),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    child: Wrap(
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        Text(s.riskSentinel, style: t.cardTitle),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: badgeBg,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            badgeText,
                            style: t.caption.copyWith(
                              color: accentColor,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  SensoryLogoMark(
                    visualState: visualState,
                    riskLevel: state.riskLevel,
                    size: 40,
                    reducedMotion: reducedMotion,
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Text(
                heroMetric,
                style: t.numHero.copyWith(
                  fontSize: 32,
                  height: 38 / 32,
                  color: accentColor,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                s.pointsToRedline(pts, floatingFmt),
                style: t.tabularBody,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DailyReviewSummaryCard extends StatelessWidget {
  const _DailyReviewSummaryCard({
    required this.review,
    required this.currency,
    required this.onTap,
  });

  final HermesRouteResponse? review;
  final String currency;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final summary = review?.reviewSummary;
    final showDemo = review?.demo ?? true;

    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(KcRadii.lg),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Wrap(
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        Text(s.dailyReview, style: t.cardTitle),
                        if (showDemo)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: t.noticeBg,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              s.demoBadge,
                              style: t.caption.copyWith(
                                color: t.noticeInk,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Icon(Icons.chevron_right_rounded, color: t.ink3),
                ],
              ),
              const SizedBox(height: 10),
              if (summary != null) ...[
                Text(
                  '${s.reviewNetPnl}: ${formatSignedCurrency(summary.netPnl, currency: currency)} · ${summary.tradeCount} ${s.reviewTrades}',
                  style: t.tabularBody.copyWith(
                    color: t.ink,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
              ],
              Text(
                (review?.replyText.isNotEmpty ?? false)
                    ? review!.replyText
                    : s.reviewEmpty,
                style: t.body,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HomeLoadingSkeleton extends StatelessWidget {
  const _HomeLoadingSkeleton();

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              height: 16,
              width: 140,
              decoration: BoxDecoration(
                color: t.lineSoft,
                borderRadius: BorderRadius.circular(KcRadii.sm),
              ),
            ),
            const SizedBox(height: 16),
            Container(
              height: 40,
              width: 220,
              decoration: BoxDecoration(
                color: t.lineSoft,
                borderRadius: BorderRadius.circular(KcRadii.sm),
              ),
            ),
            const SizedBox(height: 10),
            Container(
              height: 14,
              width: double.infinity,
              decoration: BoxDecoration(
                color: t.lineSoft,
                borderRadius: BorderRadius.circular(KcRadii.sm),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
