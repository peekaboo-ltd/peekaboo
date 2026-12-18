import { useI18n } from '@/i18n/i18n';
import LandingSection from './LandingSection';
import RoutePreviewMap from './RoutePreviewMap';

/** What Peekaboo delivers, as a list rather than a wall of cards. */
const ServicesSection = () => {
  const { t } = useI18n();
  const services = [
    { title: t('home.services.sameDay.title'), description: t('home.services.sameDay.description'), map: true },
    { title: t('home.services.documents.title'), description: t('home.services.documents.description') },
    { title: t('home.services.food.title'), description: t('home.services.food.description') },
    { title: t('home.services.business.title'), description: t('home.services.business.description'), business: true },
    { title: t('home.services.bulk.title'), description: t('home.services.bulk.description'), business: true },
  ];

  return (
    <LandingSection id="services" title={t('landing.services.title')} description={t('home.services.description')}>
      <ul data-reveal-stagger className="border-y border-(--line)">
        {services.map((service) => (
          <li
            key={service.title}
            className="grid grid-cols-1 gap-1 border-b border-(--line) py-5 last:border-b-0 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-8"
          >
            <div>
              <h3 className="text-sm text-(--ink)">{service.title}</h3>
              {service.business ? <p className="mt-0.5 text-xs text-(--muted)">{t('landing.services.businessTag')}</p> : null}
            </div>
            <div className="flex items-start justify-between gap-6">
              <p className="max-w-[52ch] text-sm leading-[1.6] text-(--muted)">{service.description}</p>
              {service.map ? <RoutePreviewMap className="hidden h-[56px] w-[136px] shrink-0 lg:block" /> : null}
            </div>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
};

export default ServicesSection;
