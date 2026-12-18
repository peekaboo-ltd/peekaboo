import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_flutter/src/theme/peekaboo_theme.dart';
import 'package:mobile_flutter/src/widgets/pk_marker.dart';

PkMarkerPainter _painter(WidgetTester tester) =>
    tester
            .widget<CustomPaint>(
              find.descendant(
                of: find.byType(PkMarker),
                matching: find.byType(CustomPaint),
              ),
            )
            .painter!
        as PkMarkerPainter;

Widget _app({required bool reduceMotion}) => MaterialApp(
  theme: buildPeekabooTheme(Brightness.light),
  home: MediaQuery(
    data: MediaQueryData(disableAnimations: reduceMotion),
    child: const Scaffold(
      body: Center(child: PkMarker(child: Text('RWF 12,000'))),
    ),
  ),
);

void main() {
  testWidgets('marker sweeps on after its delay', (tester) async {
    await tester.pumpWidget(_app(reduceMotion: false));
    expect(_painter(tester).progress.value, 0);
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pump(const Duration(milliseconds: 475));
    final mid = _painter(tester).progress.value;
    expect(mid, greaterThan(0));
    expect(mid, lessThan(1));
    await tester.pumpAndSettle();
    expect(_painter(tester).progress.value, 1);
    expect(find.text('RWF 12,000'), findsOneWidget);
  });

  testWidgets('marker is fully drawn on the first frame with reduced motion', (
    tester,
  ) async {
    await tester.pumpWidget(_app(reduceMotion: true));
    expect(_painter(tester).progress.value, 1);
  });

  test('stroke path fills the box it is given', () {
    final bounds = PkMarkerPainter.strokePath(const Size(200, 40)).getBounds();
    expect(bounds.left, lessThan(6));
    expect(bounds.right, greaterThan(195));
    expect(bounds.top, lessThan(6));
    expect(bounds.bottom, greaterThan(34));
  });
}
