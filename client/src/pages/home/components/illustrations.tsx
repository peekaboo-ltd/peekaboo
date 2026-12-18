import { cn } from '@/lib/utils';
import { AREA_TILE, type AreaTone } from '@/lib/areaTone';

/**
 * Four flat drawings for the landing page, one per section that has room
 * for one. Each sits on its area's tint, uses its hue for one or two shapes
 * and black for line work, and keeps strokes at 2px so they read as part of
 * the same hand as the route line and the hero marker. Decorative: hidden
 * from assistive tech, because the copy beside them says the same thing.
 */

/** On a band of the same tint the tile takes paper, or it would vanish. */
const Tile = ({
  tone,
  onBand = false,
  className,
  children,
}: {
  tone: AreaTone;
  onBand?: boolean;
  className?: string;
  children: React.ReactNode;
}) => (
  <div
    aria-hidden="true"
    className={cn('w-36 overflow-hidden rounded-(--radius-card) sm:w-40', onBand ? 'bg-(--paper)' : AREA_TILE[tone], className)}
  >
    <svg viewBox="0 0 160 112" className="block h-auto w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  </div>
);

const INK = 'var(--ink)';
const PAPER = 'var(--paper)';

/** A parcel leaving at speed: sending, on the send tint. */
export const ParcelTile = ({ className }: { className?: string }) => (
  <Tile tone="send" className={className}>
    <path d="M22 52h18M16 64h24M24 76h16" stroke={INK} strokeWidth="2" />
    <path d="M56 46l12-14h56l-12 14z" fill="var(--hue-send)" stroke={INK} strokeWidth="2" />
    <path d="M112 46l12-14v44l-12 14z" fill={PAPER} stroke={INK} strokeWidth="2" />
    <rect x="56" y="46" width="56" height="44" fill="var(--hue-send)" stroke={INK} strokeWidth="2" />
    <path d="M84 46v44M76 32l-8 14M90 46l12-14" stroke={INK} strokeWidth="2" />
    <path d="M70 76h10" stroke={INK} strokeWidth="2" />
  </Tile>
);

/** A moto on the route between two stops: riders, on the ride tint. */
export const MotoTile = ({ className }: { className?: string }) => (
  <Tile tone="ride" onBand className={className}>
    <path d="M14 100c40 0 96 2 112-22s10-42 18-52" stroke={INK} strokeWidth="2" strokeDasharray="2 6" />
    <circle cx="14" cy="100" r="6" fill="var(--hue-send)" stroke={INK} strokeWidth="2" />
    <circle cx="144" cy="24" r="6" fill="var(--hue-ride)" stroke={INK} strokeWidth="2" />
    <circle cx="52" cy="82" r="10" fill={PAPER} stroke={INK} strokeWidth="2" />
    <circle cx="104" cy="82" r="10" fill={PAPER} stroke={INK} strokeWidth="2" />
    <path d="M104 82L94 54h-7M90 54h8" stroke={INK} strokeWidth="2" />
    <path d="M52 82l8-14h34l4 14z" fill="var(--hue-ride)" stroke={INK} strokeWidth="2" />
    <path d="M58 66h22" stroke={INK} strokeWidth="2" />
    <path d="M70 47l-2 17M69 52l20 2" stroke={INK} strokeWidth="2" />
    <circle cx="71" cy="40" r="7" fill="var(--hue-ride)" stroke={INK} strokeWidth="2" />
    <circle cx="97" cy="64" r="2.5" fill="var(--hue-send)" stroke={INK} strokeWidth="1.5" />
  </Tile>
);

/** A statement with a paid stamp: businesses, on the business tint. */
export const InvoiceTile = ({ className }: { className?: string }) => (
  <Tile tone="business" onBand className={className}>
    <rect x="46" y="16" width="62" height="80" rx="4" fill="var(--hue-business-tint)" stroke={INK} strokeWidth="2" />
    <path d="M56 32h26M56 44h42M56 54h42M56 64h30" stroke={INK} strokeWidth="2" />
    <path d="M56 80h20" stroke="var(--hue-business)" strokeWidth="2" />
    <circle cx="108" cy="84" r="15" fill="var(--hue-business)" stroke={INK} strokeWidth="2" />
    <path d="M101 84l5 5 9-10" stroke="#ffffff" strokeWidth="2" />
  </Tile>
);

/** Two speech bubbles: a person answers. Help is the brand speaking, so send. */
export const ChatTile = ({ className }: { className?: string }) => (
  <Tile tone="send" className={className}>
    <path d="M28 26h64a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H52l-14 12V66h-10a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6z" fill={PAPER} stroke={INK} strokeWidth="2" />
    <circle cx="46" cy="46" r="2.5" fill={INK} />
    <circle cx="60" cy="46" r="2.5" fill={INK} />
    <circle cx="74" cy="46" r="2.5" fill={INK} />
    <path d="M78 58h50a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6h-4v10l-12-10H78a6 6 0 0 1-6-6V64a6 6 0 0 1 6-6z" fill="var(--hue-send)" stroke={INK} strokeWidth="2" />
    <path d="M86 70h32M86 78h20" stroke={INK} strokeWidth="2" />
  </Tile>
);
