import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The one layout every landing section below the hero shares: heading, one
 * sentence and an action on the left, the content on the right. Sharing the
 * grid is what lets five different sections read as one page.
 */
const LandingSection = ({
  id,
  title,
  description,
  actions,
  children,
  band = false,
  footer,
}: {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** The grey band; used once on the page. */
  band?: boolean;
  /** Full-width content under both columns. */
  footer?: ReactNode;
}) => (
  <section id={id} className={cn('section-rhythm w-full', band ? 'border-y border-(--line) bg-(--surface)' : 'bg-(--paper)')}>
    <div className="app-container">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <header data-reveal className="lg:col-span-4">
          <h2 className="type-h2 max-w-[18ch]">{title}</h2>
          {description ? <p className="mt-3 max-w-[42ch] text-sm leading-[1.6] text-(--muted)">{description}</p> : null}
          {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
        </header>
        <div data-reveal className="min-w-0 lg:col-span-8 [--reveal-i:1]">{children}</div>
      </div>
      {footer ? <div data-reveal className="mt-12 [--reveal-i:1]">{footer}</div> : null}
    </div>
  </section>
);

export default LandingSection;
