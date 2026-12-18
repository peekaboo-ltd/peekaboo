import 'package:flutter/material.dart';

import '../i18n/localizations.dart';
import '../theme/tokens.dart';

/// Status meaning ported from client/src/components/inputs/StatusBadge.tsx.
enum PkBadgeKind { active, completed, pending, failed, inactive }

const _completedStatuses = {
  'COMPLETED',
  'BILLING_PAID',
  'ACCEPTED',
  'DELIVERED',
  'PAID',
  'PAYMENT_DEFERRED',
  'SUCCESSFUL',
  'ACTIVE',
};
const _pendingStatuses = {'CONFIRMED', 'PENDING', 'WAITING', 'PROCESSING'};
const _activeStatuses = {'IN_TRANSIT', 'IN_PROGRESS', 'ASSIGNED'};
const _failedStatuses = {'CANCELLED', 'REJECTED', 'FAILED', 'SUSPENDED'};

/// Shared status map covering assignment and order statuses, so the list
/// card, detail screen, and activity feed render the same chips.
PkBadgeKind statusKind(String? status) {
  if (status == null || status.isEmpty) return PkBadgeKind.inactive;
  if (_completedStatuses.contains(status)) return PkBadgeKind.completed;
  if (_pendingStatuses.contains(status)) return PkBadgeKind.pending;
  if (_activeStatuses.contains(status)) return PkBadgeKind.active;
  if (_failedStatuses.contains(status)) return PkBadgeKind.failed;
  return PkBadgeKind.inactive;
}

/// Translated status label (`status.*` keys shared with the client).
String statusLabel(Translate t, String? status) {
  return t('status.${(status ?? 'inactive').toLowerCase()}');
}

/// Status label matching the client's StatusBadge: a solid green, slate,
/// amber, red or grey fill ([PkStatusColors]) with white text, 4px corners,
/// 12/400 text and a 12px icon. Icon and label always carry the meaning.
class PkBadge extends StatelessWidget {
  final String text;
  final PkBadgeKind kind;

  const PkBadge({super.key, required this.text, required this.kind});

  /// Badge for a raw API status code (assignment or order).
  factory PkBadge.status(String? code, Translate t) {
    return PkBadge(text: statusLabel(t, code), kind: statusKind(code));
  }

  @override
  Widget build(BuildContext context) {

    final IconData icon;
    Color fill;
    Color fg;

    switch (kind) {
      case PkBadgeKind.active:
        icon = Icons.autorenew;
        fill = PkStatusColors.progress;
        fg = PkStatusColors.on;
      case PkBadgeKind.completed:
        icon = Icons.check;
        fill = PkStatusColors.done;
        fg = PkStatusColors.on;
      case PkBadgeKind.pending:
        icon = Icons.schedule;
        fill = PkStatusColors.waiting;
        fg = PkStatusColors.on;
      case PkBadgeKind.failed:
        icon = Icons.close;
        fill = PkStatusColors.failed;
        fg = PkStatusColors.on;
      case PkBadgeKind.inactive:
        icon = Icons.circle_outlined;
        fill = PkStatusColors.neutral;
        fg = PkStatusColors.on;
    }

    return Container(
      height: 24,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        color: fill,
        borderRadius: BorderRadius.circular(PkSpace.radiusBadge),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: fg),
          const SizedBox(width: 6),
          Text(
            text,
            style: TextStyle(
              fontFamily: PkType.family,
              fontWeight: PkType.regular,
              fontSize: 12,
              height: 1.4,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}
