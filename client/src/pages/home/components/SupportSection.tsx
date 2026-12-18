import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import type { SizableIcon } from '@/components/icons/brands';
import { useI18n } from '@/i18n/i18n';
import LandingSection from './LandingSection';
import { ChatTile } from './illustrations';

interface SupportContact {
  icon: SizableIcon;
  title: string;
  subtitle: string;
  badge: string;
  /** How fast this channel answers, in words. */
  note?: string;
  href?: string;
  external?: boolean;
}

interface SupportSectionProps {
  contacts: SupportContact[];
  onContactClick?: () => void;
}

/** Ways to reach a person, then answers to what people ask most. */
const SupportSection = ({ contacts }: SupportSectionProps) => {
  const { t } = useI18n();
  const faqs = [
    { question: t('home.support.trackQuestion'), answer: t('landing.faq.track'), link: { to: '/track', label: t('home.quick.track.title') } },
    { question: t('home.support.costQuestion'), answer: t('landing.faq.cost'), link: { to: '/services', label: t('nav.services') } },
    { question: t('home.support.coverageQuestion'), answer: t('landing.faq.coverage') },
    { question: t('home.support.riderQuestion'), answer: t('landing.faq.rider'), link: { to: '/contact', label: t('landing.help.contact') } },
    { question: t('home.support.recurringQuestion'), answer: t('landing.faq.recurring') },
    { question: t('home.support.invoiceQuestion'), answer: t('landing.faq.invoice') },
  ];

  return (
    <LandingSection
      id="support"
      title={t('landing.help.title')}
      description={t('landing.help.description')}
      art={<ChatTile />}
      actions={
        <Link to="/contact" className="text-sm text-(--ink) underline underline-offset-4 hover:no-underline">
          {t('landing.help.contact')}
        </Link>
      }
    >
      <ul data-reveal-stagger className="grid grid-cols-1 border-t border-(--line) sm:grid-cols-3 sm:gap-x-8">
        {contacts.map((contact) => {
          const Icon = contact.icon;
          return (
            <li key={contact.title} className="border-b border-(--line)">
              <a
                href={contact.href}
                target={contact.external ? '_blank' : undefined}
                rel={contact.external ? 'noopener noreferrer' : undefined}
                className="group flex h-full items-start gap-3 py-5"
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-(--ink)" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm text-(--ink) group-hover:underline group-hover:underline-offset-4">{contact.title}</span>
                  <span className="block truncate text-sm text-(--muted)">{contact.subtitle}</span>
                  <span className="mt-1 block text-xs text-(--muted)">{contact.note ?? contact.badge}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      <h3 className="type-card-title mt-10 mb-2">{t('landing.help.faq')}</h3>
      <div className="border-t border-(--line)">
        {faqs.map((faq) => (
          <details key={faq.question} className="group border-b border-(--line)">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm text-(--ink) [&::-webkit-details-marker]:hidden">
              {faq.question}
              <ChevronDown
                className="size-4 shrink-0 text-(--muted) transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <div className="max-w-[60ch] pb-5 text-sm leading-[1.6] text-(--muted)">
              <p>{faq.answer}</p>
              {faq.link ? (
                <Link to={faq.link.to} className="mt-2 inline-block text-(--ink) underline underline-offset-4 hover:no-underline">
                  {faq.link.label}
                </Link>
              ) : null}
            </div>
          </details>
        ))}
      </div>
    </LandingSection>
  );
};

export default SupportSection;
