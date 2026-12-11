import 'package:flutter/material.dart';
import '../l10n/kc_strings.dart';
import '../theme/kc_tokens.dart';

class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.isStale,
    required this.isBound,
    required this.strings,
  });

  final bool isStale;
  final bool isBound;
  final KcStrings strings;

  @override
  Widget build(BuildContext context) {
    final t = context.kc;
    final bgColor = isStale ? t.noticeBg : t.surface2;
    final borderColor = isStale ? t.noticeBg : t.line;
    final textColor = isStale ? t.noticeInk : t.ink2;
    final dotColor = isStale ? t.noticeDot : (isBound ? t.ok : t.ink4);
    final label = isStale
        ? strings.cachedSnapshot
        : (isBound ? strings.connected : strings.unbound);

    return Container(
      constraints: const BoxConstraints(maxWidth: 124),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(
              color: dotColor,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: t.caption.copyWith(
                color: textColor,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
