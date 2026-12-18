/**
 * The four parts of the business, each with one hue that means it
 * everywhere (see DESIGN.md §1.1 and the --hue-* tokens in index.css).
 *
 * send      sending, pickup, the brand          yellow
 * ride      riders, live tracking, on the move  teal
 * business  businesses, plans, organizations   violet
 * money     payments, billing                   periwinkle
 */
export type AreaTone = 'send' | 'ride' | 'business' | 'money';

/** Solid hue, for dots and small marks next to a text label. */
export const AREA_DOT: Record<AreaTone, string> = {
  send: 'bg-(--hue-send)',
  ride: 'bg-(--hue-ride)',
  business: 'bg-(--hue-business)',
  money: 'bg-(--hue-money)',
};

/** Soft tile behind a black icon or drawing. */
export const AREA_TILE: Record<AreaTone, string> = {
  send: 'bg-(--hue-send-tint) text-(--ink)',
  ride: 'bg-(--hue-ride-tint) text-(--ink)',
  business: 'bg-(--hue-business-tint) text-(--ink)',
  money: 'bg-(--hue-money-tint) text-(--ink)',
};

/** CSS values, for SVG and chart props that can't take a class. */
export const AREA_COLOR: Record<AreaTone, { hue: string; tint: string; strong: string }> = {
  send: { hue: 'var(--hue-send)', tint: 'var(--hue-send-tint)', strong: 'var(--hue-send-strong)' },
  ride: { hue: 'var(--hue-ride)', tint: 'var(--hue-ride-tint)', strong: 'var(--hue-ride-strong)' },
  business: { hue: 'var(--hue-business)', tint: 'var(--hue-business-tint)', strong: 'var(--hue-business-strong)' },
  money: { hue: 'var(--hue-money)', tint: 'var(--hue-money-tint)', strong: 'var(--hue-money-strong)' },
};
