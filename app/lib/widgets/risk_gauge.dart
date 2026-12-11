import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../models/mt5_models.dart';
import '../theme/kc_tokens.dart';

class RiskGauge extends StatelessWidget {
  const RiskGauge({
    super.key,
    required this.score,
    required this.riskLevel,
    required this.scoreLabel,
    this.reducedMotion = false,
  });

  final int score;
  final RiskLevel riskLevel;
  final String scoreLabel;
  final bool reducedMotion;

  Color _levelColor(KcTheme t) {
    switch (riskLevel) {
      case RiskLevel.red:
        return t.crit;
      case RiskLevel.purple:
        return t.warn;
      case RiskLevel.green:
        return t.ok;
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    final clamped = score.clamp(0, 100);
    final color = _levelColor(t);
    final disableAnimations =
        reducedMotion || MediaQuery.disableAnimationsOf(context);
    final duration = disableAnimations ? Duration.zero : KcDurations.slow;

    return Semantics(
      label: '$scoreLabel: $clamped / 100',
      child: TweenAnimationBuilder<double>(
        tween: Tween<double>(end: clamped.toDouble()),
        duration: duration,
        curve: KcDurations.ease,
        builder: (context, animatedScore, _) {
          final rounded = animatedScore.round();
          return SizedBox(
            width: 220,
            height: 132,
            child: Stack(
              alignment: Alignment.bottomCenter,
              children: [
                Positioned.fill(
                  child: CustomPaint(
                    painter: _SemiCircleGaugePainter(
                      progress: animatedScore / 100.0,
                      trackColor: t.lineSoft,
                      activeColor: color,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '$rounded',
                        style: t.numHero.copyWith(color: color),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        scoreLabel,
                        style: t.caption,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _SemiCircleGaugePainter extends CustomPainter {
  const _SemiCircleGaugePainter({
    required this.progress,
    required this.trackColor,
    required this.activeColor,
  });

  final double progress;
  final Color trackColor;
  final Color activeColor;

  @override
  void paint(Canvas canvas, Size size) {
    const strokeWidth = 14.0;
    final rect = Rect.fromLTWH(
      strokeWidth,
      strokeWidth,
      size.width - strokeWidth * 2,
      (size.height - strokeWidth) * 2,
    );

    final trackPaint = Paint()
      ..color = trackColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round;

    final activePaint = Paint()
      ..color = activeColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round;

    canvas.drawArc(rect, math.pi, math.pi, false, trackPaint);
    final sweep = math.pi * progress.clamp(0.0, 1.0);
    if (sweep > 0.01) {
      canvas.drawArc(rect, math.pi, sweep, false, activePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _SemiCircleGaugePainter oldDelegate) {
    return oldDelegate.progress != progress ||
        oldDelegate.activeColor != activeColor ||
        oldDelegate.trackColor != trackColor;
  }
}
