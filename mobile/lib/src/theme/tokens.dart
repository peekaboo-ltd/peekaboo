import 'package:flutter/material.dart';

/// Peekaboo design tokens for Flutter. The visual source of truth is the
/// implemented client UI (`client/src/index.css` and its components); the
/// values below are that system's tokens, ported 1:1.
///
/// Black structure, colour by area: nav, buttons, selection and text stay
/// black and white, and colour comes from four area hues ([PkHues]) that each
/// name one part of the business everywhere (send, ride, business, money).
/// Hues are fills, dots, tiles and lines, never body text on paper.
/// Consequence colour (danger/approve/warning/info) is spent only where
/// something failed, is about to be destroyed, or has been resolved. Light uses Tailwind 700s (red/green/yellow); dark
/// uses the 400s so they hold contrast on black. DM Sans only, 400 default / 500 ceiling, no gradients,
/// press = full-surface inset overlay (never a transform), borders over
/// shadows (only menus/popovers/modals cast one).
class PkConsequence {
  final Color main;
  final Color strong;
  final Color surface;
  final Color line;

  const PkConsequence({
    required this.main,
    required this.strong,
    required this.surface,
    required this.line,
  });
}

/// The four parts of the business that carry a hue.
enum PkArea { send, ride, business, money }

/// One area hue: [hue] for fills and dots, [tint] for tiles and bands,
/// [strong] for lines and icons drawn on paper (>= 3:1), [on] for text on
/// the hue fill.
class PkHue {
  final Color hue;
  final Color tint;
  final Color strong;
  final Color on;

  const PkHue({
    required this.hue,
    required this.tint,
    required this.strong,
    required this.on,
  });
}

/// The four areas, matching `--hue-*` in client/src/index.css.
/// send = sending, pickup, the brand; ride = riders, live, on the move;
/// business = businesses and plans; money = payments and earnings.
class PkHues {
  final PkHue send;
  final PkHue ride;
  final PkHue business;
  final PkHue money;

  const PkHues({
    required this.send,
    required this.ride,
    required this.business,
    required this.money,
  });

  PkHue of(PkArea area) => switch (area) {
    PkArea.send => send,
    PkArea.ride => ride,
    PkArea.business => business,
    PkArea.money => money,
  };

  static const light = PkHues(
    send: PkHue(
      hue: Color(0xFFFFC83D),
      tint: Color(0xFFFFEDB3),
      strong: Color(0xFFA67C00),
      on: Color(0xFF000000),
    ),
    ride: PkHue(
      hue: Color(0xFF2ED3BE),
      tint: Color(0xFFCDF3EC),
      strong: Color(0xFF0E9C89),
      on: Color(0xFF000000),
    ),
    business: PkHue(
      hue: Color(0xFF7A4DF5),
      tint: Color(0xFFE8DFFF),
      strong: Color(0xFF7A4DF5),
      on: Color(0xFFFFFFFF),
    ),
    money: PkHue(
      hue: Color(0xFF7C94F4),
      tint: Color(0xFFDFE5FD),
      strong: Color(0xFF5470E8),
      on: Color(0xFF000000),
    ),
  );

  /// Same hues on black; tints sink into the ground, strong lifts to the hue.
  static const dark = PkHues(
    send: PkHue(
      hue: Color(0xFFFFC83D),
      tint: Color(0xFF2E240B),
      strong: Color(0xFFFFC83D),
      on: Color(0xFF000000),
    ),
    ride: PkHue(
      hue: Color(0xFF2ED3BE),
      tint: Color(0xFF082622),
      strong: Color(0xFF2ED3BE),
      on: Color(0xFF000000),
    ),
    business: PkHue(
      hue: Color(0xFF7A4DF5),
      tint: Color(0xFF1B1136),
      strong: Color(0xFFA585FF),
      on: Color(0xFFFFFFFF),
    ),
    money: PkHue(
      hue: Color(0xFF7C94F4),
      tint: Color(0xFF191E31),
      strong: Color(0xFF7C94F4),
      on: Color(0xFF000000),
    ),
  );
}

/// Status label fills, the same in light and dark mode: the standard green,
/// slate, amber, red and grey, each solid with white text (>= 4.5:1).
class PkStatusColors {
  static const done = Color(0xFF2F7D3A);
  static const progress = Color(0xFF475569);
  static const waiting = Color(0xFFB45309);
  static const failed = Color(0xFFB91C1C);
  static const neutral = Color(0xFF6B7280);
  static const on = Color(0xFFFFFFFF);
}

class PkTokens {
  final Brightness brightness;

  final Color paper;
  final Color ink;
  final Color surface;
  final Color surfaceHover;
  final Color surfaceSunken;
  final Color line;
  final Color lineStrong;
  final Color muted;
  final Color mutedWeak;
  final Color disabledFg;
  final Color pressOnInk;
  final Color pressOnPaper;
  final Color overlay;
  final List<BoxShadow> shadowMenu;
  final List<BoxShadow> shadowModal;
  final PkConsequence danger;
  final PkConsequence approve;
  final PkConsequence warning;
  final PkConsequence info;
  final Color onConsequence;
  final PkHues hues;

  const PkTokens._({
    required this.brightness,
    required this.paper,
    required this.ink,
    required this.surface,
    required this.surfaceHover,
    required this.surfaceSunken,
    required this.line,
    required this.lineStrong,
    required this.muted,
    required this.mutedWeak,
    required this.disabledFg,
    required this.pressOnInk,
    required this.pressOnPaper,
    required this.overlay,
    required this.shadowMenu,
    required this.shadowModal,
    required this.danger,
    required this.approve,
    required this.warning,
    required this.info,
    required this.onConsequence,
    required this.hues,
  });

  factory PkTokens.light() => const PkTokens._(
    brightness: Brightness.light,
    paper: Color(0xFFFFFFFF),
    ink: Color(0xFF000000),
    surface: Color(0xFFF3F3F3),
    surfaceHover: Color(0xFFE2E2E2),
    surfaceSunken: Color(0xFFFAFAFA),
    line: Color(0xFFE2E2E2),
    lineStrong: Color(0xFFAFAFAF),
    muted: Color(0xFF6E6E6E),
    mutedWeak: Color(0xFF757575),
    disabledFg: Color(0xFFAFAFAF),
    pressOnInk: Color.fromRGBO(255, 255, 255, 0.22),
    pressOnPaper: Color.fromRGBO(0, 0, 0, 0.10),
    overlay: Color.fromRGBO(0, 0, 0, 0.60),
    shadowMenu: [
      BoxShadow(
        offset: Offset(0, 4),
        blurRadius: 16,
        color: Color.fromRGBO(0, 0, 0, 0.16),
      ),
    ],
    shadowModal: [
      BoxShadow(
        offset: Offset(0, 8),
        blurRadius: 40,
        color: Color.fromRGBO(0, 0, 0, 0.24),
      ),
    ],
    danger: PkConsequence(
      main: Color(0xFFB91C1C),
      strong: Color(0xFF991B1B),
      surface: Color(0xFFFEF2F2),
      line: Color(0xFFFECACA),
    ),
    approve: PkConsequence(
      main: Color(0xFF15803D),
      strong: Color(0xFF166534),
      surface: Color(0xFFF0FDF4),
      line: Color(0xFFBBF7D0),
    ),
    warning: PkConsequence(
      main: Color(0xFFA16207),
      strong: Color(0xFF854D0E),
      surface: Color(0xFFFEFCE8),
      line: Color(0xFFFEF08A),
    ),
    info: PkConsequence(
      main: Color(0xFF1D4ED8),
      strong: Color(0xFF1E40AF),
      surface: Color(0xFFEFF6FF),
      line: Color(0xFFBFDBFE),
    ),
    onConsequence: Color(0xFFFFFFFF),
    hues: PkHues.light,
  );

  factory PkTokens.dark() => const PkTokens._(
    brightness: Brightness.dark,
    paper: Color(0xFF000000),
    ink: Color(0xFFFFFFFF),
    surface: Color(0xFF141414),
    surfaceHover: Color(0xFF232323),
    surfaceSunken: Color(0xFF0A0A0A),
    line: Color(0xFF2E2E2E),
    lineStrong: Color(0xFF5E5E5E),
    muted: Color(0xFFA3A3A3),
    mutedWeak: Color(0xFF8F8F8F),
    disabledFg: Color(0xFF5E5E5E),
    // Overlays do NOT flip with theme — chosen by the surface the
    // control sits on.
    pressOnInk: Color.fromRGBO(255, 255, 255, 0.22),
    pressOnPaper: Color.fromRGBO(0, 0, 0, 0.10),
    overlay: Color.fromRGBO(0, 0, 0, 0.72),
    shadowMenu: [
      BoxShadow(
        offset: Offset(0, 4),
        blurRadius: 16,
        color: Color.fromRGBO(0, 0, 0, 0.55),
      ),
    ],
    shadowModal: [
      BoxShadow(
        offset: Offset(0, 8),
        blurRadius: 40,
        color: Color.fromRGBO(0, 0, 0, 0.70),
      ),
    ],
    danger: PkConsequence(
      main: Color(0xFFF87171),
      strong: Color(0xFFFCA5A5),
      surface: Color(0xFF1C1011),
      line: Color(0xFF4C1D1D),
    ),
    approve: PkConsequence(
      main: Color(0xFF4ADE80),
      strong: Color(0xFF86EFAC),
      surface: Color(0xFF0C1A10),
      line: Color(0xFF14532D),
    ),
    warning: PkConsequence(
      main: Color(0xFFFACC15),
      strong: Color(0xFFFDE047),
      surface: Color(0xFF1C1A08),
      line: Color(0xFF543F0B),
    ),
    info: PkConsequence(
      main: Color(0xFF60A5FA),
      strong: Color(0xFF93C5FD),
      surface: Color(0xFF0D1526),
      line: Color(0xFF1E3A5F),
    ),
    onConsequence: Color(0xFF000000),
    hues: PkHues.dark,
  );

  /// Inverted ground matching the client's `.invert-surface`: on a light
  /// page the ground goes black, on a dark page it goes white.
  factory PkTokens.inverted(Brightness page) {
    final base = page == Brightness.dark ? PkTokens.light() : PkTokens.dark();
    if (page == Brightness.dark) {
      return PkTokens._(
        brightness: Brightness.light,
        paper: const Color(0xFFFFFFFF),
        ink: const Color(0xFF000000),
        surface: const Color(0xFFF3F3F3),
        surfaceHover: const Color(0xFFE2E2E2),
        surfaceSunken: base.surfaceSunken,
        line: const Color(0xFFE2E2E2),
        lineStrong: base.lineStrong,
        muted: const Color(0xFF6E6E6E),
        mutedWeak: base.mutedWeak,
        disabledFg: base.disabledFg,
        pressOnInk: base.pressOnInk,
        pressOnPaper: base.pressOnPaper,
        overlay: base.overlay,
        shadowMenu: base.shadowMenu,
        shadowModal: base.shadowModal,
        danger: base.danger,
        approve: base.approve,
        warning: base.warning,
        info: base.info,
        onConsequence: base.onConsequence,
        hues: PkHues.light,
      );
    }
    return PkTokens._(
      brightness: Brightness.dark,
      paper: const Color(0xFF000000),
      ink: const Color(0xFFFFFFFF),
      surface: const Color(0xFF1A1A1A),
      surfaceHover: const Color(0xFF2B2B2B),
      surfaceSunken: base.surfaceSunken,
      line: const Color(0xFF2E2E2E),
      lineStrong: base.lineStrong,
      muted: const Color(0xFFA3A3A3),
      mutedWeak: base.mutedWeak,
      disabledFg: base.disabledFg,
      pressOnInk: base.pressOnInk,
      pressOnPaper: base.pressOnPaper,
      overlay: base.overlay,
      shadowMenu: base.shadowMenu,
      shadowModal: base.shadowModal,
      danger: base.danger,
      approve: base.approve,
      warning: base.warning,
      info: base.info,
      onConsequence: base.onConsequence,
      hues: PkHues.dark,
    );
  }

  bool get isDark => brightness == Brightness.dark;
}

/// Type scale ported from DESIGN.md §3.2. Compose these roles — never an
/// ad-hoc size. 400 is the default, 500 the ceiling, 300 only at display
/// sizes. 12px is the floor. No letter-spacing anywhere.
class PkType {
  final PkTokens t;

  const PkType(this.t);

  static const family = 'DM Sans';
  static const regular = FontWeight.w400;
  static const medium = FontWeight.w500;
  static const light = FontWeight.w300;

  TextStyle get display => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 32,
    height: 1.08,
    color: t.ink,
  );

  TextStyle get h2 => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 24,
    height: 1.16,
    color: t.ink,
  );

  TextStyle get h3 => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 20,
    height: 1.3,
    color: t.ink,
  );

  TextStyle get pageTitle => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 22,
    height: 1.25,
    color: t.ink,
  );

  TextStyle get cardTitle => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 16,
    height: 1.4,
    color: t.ink,
  );

  TextStyle get metric => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 28,
    height: 1.1,
    color: t.ink,
    fontFeatures: const [FontFeature.tabularFigures()],
  );

  TextStyle get body => TextStyle(
    fontFamily: family,
    fontWeight: regular,
    fontSize: 16,
    height: 1.6,
    color: t.ink,
  );

  TextStyle get bodySm => TextStyle(
    fontFamily: family,
    fontWeight: regular,
    fontSize: 14,
    height: 1.55,
    color: t.ink,
  );

  TextStyle get label => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 14,
    height: 1.2,
    color: t.ink,
  );

  TextStyle get meta => TextStyle(
    fontFamily: family,
    fontWeight: regular,
    fontSize: 13,
    height: 1.5,
    color: t.muted,
  );

  TextStyle get eyebrow => TextStyle(
    fontFamily: family,
    fontWeight: medium,
    fontSize: 12,
    height: 1.4,
    color: t.muted,
  );

  /// Tabular figures for money, phone numbers, and counters (§3.1).
  TextStyle tabular(TextStyle base) =>
      base.copyWith(fontFeatures: const [FontFeature.tabularFigures()]);
}

/// Spacing scale (4px base), radii, and control heights (DESIGN.md §4).
class PkSpace {
  static const double s4 = 4;
  static const double s8 = 8;
  static const double s12 = 12;
  static const double s16 = 16;
  static const double s20 = 20;
  static const double s24 = 24;
  static const double s32 = 32;
  static const double s40 = 40;
  static const double s48 = 48;

  static const double radiusControl = 8;
  static const double radiusCard = 8;
  static const double radiusPill = 999;

  /// Status labels: a small label, not a pill (matches --radius-badge).
  static const double radiusBadge = 4;

  static const double controlSm = 36;
  static const double controlMd = 40;
  static const double controlLg = 44;
}

/// Motion tokens measured from Uber (DESIGN.md §5).
class PkMotion {
  static const Curve easeFlat = Curves.linear;
  static const Cubic easeMenu = Cubic(0.2, 0.8, 0.4, 1);
  static const Cubic easeGlide = Cubic(0.22, 1, 0.36, 1);

  static const Duration durMenu = Duration(milliseconds: 100);
  static const Duration durState = Duration(milliseconds: 200);
  static const Duration durSweep = Duration(milliseconds: 500);
}

extension PkContext on BuildContext {
  PkTokens get tokens => Theme.of(this).brightness == Brightness.dark
      ? PkTokens.dark()
      : PkTokens.light();

  PkType get type => PkType(tokens);
}
