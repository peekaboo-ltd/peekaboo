import { Bike, Mail, PackageCheck, PackagePlus, Phone } from 'lucide-react';
import { useI18n } from '@/i18n/i18n';
import { WhatsAppIcon, type SizableIcon } from '@/components/icons/brands';
import type { HeroCopy, HowItWorksStep } from './home.types';

interface Feature {
  title: string;
  description: string;
}

interface SupportContact {
  icon: SizableIcon;
  title: string;
  subtitle: string;
  badge: string;
  /** How fast this channel answers, in words. */
  note: string;
  href?: string;
  external?: boolean;
}

interface HomeContent {
  heroCopy: HeroCopy;
  howItWorks: HowItWorksStep[];
  businessFeatures: Feature[];
  supportContacts: SupportContact[];
}

export const useHomeContent = (): HomeContent => {
  const { t } = useI18n();

  const heroCopy: HeroCopy = {
    personalTabLabel: t('home.hero.tab.personal'),
    businessTabLabel: t('home.hero.tab.business'),
    personalTitle1: t('home.hero.personalTitle1'),
    personalTitle2: t('home.hero.personalTitle2'),
    personalSubtitle: t('home.hero.personalSubtitle'),
    businessTitle1: t('home.hero.businessTitle1'),
    businessTitle2: t('home.hero.businessTitle2'),
    businessSubtitle: t('home.hero.businessSubtitle'),
    tryQuickDeliveryLabel: t('home.hero.tryQuickDelivery'),
    quickStartLabel: t('home.hero.quickStart'),
    formTitle: t('home.hero.bookRider'),
    formSubtitle: t('home.hero.formSubtitle'),
    senderLabel: t('home.hero.pickupPhone'),
    senderPlaceholder: '780412884',
    recipientLabel: t('home.hero.recipientPhone'),
    recipientPlaceholder: '788902117',
    continueLabel: t('home.hero.bookDelivery'),
    haveOrderLabel: t('home.hero.haveOrder'),
    trackHereLabel: t('home.hero.trackHere'),
    verifiedRidersLabel: t('home.hero.verifiedRiders'),
    realtimeTrackingLabel: t('home.hero.realtimeTracking'),
    activeCustomersLabel: t('home.stats.activeCustomers').toLowerCase(),
    completedOrdersLabel: t('home.stats.customersWithOrders').toLowerCase(),
    growingCommunityLabel: t('home.hero.community'),
    businessAccountCta: t('home.b2b.cta.contact'),
  };

  const howItWorks: HowItWorksStep[] = [
    {
      step: '01',
      title: t('home.steps.location.title'),
      description: t('home.steps.location.description'),
      icon: PackagePlus,
    },
    {
      step: '02',
      title: t('home.steps.handoff.title'),
      description: t('home.steps.handoff.description'),
      icon: Bike,
    },
    {
      step: '03',
      title: t('home.steps.track.title'),
      description: t('home.steps.track.description'),
      icon: PackageCheck,
    },
  ];

  const businessFeatures: Feature[] = [
    { title: t('home.business.bulk.title'), description: t('home.business.bulk.description') },
    { title: t('landing.business.api.title'), description: t('landing.business.api.description') },
    { title: t('home.business.analytics.title'), description: t('home.business.analytics.description') },
    { title: t('home.business.invoices.title'), description: t('home.business.invoices.description') },
  ];

  const supportContacts: SupportContact[] = [
    {
      icon: WhatsAppIcon,
      title: t('home.support.whatsapp'),
      subtitle: '+250 794 892 784',
      badge: t('home.support.whatsappBadge'),
      note: t('landing.help.reply.whatsapp'),
      href: 'https://wa.me/250794892784?text=Hello%2C%20I%20need%20help%20with%20Peekaboo',
      external: true,
    },
    {
      icon: Phone,
      title: t('home.support.phone'),
      subtitle: '+250 794 892 784',
      badge: t('home.support.live'),
      note: t('landing.help.reply.phone'),
      href: 'tel:+250794892784',
    },
    {
      icon: Mail,
      title: t('home.support.email'),
      subtitle: 'info@peekaboo.co.rw',
      badge: t('home.support.emailBadge'),
      note: t('landing.help.reply.email'),
      href: 'mailto:info@peekaboo.co.rw',
    },
  ];

  return {
    heroCopy,
    howItWorks,
    businessFeatures,
    supportContacts,
  };
};
