import 'dart:ui' show ImageFilter;
import 'package:flutter/material.dart';
import '../theme/kc_tokens.dart';

class LockedModuleCard extends StatelessWidget {
  const LockedModuleCard({
    super.key,
    required this.title,
    required this.description,
    this.badgeText,
  });

  final String title;
  final String description;
  final String? badgeText;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;

    return Semantics(
      label: '$title. $description',
      child: ClipRRect(
        borderRadius: BorderRadius.circular(KcRadii.lg),
        child: Container(
          constraints: const BoxConstraints(minHeight: 148),
          decoration: BoxDecoration(
            color: t.surface2,
            borderRadius: BorderRadius.circular(KcRadii.lg),
            border: Border.all(color: t.line),
          ),
          child: Stack(
            children: [
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      height: 14,
                      width: 120,
                      decoration: BoxDecoration(
                        color: t.line,
                        borderRadius: BorderRadius.circular(6),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Container(
                      height: 36,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: t.lineSoft,
                        borderRadius: BorderRadius.circular(KcRadii.md),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      height: 36,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: t.lineSoft,
                        borderRadius: BorderRadius.circular(KcRadii.md),
                      ),
                    ),
                  ],
                ),
              ),
              Positioned.fill(
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
                  child: Container(
                    color: t.glassWhite,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 20,
                      vertical: 16,
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: t.primarySoft,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            Icons.lock_outline,
                            size: 20,
                            color: t.primaryInk,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          title,
                          style: t.cardTitle,
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          description,
                          style: t.caption,
                          textAlign: TextAlign.center,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        if (badgeText != null) ...[
                          const SizedBox(height: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: t.surface2,
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(color: t.line),
                            ),
                            child: Text(
                              badgeText!,
                              style: t.caption.copyWith(
                                color: t.ink2,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
