import Button from '@/components/inputs/Button';
import { PlanCardSkeleton } from './PlanCardSkeleton';
import PlanCard from '@/pages/services/PlanCard';
import { useI18n } from '@/i18n/i18n';
import type { BusinessPlan } from '@/types/businessPlan.type';
import LandingSection from './LandingSection';
import { InvoiceTile } from './illustrations';

interface BusinessSectionProps {
  features: { title: string; description: string }[];
  plans: BusinessPlan[];
  plansLoading?: boolean;
  onContactClick: () => void;
}

/** What a business gets, then what it costs, on the business band. */
const BusinessSection = ({ features, plans, plansLoading, onContactClick }: BusinessSectionProps) => {
  const { t } = useI18n();
  return (
    <LandingSection
      id="business-plans"
      band="business"
      art={<InvoiceTile />}
      title={t('landing.business.title')}
      description={t('landing.business.description')}
      actions={
        <>
          <Button type="button" primary onClick={onContactClick}>
            {t('home.business.request')}
          </Button>
          <Button type="button" variant="secondary" route="/contact">
            {t('landing.business.contactSales')}
          </Button>
        </>
      }
      footer={
        plansLoading || plans.length ? (
          <div>
            <h3 className="type-card-title mb-4">{t('landing.business.plansTitle')}</h3>
            <ul data-reveal-stagger className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
              {plansLoading
                ? Array.from({ length: 3 }).map((_, index) => (
                    <li key={index}>
                      <PlanCardSkeleton />
                    </li>
                  ))
                : plans.map((plan) => (
                    <li key={plan.id}>
                      <PlanCard plan={plan} recommendedLabel={t('plans.mostPopular')} ctaLabel={t('plans.seePricing')} />
                    </li>
                  ))}
            </ul>
          </div>
        ) : null
      }
    >
      <ul data-reveal-stagger className="grid grid-cols-1 border-t border-(--ink)/15 sm:grid-cols-2 sm:gap-x-8">
        {features.map((feature) => (
          <li key={feature.title} className="border-b border-(--ink)/15 py-5">
            <h3 className="text-sm text-(--ink)">{feature.title}</h3>
            <p className="mt-1 text-sm leading-[1.6] text-(--muted)">{feature.description}</p>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
};

export default BusinessSection;
