import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../models/mt5_models.dart';
import '../theme/kc_tokens.dart';

class SensoryLogoMark extends StatefulWidget {
  const SensoryLogoMark({
    super.key,
    required this.visualState,
    this.riskLevel = RiskLevel.green,
    this.size = 64,
    this.reducedMotion = false,
  });

  final AssistantVisualState visualState;
  final RiskLevel riskLevel;
  final double size;
  final bool reducedMotion;

  @override
  State<SensoryLogoMark> createState() => _SensoryLogoMarkState();
}

class _SensoryLogoMarkState extends State<SensoryLogoMark>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: _durationForState(widget.visualState),
    )..repeat();
  }

  Duration _durationForState(AssistantVisualState state) {
    switch (state) {
      case AssistantVisualState.scanning:
      case AssistantVisualState.testingConnection:
        return const Duration(milliseconds: 1400);
      case AssistantVisualState.alertHighRisk:
        return const Duration(milliseconds: 1200);
      case AssistantVisualState.idle:
      case AssistantVisualState.connected:
        return const Duration(milliseconds: 2800);
    }
  }

  @override
  void didUpdateWidget(covariant SensoryLogoMark oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.visualState != widget.visualState) {
      _controller.duration = _durationForState(widget.visualState);
      _controller
        ..reset()
        ..repeat();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    final disableAnimations =
        widget.reducedMotion || MediaQuery.disableAnimationsOf(context);
    final isAlert = widget.visualState == AssistantVisualState.alertHighRisk ||
        widget.riskLevel == RiskLevel.red;
    final isScanning = widget.visualState == AssistantVisualState.scanning ||
        widget.visualState == AssistantVisualState.testingConnection;

    if (disableAnimations) {
      return Semantics(
        label: 'KeepOne MT5 Status Indicator',
        child: SizedBox(
          width: widget.size,
          height: widget.size,
          child: CustomPaint(
            painter: _IsometricHexPainter(
              theme: t,
              isAlert: isAlert,
              scanProgress: null,
            ),
          ),
        ),
      );
    }

    return Semantics(
      label: 'KeepOne MT5 Status Indicator',
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          final wave = math.sin(_controller.value * 2 * math.pi);
          final scale = isAlert
              ? 1.0 + (0.04 * (wave + 1) / 2)
              : isScanning
                  ? 1.0
                  : 1.0 + (0.025 * (wave + 1) / 2);
          return Transform.scale(
            scale: scale,
            child: SizedBox(
              width: widget.size,
              height: widget.size,
              child: CustomPaint(
                painter: _IsometricHexPainter(
                  theme: t,
                  isAlert: isAlert,
                  scanProgress: isScanning ? _controller.value : null,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _IsometricHexPainter extends CustomPainter {
  const _IsometricHexPainter({
    required this.theme,
    required this.isAlert,
    this.scanProgress,
  });

  final KcTheme theme;
  final bool isAlert;
  final double? scanProgress;

  @override
  void paint(Canvas canvas, Size size) {
    final sx = size.width / 120.0;
    final sy = size.height / 120.0;
    canvas.save();
    canvas.scale(sx, sy);

    final strokePaint = Paint()
      ..color = theme.surface
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2;

    void drawPoly(List<Offset> pts, Color color) {
      final path = Path()..addPolygon(pts, true);
      canvas.drawPath(
        path,
        Paint()
          ..color = color
          ..style = PaintingStyle.fill,
      );
      canvas.drawPath(path, strokePaint);
    }

    drawPoly(
      const [Offset(60, 8), Offset(82, 21), Offset(60, 34), Offset(38, 21)],
      isAlert ? theme.alertTint1 : theme.gGreen,
    );
    drawPoly(
      const [Offset(38, 21), Offset(60, 34), Offset(38, 47), Offset(16, 34)],
      isAlert ? theme.gRed : theme.gYellow,
    );
    drawPoly(
      const [Offset(82, 21), Offset(104, 34), Offset(82, 47), Offset(60, 34)],
      isAlert ? theme.crit : theme.gBlue,
    );
    drawPoly(
      const [Offset(16, 34), Offset(38, 47), Offset(38, 73), Offset(16, 60)],
      isAlert ? theme.crit : theme.gBlue,
    );
    drawPoly(
      const [Offset(16, 60), Offset(38, 73), Offset(38, 93), Offset(16, 80)],
      isAlert ? theme.critPress : theme.gGreen,
    );
    drawPoly(
      const [Offset(104, 34), Offset(104, 60), Offset(82, 73), Offset(82, 47)],
      isAlert ? theme.alertTint2 : theme.gRed,
    );
    drawPoly(
      const [Offset(104, 60), Offset(104, 80), Offset(82, 93), Offset(82, 73)],
      isAlert ? theme.alertTint3 : theme.gYellow,
    );
    drawPoly(
      const [Offset(38, 73), Offset(60, 86), Offset(60, 112), Offset(38, 99)],
      isAlert ? theme.alertTint3 : theme.gRed,
    );
    drawPoly(
      const [Offset(82, 73), Offset(82, 99), Offset(60, 112), Offset(60, 86)],
      isAlert ? theme.alertTint4 : theme.gGreen,
    );

    // Center white hexagon frame
    final centerHex = Path()
      ..addPolygon(
        const [
          Offset(60, 28),
          Offset(84, 42),
          Offset(84, 78),
          Offset(60, 92),
          Offset(36, 78),
          Offset(36, 42),
        ],
        true,
      );
    canvas.drawPath(centerHex, Paint()..color = theme.surface);
    canvas.drawPath(
      centerHex,
      Paint()
        ..color = isAlert ? theme.crit : theme.line
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6,
    );

    // Numeral "1" glyph
    final oneFront = Path()
      ..moveTo(52, 44)
      ..lineTo(63, 37)
      ..lineTo(63, 81)
      ..lineTo(55, 81)
      ..lineTo(55, 48)
      ..lineTo(49, 52)
      ..lineTo(46, 47)
      ..close();
    canvas.drawPath(
      oneFront,
      Paint()..color = isAlert ? theme.crit : theme.gGreen,
    );

    final oneSide = Path()
      ..moveTo(63, 37)
      ..lineTo(68, 40)
      ..lineTo(68, 84)
      ..lineTo(63, 81)
      ..close();
    canvas.drawPath(
      oneSide,
      Paint()..color = isAlert ? theme.alertTint3 : theme.gBlue,
    );

    if (scanProgress != null) {
      final ringPaint = Paint()
        ..color = theme.primary
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = 2.4;
      final start = scanProgress! * 2 * math.pi;
      canvas.drawArc(
        Rect.fromCircle(center: const Offset(60, 60), radius: 55),
        start,
        math.pi * 0.6,
        false,
        ringPaint,
      );
    }

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _IsometricHexPainter oldDelegate) {
    return oldDelegate.isAlert != isAlert ||
        oldDelegate.scanProgress != scanProgress;
  }
}
