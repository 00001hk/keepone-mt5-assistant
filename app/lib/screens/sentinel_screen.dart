import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../l10n/kc_strings.dart';
import '../models/mt5_models.dart';
import '../state/app_controller.dart';
import '../theme/kc_tokens.dart';
import '../widgets/locked_module_card.dart';
import '../widgets/risk_gauge.dart';
import '../widgets/threshold_bar.dart';

class SentinelScreen extends StatelessWidget {
  const SentinelScreen({super.key});

  Color _levelColor(KcTheme t, RiskLevel level) {
    switch (level) {
      case RiskLevel.red:
        return t.crit;
      case RiskLevel.purple:
        return t.warn;
      case RiskLevel.green:
        return t.ok;
    }
  }

  String _levelLabel(KcStrings s, RiskLevel level, bool acked) {
    switch (level) {
      case RiskLevel.red:
        return acked ? s.highRiskAckedBadge : s.highRiskAlertBadge;
      case RiskLevel.purple:
        return s.cautionBadge;
      case RiskLevel.green:
        return s.safeBadge;
    }
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final binding = ctrl.effectiveBinding;
    final state = ctrl.effectiveState;

    if (ctrl.qaState == QaPageState.locked) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          LockedModuleCard(
            title: s.pushLockTitle,
            description: s.pushLockDesc,
            badgeText: 'PUSH_ENABLED=${AppConfig.pushEnabled}',
          ),
        ],
      );
    }

    if (binding == null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(s.noAccountBound, style: t.cardTitle),
                  const SizedBox(height: 8),
                  Text(s.bindSubtitle, style: t.caption, textAlign: TextAlign.center),
                  const SizedBox(height: 16),
                  FilledButton(
                    onPressed: () => ctrl.selectTab(AppTab.bind),
                    child: Text(s.bindAccount),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    if (state == null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: ctrl.loadingState
              ? const CircularProgressIndicator()
              : Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      s.errorFor(ctrl.effectiveErrorCode),
                      style: t.body,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 12),
                    FilledButton(
                      onPressed: () => ctrl.refreshDashboard(detail: false),
                      child: Text(s.retry),
                    ),
                  ],
                ),
        ),
      );
    }

    if (ctrl.deskMode) {
      return _DeskSentinelView(state: state, onExit: ctrl.exitDeskMode);
    }

    if (ctrl.isUnackedRed) {
      return _RedAlertView(
        state: state,
        reducedMotion: ctrl.reducedMotionOverride,
        onAcknowledge: ctrl.acknowledgeRedRisk,
      );
    }

    final levelColor = _levelColor(t, state.riskLevel);
    final singleLimit = state.singleTradeSlLimit;
    final drawdown = state.drawdownPct;
    final tpTarget = state.dynamicTpTarget;

    final singleRatio = (singleLimit != null && singleLimit > 0)
        ? (state.floating.abs() / singleLimit).clamp(0.0, 1.0)
        : 0.0;
    final drawdownRatio =
        drawdown != null ? (drawdown / 100.0).clamp(0.0, 1.0) : 0.0;
    final tpRatio = (tpTarget != null && tpTarget > 0)
        ? (state.floating / tpTarget).clamp(0.0, 1.0)
        : 0.0;

    return RefreshIndicator(
      onRefresh: () => ctrl.refreshDashboard(detail: false),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          if (ctrl.isStale) ...[
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: t.noticeBg,
                borderRadius: BorderRadius.circular(KcRadii.md),
              ),
              child: Text(
                state.asOf.isEmpty
                    ? s.staleBannerPrefix
                    : '${s.staleBannerPrefix} (${state.asOf})',
                style: t.body.copyWith(color: t.noticeInk),
              ),
            ),
            const SizedBox(height: 12),
          ],
          Row(
            children: [
              OutlinedButton.icon(
                onPressed: ctrl.enterDeskMode,
                icon: const Icon(Icons.nightlight_round, size: 18),
                label: Text(s.deskMode),
              ),
              const Spacer(),
              IconButton(
                onPressed: ctrl.loadingState
                    ? null
                    : () => ctrl.refreshDashboard(detail: false),
                tooltip: s.retry,
                icon: const Icon(Icons.refresh_rounded),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                children: [
                  RiskGauge(
                    score: state.riskScore,
                    riskLevel: state.riskLevel,
                    scoreLabel: s.riskScoreLabel,
                    reducedMotion: ctrl.reducedMotionOverride,
                  ),
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: t.surface2,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: levelColor),
                    ),
                    child: Text(
                      _levelLabel(s, state.riskLevel, ctrl.redAcknowledged),
                      style: t.caption.copyWith(
                        color: levelColor,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  ThresholdBar(
                    label: s.singleBufferLabel,
                    valueText: singleLimit == null
                        ? '—'
                        : formatCurrency(singleLimit, currency: state.currency),
                    ratio: singleRatio,
                    activeColor: levelColor,
                    reducedMotion: ctrl.reducedMotionOverride,
                  ),
                  const SizedBox(height: 14),
                  ThresholdBar(
                    label: s.drawdownLabel,
                    valueText: drawdown == null
                        ? '—'
                        : '${drawdown.toStringAsFixed(1)}%',
                    ratio: drawdownRatio,
                    activeColor: levelColor,
                    reducedMotion: ctrl.reducedMotionOverride,
                  ),
                  const SizedBox(height: 14),
                  ThresholdBar(
                    label: s.tpTargetLabel,
                    valueText: tpTarget == null
                        ? '—'
                        : formatCurrency(tpTarget, currency: state.currency),
                    ratio: tpRatio,
                    activeColor: t.ok,
                    reducedMotion: ctrl.reducedMotionOverride,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          _PositionsCard(
            state: state,
            cooldownSec: ctrl.detailCooldownSec,
            loading: ctrl.loadingState,
            onFetchDetail: ctrl.fetchDetailPositions,
          ),
          const SizedBox(height: 14),
          LockedModuleCard(
            title: s.pushLockTitle,
            description: s.pushLockDesc,
            badgeText: 'PUSH_ENABLED=${AppConfig.pushEnabled}',
          ),
        ],
      ),
    );
  }
}

class _PositionsCard extends StatelessWidget {
  const _PositionsCard({
    required this.state,
    required this.cooldownSec,
    required this.loading,
    required this.onFetchDetail,
  });

  final Mt5StateResponse state;
  final int cooldownSec;
  final bool loading;
  final VoidCallback onFetchDetail;

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final positions = state.positions;
    final list = positions?.list;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 8,
              children: [
                Text(s.positionsTitle, style: t.cardTitle),
                OutlinedButton(
                  onPressed: (cooldownSec > 0 || loading) ? null : onFetchDetail,
                  child: Text(
                    cooldownSec > 0
                        ? s.positionsCooldown(cooldownSec)
                        : s.positionsFetchDetail,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (positions == null)
              Text(s.positionsNullHint, style: t.caption)
            else if (list == null) ...[
              if (positions.count == 0)
                Text(s.positionsEmpty, style: t.body)
              else ...[
                Text(
                  '${positions.count} · ${formatSignedCurrency(positions.floating, currency: state.currency)}',
                  style: t.tabularBody.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 4),
                Text(s.positionsNullHint, style: t.caption),
              ],
            ] else if (list.isEmpty)
              Text(s.positionsEmpty, style: t.body)
            else
              Column(
                children: [
                  for (var i = 0; i < list.length; i++) ...[
                    if (i > 0) Divider(color: t.lineSoft, height: 16),
                    _PositionRow(
                      item: list[i],
                      currency: state.currency,
                    ),
                  ],
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _PositionRow extends StatelessWidget {
  const _PositionRow({required this.item, required this.currency});

  final Mt5Position item;
  final String currency;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    final isBuy = item.side == 'buy';
    final pnlColor = item.profit < 0 ? t.crit : t.ok;

    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 4,
                children: [
                  Text(
                    item.symbol,
                    style: t.body.copyWith(
                      color: t.ink,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: isBuy ? t.okBg : t.critBg,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      item.side.toUpperCase(),
                      style: t.caption.copyWith(
                        fontSize: 11,
                        color: isBuy ? t.ok : t.crit,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  Text(
                    '${item.lots.toStringAsFixed(2)} lot',
                    style: t.caption,
                  ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                '#${item.ticket} · ${item.openPrice} -> ${item.currentPrice ?? '—'}',
                style: t.caption,
              ),
            ],
          ),
        ),
        Text(
          formatSignedCurrency(item.profit, currency: currency),
          style: t.tabularBody.copyWith(
            color: pnlColor,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    );
  }
}

class _RedAlertView extends StatefulWidget {
  const _RedAlertView({
    required this.state,
    required this.reducedMotion,
    required this.onAcknowledge,
  });

  final Mt5StateResponse state;
  final bool reducedMotion;
  final VoidCallback onAcknowledge;

  @override
  State<_RedAlertView> createState() => _RedAlertViewState();
}

class _RedAlertViewState extends State<_RedAlertView>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulseCtrl;

  @override
  void initState() {
    super.initState();
    HapticFeedback.heavyImpact();
    _pulseCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pulseCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final disableAnimations =
        widget.reducedMotion || MediaQuery.disableAnimationsOf(context);
    final floatingFmt = formatSignedCurrency(
      widget.state.floating,
      currency: widget.state.currency,
    );
    final ddText = widget.state.drawdownPct != null
        ? '${widget.state.drawdownPct!.toStringAsFixed(1)}%'
        : '—';
    final distText = widget.state.distanceToDrawdownPct != null
        ? '${widget.state.distanceToDrawdownPct!.toStringAsFixed(1)}%'
        : '—';

    return AnimatedBuilder(
      animation: _pulseCtrl,
      builder: (context, child) {
        final borderW =
            disableAnimations ? 4.0 : 2.0 + (2.0 * _pulseCtrl.value);
        return Container(
          width: double.infinity,
          height: double.infinity,
          decoration: BoxDecoration(
            color: t.alertBg,
            border: Border.all(color: t.crit, width: borderW),
          ),
          child: child,
        );
      },
      child: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 12),
                children: [
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: t.critPress,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        s.highRiskAlertBadge,
                        style: t.caption.copyWith(
                          color: t.alertInk,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  _AlertBlock(
                    title: s.redStep1,
                    body: floatingFmt,
                    isHero: true,
                  ),
                  const SizedBox(height: 12),
                  _AlertBlock(
                    title: s.redStep2,
                    body: '${s.drawdownLabel}: $ddText · $distText',
                  ),
                  const SizedBox(height: 12),
                  _AlertBlock(
                    title: s.redStep3,
                    body: s.redNextAdvice,
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    s.redAckNote,
                    style: t.caption.copyWith(color: t.alertInkSoft),
                  ),
                  const SizedBox(height: 10),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: t.crit,
                      foregroundColor: t.inkInverse,
                    ),
                    onPressed: widget.onAcknowledge,
                    child: Text(s.redAckBtn),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AlertBlock extends StatelessWidget {
  const _AlertBlock({
    required this.title,
    required this.body,
    this.isHero = false,
  });

  final String title;
  final String body;
  final bool isHero;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: t.alertCard,
        borderRadius: BorderRadius.circular(KcRadii.lg),
        border: Border.all(color: t.alertTint3),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: t.caption.copyWith(
              color: t.alertInkSoft,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            body,
            style: isHero
                ? t.numHero.copyWith(fontSize: 34, color: t.alertNum)
                : t.body.copyWith(color: t.alertInk, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}

class _DeskSentinelView extends StatelessWidget {
  const _DeskSentinelView({
    required this.state,
    required this.onExit,
  });

  final Mt5StateResponse state;
  final VoidCallback onExit;

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final accent = state.riskLevel == RiskLevel.red
        ? t.alertNum
        : (state.riskLevel == RiskLevel.purple ? t.warn : t.gGreen);

    return Container(
      width: double.infinity,
      height: double.infinity,
      color: t.deskBg,
      padding: const EdgeInsets.all(24),
      child: SafeArea(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              s.deskMode.toUpperCase(),
              style: t.caption.copyWith(color: t.ink4, letterSpacing: 1.5),
            ),
            const SizedBox(height: 20),
            Text(
              formatSignedCurrency(state.floating, currency: state.currency),
              style: t.numHero.copyWith(fontSize: 48, color: accent),
            ),
            const SizedBox(height: 12),
            Text(
              '${s.equityLabel} ${formatCurrency(state.equity, currency: state.currency)}',
              style: t.tabularBody.copyWith(color: t.inkInverse, fontSize: 18),
            ),
            const SizedBox(height: 8),
            Text(
              '${s.riskScoreLabel}: ${state.riskScore}/100 · ${state.drawdownPct?.toStringAsFixed(1) ?? '—'}%',
              style: t.tabularBody.copyWith(color: t.ink4),
            ),
            const SizedBox(height: 36),
            OutlinedButton(
              onPressed: onExit,
              style: OutlinedButton.styleFrom(
                foregroundColor: t.inkInverse,
                side: BorderSide(color: t.ink3),
              ),
              child: Text(s.exitDesk),
            ),
          ],
        ),
      ),
    );
  }
}
