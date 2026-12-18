import 'package:flutter/material.dart';

import '../theme/tokens.dart';

/// A hand-drawn marker stroke behind [child], in the send yellow by default:
/// the rider app's version of the drawn highlight on the web hero. It sweeps
/// on left to right once on first build (950ms after a 350ms pause) and is
/// fully drawn from the first frame when the platform asks for reduced
/// motion. Text placed on it should be black.
class PkMarker extends StatefulWidget {
  final Widget child;
  final Color? color;
  final EdgeInsets padding;

  const PkMarker({
    super.key,
    required this.child,
    this.color,
    this.padding = const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
  });

  @override
  State<PkMarker> createState() => _PkMarkerState();
}

class _PkMarkerState extends State<PkMarker>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 950),
  );
  late final Animation<double> _progress = CurvedAnimation(
    parent: _controller,
    curve: Curves.easeInOutCubic,
  );
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (MediaQuery.maybeDisableAnimationsOf(context) ?? false) {
      _controller.value = 1;
    } else {
      Future.delayed(const Duration(milliseconds: 350), () {
        if (mounted) _controller.forward();
      });
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? context.tokens.hues.send.hue;
    return CustomPaint(
      painter: PkMarkerPainter(progress: _progress, color: color),
      child: Padding(padding: widget.padding, child: widget.child),
    );
  }
}

/// Paints the uneven stroke, clipped to [progress] of its width.
class PkMarkerPainter extends CustomPainter {
  final Animation<double> progress;
  final Color color;

  PkMarkerPainter({required this.progress, required this.color})
    : super(repaint: progress);

  /// The same outline as the web marker, on a 200 x 40 grid.
  static Path strokePath(Size size) {
    final sx = size.width / 200;
    final sy = size.height / 40;
    Offset p(double x, double y) => Offset(x * sx, y * sy);
    final a = p(4, 8.5);
    return Path()
      ..moveTo(a.dx, a.dy)
      ..cubicTo(
        p(38, 4.8).dx,
        p(38, 4.8).dy,
        p(86, 7.6).dx,
        p(86, 7.6).dy,
        p(128, 5.2).dx,
        p(128, 5.2).dy,
      )
      ..cubicTo(
        p(156, 3.7).dx,
        p(156, 3.7).dy,
        p(181, 5.9).dx,
        p(181, 5.9).dy,
        p(197, 7.8).dx,
        p(197, 7.8).dy,
      )
      ..lineTo(p(195.2, 20.4).dx, p(195.2, 20.4).dy)
      ..lineTo(p(196.6, 33.1).dx, p(196.6, 33.1).dy)
      ..cubicTo(
        p(162, 36.4).dx,
        p(162, 36.4).dy,
        p(121, 32.6).dx,
        p(121, 32.6).dy,
        p(84, 35.3).dx,
        p(84, 35.3).dy,
      )
      ..cubicTo(
        p(54, 37.3).dx,
        p(54, 37.3).dy,
        p(24, 34.4).dx,
        p(24, 34.4).dy,
        p(3.4, 32.2).dx,
        p(3.4, 32.2).dy,
      )
      ..lineTo(p(5.1, 20.6).dx, p(5.1, 20.6).dy)
      ..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final t = progress.value;
    if (t <= 0) return;
    canvas.save();
    canvas.clipRect(Rect.fromLTWH(0, 0, size.width * t, size.height));
    canvas.drawPath(strokePath(size), Paint()..color = color);
    canvas.restore();
  }

  @override
  bool shouldRepaint(PkMarkerPainter oldDelegate) =>
      oldDelegate.color != color || oldDelegate.progress != progress;
}
