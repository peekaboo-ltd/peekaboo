import { describe, expect, it } from 'vitest';
import type { BusinessPlan } from '@/types/businessPlan.type';
import { BillingPeriod, BusinessPlanStatus } from '@/types/businessPlan.type';
import { quoteForVolume, tierRangeShort } from './plan-pricing';

const t = (key: string) => key;

const plan = {
  name: 'Business Growth Plan',
  slug: 'business-growth-plan',
  currency: 'RWF',
  features: [],
  billingPeriod: BillingPeriod.MONTHLY,
  isCustomPricing: false,
  isDefault: true,
  status: BusinessPlanStatus.ACTIVE,
  pricingTiers: {
    tiers: [
      { minQuantity: 0, maxQuantity: 90, pricePerUnit: 1800 },
      { minQuantity: 91, maxQuantity: 135, pricePerUnit: 1700 },
      { minQuantity: 136, maxQuantity: 180, pricePerUnit: 1500 },
      { minQuantity: 181, maxQuantity: 280, pricePerUnit: 1350 },
      { minQuantity: 281, maxQuantity: 380, pricePerUnit: 1150 },
      { minQuantity: 381, maxQuantity: 480, pricePerUnit: 1000 },
      { minQuantity: 481, maxQuantity: null, isCustom: true },
    ],
    overflowRate: 1000,
  },
} as BusinessPlan;

describe('quoteForVolume', () => {
  it('charges the first band rate for a volume inside it', () => {
    expect(quoteForVolume(plan, 90, t).total).toBe(162_000);
  });

  it('charges each band rate only on the deliveries inside that band', () => {
    const quote = quoteForVolume(plan, 100, t);

    expect(quote.total).toBe(179_000);
    expect(quote.perDelivery).toBe(1790);
    expect(quote.row?.tier.pricePerUnit).toBe(1700);
    expect(quote.overflowCount).toBe(0);
  });

  it('adds up the whole ladder at the top of the last priced band', () => {
    expect(quoteForVolume(plan, 480, t).total).toBe(656_000);
  });

  it('leaves volume above the priced bands to be quoted', () => {
    const quote = quoteForVolume(plan, 500, t);

    expect(quote.total).toBeUndefined();
    expect(quote.note).toBe('pricing.volumeQuoted');
  });
});

describe('tierRangeShort', () => {
  it('names a single-quantity band by its number', () => {
    expect(tierRangeShort({ minQuantity: 6, maxQuantity: 6, pricePerUnit: 1500 }, t)).toBe('6');
  });
});
