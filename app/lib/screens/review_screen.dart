import 'package:flutter/material.dart';
import '../l10n/kc_strings.dart';
import '../models/mt5_models.dart';
import '../state/app_controller.dart';
import '../theme/kc_tokens.dart';
import '../widgets/locked_module_card.dart';
import '../widgets/sparkline_chart.dart';

class ReviewScreen extends StatefulWidget {
  const ReviewScreen({super.key});

  @override
  State<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends State<ReviewScreen> {
  String? _selectedFlag;

  String _flagEvidence(String flag, ReviewSummary summary, KcStrings s) {
    final lower = flag.toLowerCase();
    if (lower.contains('hold') || lower.contains('抗单') || lower.contains('过久')) {
      return '${s.reviewAvgHold}: ${summary.avgHoldMinutes}m · over_held=${summary.overHeld}';
    }
    if (lower.contains('tp') || lower.contains('止盈')) {
      return '${s.reviewTpTrail}${summary.tpTrailNote} (${summary.tpTrailCount})';
    }
    return '${s.reviewMaxLoss}: ${formatCurrency(summary.maxSingleLoss)}';
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;
    final s = ctrl.strings;
    final review = ctrl.effectiveReview;
    final summary = review?.reviewSummary;
    final currency = ctrl.effectiveState?.currency ??
        ctrl.effectiveBinding?.currency ??
        'USD';

    if (ctrl.qaState == QaPageState.locked) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          LockedModuleCard(
            title: s.reviewTimelineLockTitle,
            description: s.reviewTimelineLockDesc,
          ),
        ],
      );
    }

    if (ctrl.qaState == QaPageState.loading ||
        (ctrl.loadingState && review == null)) {
      return const Center(child: CircularProgressIndicator());
    }

    return RefreshIndicator(
      onRefresh: () => ctrl.refreshDashboard(detail: false),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 10,
            runSpacing: 6,
            children: [
              Text(s.dailyReview, style: t.cardTitle.copyWith(fontSize: 20)),
              if (review?.demo ?? true)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: t.noticeBg,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    s.demoDataBadge,
                    style: t.caption.copyWith(
                      color: t.noticeInk,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 14),
          if (summary == null || summary.tradeCount == 0) ...[
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(s.reviewEmpty, style: t.body),
                    const SizedBox(height: 12),
                    OutlinedButton(
                      onPressed: () => ctrl.selectTab(AppTab.sentinel),
                      child: Text(s.riskSentinel),
                    ),
                  ],
                ),
              ),
            ),
          ] else ...[
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(s.reviewTakeaway, style: t.caption),
                    const SizedBox(height: 6),
                    Text(
                      (review?.replyText.isNotEmpty ?? false)
                          ? review!.replyText
                          : summary.tpTrailNote,
                      style: t.body.copyWith(
                        color: t.ink,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    if (summary.emotionalFlags.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      Text(s.reviewFlagsHint, style: t.caption),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          for (final flag in summary.emotionalFlags)
                            ChoiceChip(
                              label: Text(flag),
                              selected: _selectedFlag == flag,
                              onSelected: (selected) {
                                setState(() {
                                  _selectedFlag = selected ? flag : null;
                                });
                              },
                            ),
                        ],
                      ),
                      if (_selectedFlag != null) ...[
                        const SizedBox(height: 10),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: t.surface2,
                            borderRadius: BorderRadius.circular(KcRadii.md),
                            border: Border.all(color: t.lineSoft),
                          ),
                          child: Text(
                            _flagEvidence(_selectedFlag!, summary, s),
                            style: t.tabularBody,
                          ),
                        ),
                      ],
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${s.reviewTpTrail}${summary.tpTrailNote} (${summary.tpTrailCount})',
                      style: t.body.copyWith(
                        color: t.ink,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 12),
                    SparklineChart(
                      points: summary.sparklinePoints ?? const <double?>[],
                      insufficientLabel: s.reviewInsufficientSpark,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(
                    child: _KpiCard(
                      label: s.reviewTrades,
                      value: '${summary.tradeCount}',
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _KpiCard(
                      label: s.reviewNetPnl,
                      value: formatSignedCurrency(
                        summary.netPnl,
                        currency: currency,
                      ),
                      valueColor: summary.netPnl < 0 ? t.crit : t.ok,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(
                    child: _KpiCard(
                      label: s.reviewMaxLoss,
                      value: formatCurrency(
                        summary.maxSingleLoss,
                        currency: currency,
                      ),
                      valueColor: summary.maxSingleLoss < 0 ? t.crit : t.ink,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _KpiCard(
                      label: s.reviewAvgHold,
                      value: '${summary.avgHoldMinutes}m',
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 14),
          LockedModuleCard(
            title: s.reviewTimelineLockTitle,
            description: s.reviewTimelineLockDesc,
          ),
        ],
      ),
    );
  }
}

class _KpiCard extends StatelessWidget {
  const _KpiCard({
    required this.label,
    required this.value,
    this.valueColor,
  });

  final String label;
  final String value;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              label,
              style: t.caption,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 4),
            Text(
              value,
              style: t.tabularBody.copyWith(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: valueColor ?? t.ink,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }
}
