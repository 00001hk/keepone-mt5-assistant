import 'package:flutter/material.dart';
import '../l10n/kc_strings.dart';
import '../models/mt5_models.dart';
import '../state/app_controller.dart';
import '../theme/kc_tokens.dart';

class QaInspectorBar extends StatelessWidget {
  const QaInspectorBar({super.key});

  @override
  Widget build(BuildContext context) {
    final ctrl = AppScope.of(context);
    final t = context.kc;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: t.surface2,
        border: Border(bottom: BorderSide(color: t.line)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            Text(
              'QA:',
              style: t.caption.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(width: 8),
            for (final item in QaPageState.values) ...[
              ChoiceChip(
                label: Text(item.name),
                selected: ctrl.qaState == item,
                onSelected: (_) => ctrl.setQaState(item),
                visualDensity: VisualDensity.compact,
              ),
              const SizedBox(width: 6),
            ],
            const SizedBox(width: 8),
            for (final profile in const ['green', 'purple', 'red']) ...[
              ActionChip(
                label: Text(profile.toUpperCase()),
                onPressed: () => ctrl.setQaForceProfile(profile),
                visualDensity: VisualDensity.compact,
              ),
              const SizedBox(width: 6),
            ],
            FilterChip(
              label: const Text('reduced-motion'),
              selected: ctrl.reducedMotionOverride,
              onSelected: (_) => ctrl.toggleReducedMotionOverride(),
              visualDensity: VisualDensity.compact,
            ),
            const SizedBox(width: 6),
            DropdownButton<KcLang>(
              value: ctrl.effectiveLang,
              underline: const SizedBox.shrink(),
              items: KcLang.values
                  .map(
                    (l) => DropdownMenuItem<KcLang>(
                      value: l,
                      child: Text(l.shortTag),
                    ),
                  )
                  .toList(),
              onChanged: (lang) {
                if (lang != null) ctrl.setLanguage(lang);
              },
            ),
          ],
        ),
      ),
    );
  }
}
