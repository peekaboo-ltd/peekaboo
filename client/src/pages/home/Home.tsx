import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGetLandingStatsQuery } from '@/api/queries/landing.queries';
import { useFetchPublicBusinessPlansQuery } from '@/api/queries/businessPlan.queries';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';
import { useHomeContent } from './useHomeContent';
import { useScrollReveal, useSmoothScroll } from './useLandingMotion';
import HeroSection from './components/HeroSection';
import ServicesSection from './components/ServicesSection';
import HowItWorksSection from './components/HowItWorksSection';
import ProofSection from './components/ProofSection';
import BusinessSection from './components/BusinessSection';
import SupportSection from './components/SupportSection';

const Home = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const scrollTo = useSmoothScroll();
  useScrollReveal(mainRef);
  const { data: landingStats } = useGetLandingStatsQuery();
  const { data: businessPlansData, isFetching: isLoadingPlans } =
    useFetchPublicBusinessPlansQuery(undefined);
  const { heroCopy, howItWorks, businessFeatures, supportContacts } = useHomeContent();

  useDocumentTitle(t('home.docTitle'));

  const businessPlans = businessPlansData?.data || [];

  const scrollToForm = () => {
    scrollTo(formRef.current);
  };

  const handleContactNavigation = () => {
    navigate('/contact');
  };

  const handleTrackNavigation = () => {
    navigate('/track');
  };

  return (
    <main ref={mainRef} className="home-page relative min-h-screen w-full overflow-x-clip bg-(--paper)">
      <HeroSection
        formRef={formRef}
        onScrollToForm={scrollToForm}
        landingStats={landingStats}
        heroCopy={heroCopy}
        onContactClick={handleContactNavigation}
        onTrackClick={handleTrackNavigation}
      />

      <ServicesSection />

      <HowItWorksSection steps={howItWorks} onScrollToForm={scrollToForm} />

      <ProofSection landingStats={landingStats} />

      <BusinessSection
        features={businessFeatures}
        plans={businessPlans}
        plansLoading={isLoadingPlans}
        onContactClick={handleContactNavigation}
      />

      <SupportSection contacts={supportContacts} onContactClick={handleContactNavigation} />
    </main>
  );
};

export default Home;
