import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme/kc_tokens.dart';

/// Draws a sparkline that breaks segments across null gaps and displays
/// an explicit fallback caption when fewer than 3 valid points exist.
class SparklineChart extends StatelessWidget {
  const SparklineChart({
    super.key,
    required this.points,
    required this.insufficientLabel,
    this.height = 56,
  });

  final List<double?> points;
  final String insufficientLabel;
  final double height;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    final validCount = points.whereType<double>().length;

    if (validCount < 3) {
      return Container(
        height: height,
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: t.surface2,
          borderRadius: BorderRadius.circular(KcRadii.md),
          border: Border.all(color: t.lineSoft),
        ),
        child: Text(insufficientLabel, style: t.caption),
      );
    }

    return SizedBox(
      height: height,
      width: double.infinity,
      child: CustomPaint(
        painter: _SparklinePainter(
          points: points,
          lineColor: t.primary,
          dotColor: t.primaryInk,
          baselineColor: t.lineSoft,
        ),
      ),
    );
  }
}

class _SparklinePainter extends CustomPainter {
  const _SparklinePainter({
    required this.points,
    required this.lineColor,
    required this.dotColor,
    required this.baselineColor,
  });

  final List<double?> points;
  final Color lineColor;
  final Color dotColor;
  final Color baselineColor;

  @override
  void paint(Canvas canvas, Size size) {
    final valid = points.whereType<double>().toList();
    if (valid.length < 3) return;

    final minV = valid.reduce(math.min);
    final maxV = valid.reduce(math.max);
    final span = (maxV - minV).abs() < 0.001 ? 1.0 : (maxV - minV);

    final basePaint = Paint()
      ..color = baselineColor
      ..strokeWidth = 1;
    canvas.drawLine(
      Offset(0, size.height - 6),
      Offset(size.width, size.height - 6),
      basePaint,
    );

    final strokePaint = Paint()
      ..color = lineColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.0
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final dotPaint = Paint()..color = dotColor;

    final count = points.length;
    final dx = count > 1 ? (size.width - 12) / (count - 1) : 0.0;
    Path? segment;

    for (var i = 0; i < count; i++) {
      final v = points[i];
      if (v == null) {
        if (segment != null) {
          canvas.drawPath(segment, strokePaint);
          segment = null;
        }
        continue;
      }
      final x = 6.0 + i * dx;
      final norm = (v - minV) / span;
      final y = (size.height - 12) - norm * (size.height - 20);
      if (segment == null) {
        segment = Path()..moveTo(x, y);
      } else {
        segment.lineTo(x, y);
      }
      canvas.drawCircle(Offset(x, y), 2.5, dotPaint);
    }
    if (segment != null) {
      canvas.drawPath(segment, strokePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _SparklinePainter oldDelegate) {
    return oldDelegate.points != points || oldDelegate.lineColor != lineColor;
  }
}
