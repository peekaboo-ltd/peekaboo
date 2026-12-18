import { useEffect, useRef, useState } from 'react';
import Button from '@/components/inputs/Button';
import { useI18n } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import type { HowItWorksStep } from '../home.types';
import LandingSection from './LandingSection';

interface HowItWorksSectionProps {
  steps: HowItWorksStep[];
  onScrollToForm: () => void;
}

/**
 * The three steps sit on one route, pickup to drop-off. The line draws once
 * when the section comes into view; that is the page's only entrance motion,
 * and it is skipped when the reader prefers reduced motion.
 */
const HowItWorksSection = ({ steps, onScrollToForm }: HowItWorksSectionProps) => {
  const { t } = useI18n();
  const routeRef = useRef<HTMLOListElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const element = routeRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setDrawn(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setDrawn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const line = 'bg-(--ink) transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

  return (
    <LandingSection
      id="how-it-works"
      title={t('home.how.title')}
      description={t('home.how.description')}
      actions={
        <Button type="button" onClick={onScrollToForm}>
          {t('landing.how.action')}
        </Button>
      }
    >
      <ol data-reveal-stagger ref={routeRef} className="relative grid grid-cols-1 md:grid-cols-3 md:gap-8">
        {/* The route across all three stops, from the first dot to the last. */}
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-[5.5px] left-1.5 hidden h-px origin-left md:block md:right-[calc((100%-4rem)/3-6px)]',
            line,
            drawn ? 'scale-x-100' : 'scale-x-0',
          )}
        />
        {steps.map((step, index) => {
          // Pickup in the send hue, the handover with the rider in the ride
          // hue, and the drop-off back in the brand yellow inside a black ring.
          const dot =
            index === 0
              ? 'bg-(--hue-send)'
              : index === steps.length - 1
                ? 'bg-(--hue-send) ring-2 ring-(--ink) ring-offset-2 ring-offset-(--paper)'
                : 'bg-(--hue-ride)';
          return (
            <li key={step.step} className="relative pb-8 pl-8 last:pb-0 md:pb-0 md:pl-0">
              {/* On small screens the route runs down the left edge instead. */}
              {index < steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn('absolute top-3 bottom-0 left-[5.5px] w-px origin-top md:hidden', line, drawn ? 'scale-y-100' : 'scale-y-0')}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-0 left-0 size-3 rounded-full border border-(--ink) md:relative md:block',
                  dot,
                )}
              />
              <p className="text-xs text-(--muted) md:mt-5">{t('landing.how.step', { number: index + 1 })}</p>
              <h3 className="type-h3 mt-1">{step.title}</h3>
              <p className="mt-2 max-w-[36ch] text-sm leading-[1.6] text-(--muted)">{step.description}</p>
            </li>
          );
        })}
      </ol>
    </LandingSection>
  );
};

export default HowItWorksSection;
