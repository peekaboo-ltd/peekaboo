import 'dotenv/config';
import { AppDataSource } from '../data-source';
import { BusinessPlan } from '../entities/businessPlan.entity';
import {
  BusinessPlanStatus,
  PricingConfig,
} from '../constants/businessPlan.constants';
import { BillingPeriod } from '../constants/organization.constants';
import logger from '../helpers/logger.helper';

interface BusinessPlanSeed {
  name: string;
  slug: string;
  description: string;
  billingPeriod: BillingPeriod;
  pricePerOrder?: number;
  currency: string;
  features: string[];
  pricingTiers: PricingConfig;
  badge?: string;
  isCustomPricing: boolean;
  isDefault: boolean;
  status: BusinessPlanStatus;
}

/** Rates climb down the same ladder on every volume plan; only the bands differ. */
const VOLUME_RATES = [1800, 1700, 1500, 1350, 1150, 1000];

/** Past the last priced band deliveries continue at the lowest listed rate. */
const OVERFLOW_RATE = 1000;

const formatRwf = (value: number) => value.toLocaleString('en-US');

/**
 * Builds a volume plan's ladder from its band ceilings. Each band's rate is
 * charged only on the deliveries inside that band; the open-ended band on top
 * is quoted by the team.
 */
const volumeLadder = (
  firstMin: number,
  ceilings: number[],
  unit: 'month' | 'week' | 'day',
  customLabel: string,
): { pricingTiers: PricingConfig; features: string[] } => {
  const tiers: PricingConfig['tiers'] = [];
  const features: string[] = [];
  let minQuantity = firstMin;

  ceilings.forEach((maxQuantity, index) => {
    const range =
      minQuantity === maxQuantity
        ? `${minQuantity}`
        : `${minQuantity} – ${maxQuantity}`;
    const label = `${range} deliveries per ${unit}`;
    const pricePerUnit = VOLUME_RATES[index];

    tiers.push({ minQuantity, maxQuantity, pricePerUnit, label });
    features.push(`${label} → ${formatRwf(pricePerUnit)} RWF per delivery`);
    minQuantity = maxQuantity + 1;
  });

  const openLabel = `${minQuantity}+ deliveries per ${unit}`;
  tiers.push({
    minQuantity,
    maxQuantity: null,
    label: openLabel,
    isCustom: true,
  });
  features.push(`${openLabel} → ${customLabel}`);

  return {
    pricingTiers: { tiers, overflowRate: OVERFLOW_RATE },
    features,
  };
};

const monthlyLadder = volumeLadder(
  0,
  [90, 135, 180, 280, 380, 480],
  'month',
  'Custom pricing or plan based on business need',
);
const weeklyLadder = volumeLadder(
  1,
  [23, 34, 45, 70, 95, 120],
  'week',
  'Custom pricing or plan based on business needs',
);
const dailyLadder = volumeLadder(
  1,
  [3, 5, 6, 10, 14, 17],
  'day',
  'Custom pricing or plan based on business needs',
);

const businessPlans: BusinessPlanSeed[] = [
  {
    name: 'Business Growth Plan',
    slug: 'business-growth-plan',
    description: 'Scale your deliveries as your business grows.',
    billingPeriod: BillingPeriod.MONTHLY,
    pricePerOrder: VOLUME_RATES[0],
    currency: 'RWF',
    features: [
      'Monthly volume pricing that follows your growth',
      ...monthlyLadder.features,
    ],
    pricingTiers: monthlyLadder.pricingTiers,
    isCustomPricing: false,
    isDefault: true,
    status: BusinessPlanStatus.ACTIVE,
  },
  {
    name: 'Weekly Boost Plan',
    slug: 'weekly-boost-plan',
    description:
      'Busy week? We’ve got you covered. Designed for promotional campaigns, product launches, or short-term delivery spikes.',
    billingPeriod: BillingPeriod.WEEKLY,
    pricePerOrder: VOLUME_RATES[0],
    currency: 'RWF',
    features: [
      'Weekly packages for campaigns, launches, and delivery spikes',
      ...weeklyLadder.features,
    ],
    pricingTiers: weeklyLadder.pricingTiers,
    badge: 'MOST POPULAR',
    isCustomPricing: false,
    isDefault: false,
    status: BusinessPlanStatus.ACTIVE,
  },
  {
    name: 'Daily Power Pack',
    slug: 'daily-power-pack',
    description:
      'High-demand day? Deliver without limits. Ideal for flash sales, special events, and peak business days.',
    billingPeriod: BillingPeriod.DAILY,
    pricePerOrder: VOLUME_RATES[0],
    currency: 'RWF',
    features: [
      'Daily packages for flash sales, events, and peak days',
      ...dailyLadder.features,
    ],
    pricingTiers: dailyLadder.pricingTiers,
    isCustomPricing: false,
    isDefault: false,
    status: BusinessPlanStatus.ACTIVE,
  },
  {
    name: 'Dedicated Rider Solution',
    slug: 'dedicated-rider-solution',
    description:
      'Your business. Your rider. Full control. For businesses with high and consistent delivery demand, Peekaboo provides a full-time rider assigned exclusively to your operations.',
    billingPeriod: BillingPeriod.MONTHLY,
    currency: 'RWF',
    features: [
      'Full-time rider (12 hours / day)',
      'Priority dispatching',
      'Tailored operational structure',
      'Deliveries within agreed zone',
      'Final pricing depends on working hours, delivery area, and operational requirements',
      'Minimum commitment applies',
    ],
    pricingTiers: {
      tiers: [
        {
          minQuantity: 1,
          maxQuantity: null,
          label: 'Custom monthly pricing',
          isCustom: true,
        },
      ],
    },
    isCustomPricing: true,
    isDefault: false,
    status: BusinessPlanStatus.ACTIVE,
  },
];

async function main() {
  await AppDataSource.initialize();

  const planRepo = AppDataSource.getRepository(BusinessPlan);

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const planData of businessPlans) {
    const existing = await planRepo.findOne({
      where: { name: planData.name },
    });

    if (existing) {
      const needsUpdate =
        existing.slug !== planData.slug ||
        existing.description !== planData.description ||
        existing.billingPeriod !== planData.billingPeriod ||
        existing.pricePerOrder !== planData.pricePerOrder ||
        existing.currency !== planData.currency ||
        JSON.stringify(existing.features || []) !== JSON.stringify(planData.features) ||
        JSON.stringify(existing.pricingTiers || null) !== JSON.stringify(planData.pricingTiers) ||
        existing.badge !== planData.badge ||
        existing.isCustomPricing !== planData.isCustomPricing ||
        existing.isDefault !== planData.isDefault ||
        existing.status !== planData.status;

      if (needsUpdate) {
        await planRepo.save({
          ...existing,
          ...planData,
        });
        logger.success(
          `[seed:business-plans] Updated plan "${planData.name}" with slug "${planData.slug}".`,
        );
        updated++;
        continue;
      }

      logger.info(
        `[seed:business-plans] Plan "${planData.name}" already exists — skipping.`,
      );
      skipped++;
      continue;
    }

    await planRepo.save(planRepo.create(planData));
    logger.success(
      `[seed:business-plans] Created plan "${planData.name}".`,
    );
    created++;
  }

  logger.success(
    `[seed:business-plans] Done. Created: ${created}, Updated: ${updated}, Skipped: ${skipped}.`,
  );

  await AppDataSource.destroy();
}

main().catch(async (err) => {
  logger.error('[seed:business-plans] Failed:', err);
  try {
    if (AppDataSource.isInitialized) await AppDataSource.destroy();
  } catch {
    logger.error('[seed:business-plans] Failed to destroy database:', err);
  }
  process.exit(1);
});
