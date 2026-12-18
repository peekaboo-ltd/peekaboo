import { useI18n } from '@/i18n/i18n';
import type { LandingStats } from '@/types/landing.type';
import { formatNumbers } from '@/utils/strings.util';
import LandingSection from './LandingSection';
import { MotoTile } from './illustrations';

/** Live numbers from the platform, and the three promises behind them. */
const ProofSection = ({ landingStats }: { landingStats?: LandingStats }) => {
  const { t } = useI18n();
  const stats = landingStats
    ? [
        { label: t('home.stats.activeCustomers'), value: landingStats.activeCustomers },
        { label: t('home.stats.customersWithOrders'), value: landingStats.customersWithOrders },
      ].filter((stat) => stat.value > 0)
    : [];
  const promises = [
    { title: t('landing.proof.riders.title'), description: t('landing.proof.riders.description') },
    { title: t('landing.proof.photo.title'), description: t('landing.proof.photo.description') },
    { title: t('landing.proof.pay.title'), description: t('landing.proof.pay.description') },
  ];

  return (
    <LandingSection band="ride" title={t('landing.proof.title')} description={t('landing.proof.description')} art={<MotoTile />}>
      {stats.length ? (
        <dl className="mb-10 grid grid-cols-2 gap-8">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dd className="tabular text-[clamp(2rem,1.5rem+2vw,3rem)] leading-none font-normal text-(--ink)">
                {formatNumbers(stat.value)}
              </dd>
              <dt className="mt-2 text-sm text-(--muted)">{stat.label}</dt>
            </div>
          ))}
        </dl>
      ) : null}
      <ul data-reveal-stagger className="grid grid-cols-1 border-t border-(--ink)/15 sm:grid-cols-3 sm:gap-8">
        {promises.map((promise) => (
          <li key={promise.title} className="border-b border-(--ink)/15 py-5 sm:border-b-0">
            <h3 className="text-sm text-(--ink)">{promise.title}</h3>
            <p className="mt-1 text-sm leading-[1.6] text-(--muted)">{promise.description}</p>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
};

export default ProofSection;
