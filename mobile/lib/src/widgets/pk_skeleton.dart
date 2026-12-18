import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../i18n/localizations.dart';
import '../theme/tokens.dart';
import 'pk_card.dart';

/// Text bars use the badge radius; blocks never go above the control radius.
const double _barRadius = 4;
const double _maxRadius = PkSpace.radiusControl;

/// One placeholder shape in the theme's surface grey, with a slow opacity
/// pulse so the screen reads as "on its way" rather than "empty". The pulse
/// stops when the system asks for reduced motion.
class PkSkeleton extends StatefulWidget {
  final double height;
  final double? width;
  final double radius;
  final BoxShape shape;

  /// Fill override, for skeletons on an inverted ground such as the hero card.
  final Color? color;

  const PkSkeleton({
    super.key,
    required this.height,
    this.width,
    this.radius = _barRadius,
    this.shape = BoxShape.rectangle,
    this.color,
  });

  /// A line of text at roughly the given width.
  const PkSkeleton.text({
    super.key,
    this.width,
    this.height = 12,
    this.color,
  })  : radius = _barRadius,
        shape = BoxShape.rectangle;

  /// A round avatar or icon chip.
  const PkSkeleton.circle({super.key, required double size})
      : height = size,
        width = size,
        radius = 0,
        shape = BoxShape.circle,
        color = null;

  @override
  State<PkSkeleton> createState() => _PkSkeletonState();
}

class _PkSkeletonState extends State<PkSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.maybeDisableAnimationsOf(context) ?? false) {
      _controller.stop();
      _controller.value = 1;
    } else if (!_controller.isAnimating) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final radius = widget.radius > _maxRadius ? _maxRadius : widget.radius;
    return FadeTransition(
      opacity: Tween<double>(begin: 0.55, end: 1).animate(
        CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
      ),
      child: Container(
        height: widget.height,
        width: widget.width,
        decoration: BoxDecoration(
          color: widget.color ?? t.surface,
          shape: widget.shape,
          borderRadius: widget.shape == BoxShape.circle
              ? null
              : BorderRadius.circular(radius),
        ),
      ),
    );
  }
}

/// Wraps a group of skeletons so a screen reader hears one "Loading" instead
/// of a run of empty boxes.
class PkSkeletonRegion extends ConsumerWidget {
  final Widget child;
  final String? label;

  const PkSkeletonRegion({super.key, required this.child, this.label});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tr = ref.watch(tProvider);
    return Semantics(
      label: label ?? tr('common.loading'),
      liveRegion: true,
      excludeSemantics: true,
      child: child,
    );
  }
}

/// Matches [StatCard]: icon chip beside a metric.
class StatCardSkeleton extends StatelessWidget {
  const StatCardSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return const PkCard(
      padding: PkCardPadding.sm,
      child: Row(
        children: [
          PkSkeleton(height: 36, width: 36, radius: PkSpace.radiusControl),
          SizedBox(width: PkSpace.s12),
          Expanded(
            child: Align(
              alignment: Alignment.centerLeft,
              child: PkSkeleton.text(width: 56, height: 18),
            ),
          ),
        ],
      ),
    );
  }
}

/// Matches a row of the recent activity list: round icon, two lines.
class ActivityRowSkeleton extends StatelessWidget {
  const ActivityRowSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return const PkCard(
      padding: PkCardPadding.sm,
      child: Row(
        children: [
          PkSkeleton.circle(size: 36),
          SizedBox(width: PkSpace.s8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                PkSkeleton.text(width: 200),
                SizedBox(height: PkSpace.s8),
                PkSkeleton.text(width: 72, height: 10),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// A few activity rows, for the dashboard's first load.
class ActivityListSkeleton extends StatelessWidget {
  final int rows;

  const ActivityListSkeleton({super.key, this.rows = 3});

  @override
  Widget build(BuildContext context) {
    return PkSkeletonRegion(
      child: Column(
        children: [
          for (var i = 0; i < rows; i++) ...[
            if (i > 0) const SizedBox(height: PkSpace.s8),
            const ActivityRowSkeleton(),
          ],
        ],
      ),
    );
  }
}

/// Matches the profile screen: avatar card, then a card of fields.
class ProfileSkeleton extends StatelessWidget {
  const ProfileSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return PkSkeletonRegion(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(PkSpace.s16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const PkCard(
              child: Row(
                children: [
                  PkSkeleton.circle(size: 64),
                  SizedBox(width: PkSpace.s16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        PkSkeleton.text(width: 160, height: 16),
                        SizedBox(height: PkSpace.s8),
                        PkSkeleton.text(width: 120),
                        SizedBox(height: PkSpace.s8),
                        PkSkeleton.text(width: 90),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: PkSpace.s16),
            PkCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  for (var i = 0; i < 4; i++) ...[
                    if (i > 0) const SizedBox(height: PkSpace.s16),
                    const PkSkeleton.text(width: 80, height: 10),
                    const SizedBox(height: PkSpace.s8),
                    const PkSkeleton(
                      height: 40,
                      radius: PkSpace.radiusControl,
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
