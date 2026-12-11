import 'package:flutter/material.dart';
import '../theme/kc_tokens.dart';

class ThresholdBar extends StatelessWidget {
  const ThresholdBar({
    super.key,
    required this.label,
    required this.valueText,
    required this.ratio,
    required this.activeColor,
    this.reducedMotion = false,
  });

  final String label;
  final String valueText;
  final double ratio;
  final Color activeColor;
  final bool reducedMotion;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    final clamped = ratio.clamp(0.0, 1.0);
    final disableAnimations =
        reducedMotion || MediaQuery.disableAnimationsOf(context);
    final duration = disableAnimations ? Duration.zero : KcDurations.slow;

    return Semantics(
      label: '$label $valueText',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  label,
                  style: t.body.copyWith(
                    color: t.ink,
                    fontWeight: FontWeight.w500,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                valueText,
                style: t.tabularBody.copyWith(
                  color: t.ink,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          TweenAnimationBuilder<double>(
            tween: Tween<double>(end: clamped),
            duration: duration,
            curve: KcDurations.ease,
            builder: (context, animatedRatio, _) {
              return SizedBox(
                height: 14,
                child: LayoutBuilder(
                  builder: (context, constraints) {
                    final width = constraints.maxWidth;
                    final fillW = (width * animatedRatio).clamp(0.0, width);
                    final dotX = (fillW - 5).clamp(0.0, width - 10);
                    return Stack(
                      alignment: Alignment.centerLeft,
                      children: [
                        Container(
                          height: 6,
                          width: width,
                          decoration: BoxDecoration(
                            color: t.lineSoft,
                            borderRadius: BorderRadius.circular(999),
                          ),
                        ),
                        Container(
                          height: 6,
                          width: fillW,
                          decoration: BoxDecoration(
                            color: activeColor,
                            borderRadius: BorderRadius.circular(999),
                          ),
                        ),
                        Positioned(
                          left: dotX,
                          child: Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                              color: activeColor,
                              shape: BoxShape.circle,
                              border: Border.all(color: t.surface, width: 1.5),
                            ),
                          ),
                        ),
                      ],
                    );
                  },
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
