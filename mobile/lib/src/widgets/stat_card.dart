import 'package:flutter/material.dart';

import '../theme/tokens.dart';
import 'pk_card.dart';
import 'pk_skeleton.dart';

/// Metric tile: a 36px icon chip (on its area's tint when [area] is set)
/// beside the value. The title is
/// not printed; it lives in the tooltip and the semantics label, so long
/// Kinyarwanda titles never truncate on a phone-width grid.
class StatCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;
  final VoidCallback? onPress;

  /// The area this number belongs to; its icon chip takes that area's tint.
  final PkArea? area;

  /// Shows a placeholder instead of the value until the first load lands,
  /// so a zero is never shown for data that hasn't arrived.
  final bool loading;

  const StatCard({
    super.key,
    required this.title,
    required this.value,
    required this.icon,
    this.onPress,
    this.area,
    this.loading = false,
  });

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const PkSkeletonRegion(child: StatCardSkeleton());
    }
    final t = context.tokens;
    final type = context.type;
    return Semantics(
      label: '$title: $value',
      button: onPress != null,
      onTap: onPress,
      excludeSemantics: true,
      child: Tooltip(
        message: title,
        excludeFromSemantics: true,
        child: PkCard(
          onPress: onPress,
          padding: PkCardPadding.sm,
          child: Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: area == null ? t.surface : t.hues.of(area!).tint,
                  borderRadius: BorderRadius.circular(PkSpace.radiusControl),
                ),
                child: Icon(icon, size: 18, color: t.ink),
              ),
              const SizedBox(width: PkSpace.s12),
              Expanded(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(value, style: type.metric, maxLines: 1),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
