import { AREA_DOT, type AreaTone } from '@/lib/areaTone';
import { Fragment, type ReactNode } from 'react';
import { DetailPageSkeleton, InlineSkeleton } from '@/components/skeletons';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/*
 * Page structure for the signed-in app. Every page is a PageHeader followed by
 * Sections; detail pages put those Sections in a DetailLayout and describe a
 * record with KeyValueList. Nothing here adds eyebrows, icon tiles or stat-card
 * rows: hierarchy comes from size, spacing and the muted color.
 */

export interface Crumb {
  label: ReactNode;
  to?: string;
}

export const InternalPage = ({ children, className }: { children: ReactNode; className?: string }) => (
  <main className={cn('flex w-full flex-col gap-5', className)}>{children}</main>
);

interface PageHeaderProps {
  title: ReactNode;
  /** Trail back to the parent list. The last crumb is the page itself and is omitted. */
  breadcrumbs?: Crumb[];
  /** Status badge, shown once, next to the title. */
  status?: ReactNode;
  /** One line of facts under the title: amount, date, owner. */
  facts?: ReactNode;
  /** Only for text that tells the user something they can act on. */
  description?: ReactNode;
  /** Right-aligned; put the primary action last. */
  actions?: ReactNode;
  className?: string;
}

export const PageHeader = ({ title, breadcrumbs, status, facts, description, actions, className }: PageHeaderProps) => (
  <header className={cn('flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between', className)}>
    <div className="min-w-0">
      {breadcrumbs?.length ? (
        <nav aria-label="Breadcrumb" className="mb-1">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-(--muted)">
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={index}>
                <li>
                  {crumb.to ? (
                    <Link to={crumb.to} className="rounded-sm hover:text-(--ink) hover:underline">
                      {crumb.label}
                    </Link>
                  ) : (
                    crumb.label
                  )}
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3" />
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="type-page-title break-words">{title}</h1>
        {status}
      </div>
      {facts ? <div className="mt-1 text-sm text-(--muted)">{facts}</div> : null}
      {description ? <p className="mt-1 max-w-[68ch] text-sm text-(--muted)">{description}</p> : null}
    </div>
    {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
);

interface SectionProps {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Drop the body padding, e.g. for a table or a map that runs to the edge. */
  flush?: boolean;
}

export const Section = ({ title, description, actions, children, className, contentClassName, flush }: SectionProps) => (
  <section className={cn('card-framed overflow-hidden', className)}>
    {title || actions ? (
      <header className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-1">
        <div className="min-w-0">
          {title ? <h2 className="type-card-title">{title}</h2> : null}
          {description ? <p className="mt-0.5 text-xs text-(--muted)">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
    ) : null}
    <div className={cn(flush ? '' : 'px-4 pt-2 pb-4', contentClassName)}>{children}</div>
  </section>
);

export interface KeyValueItem {
  label: ReactNode;
  value: ReactNode;
  /** Span the whole row in the grid layout (long text such as notes). */
  wide?: boolean;
}

const isEmpty = (value: ReactNode) => value === null || value === undefined || value === '' || value === false;

export const KeyValueList = ({
  items,
  layout = 'rows',
  hideEmpty = true,
  className,
}: {
  items: KeyValueItem[];
  layout?: 'rows' | 'grid';
  /** Omit rows without a value instead of printing a dash. */
  hideEmpty?: boolean;
  className?: string;
}) => {
  const visible = hideEmpty ? items.filter((item) => !isEmpty(item.value)) : items;
  if (!visible.length) return null;

  if (layout === 'grid') {
    return (
      <dl className={cn('grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2', className)}>
        {visible.map((item, index) => (
          <div key={index} className={cn('min-w-0', item.wide && 'sm:col-span-2')}>
            <dt className="text-xs text-(--muted)">{item.label}</dt>
            <dd className="mt-0.5 text-sm break-words">{isEmpty(item.value) ? '—' : item.value}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <dl className={cn('divide-y divide-(--line)', className)}>
      {visible.map((item, index) => (
        <div key={index} className="grid grid-cols-[minmax(7rem,38%)_1fr] gap-3 py-2 first:pt-0 last:pb-0">
          <dt className="text-xs leading-5 text-(--muted)">{item.label}</dt>
          <dd className="min-w-0 text-sm break-words">{isEmpty(item.value) ? '—' : item.value}</dd>
        </div>
      ))}
    </dl>
  );
};

/** Main column plus a narrower side column; stacks on small screens. */
export const DetailLayout = ({ main, side, className }: { main: ReactNode; side?: ReactNode; className?: string }) =>
  side ? (
    <div className={cn('grid grid-cols-1 items-start gap-5 lg:grid-cols-12', className)}>
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">{main}</div>
      <aside className="flex min-w-0 flex-col gap-5 lg:col-span-4">{side}</aside>
    </div>
  ) : (
    <div className={cn('flex flex-col gap-5', className)}>{main}</div>
  );

/** Loading, not-found and error state shared by every detail page. */
export const DetailState = ({
  loading,
  message,
  action,
}: {
  loading?: boolean;
  message: ReactNode;
  action?: ReactNode;
}) =>
  loading ? (
    <DetailPageSkeleton label={typeof message === 'string' ? message : undefined} />
  ) : (
    <InternalPage className="min-h-[40vh] items-start justify-center">
      <p className="text-sm text-(--muted)">{message}</p>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </InternalPage>
  );

export interface StatItem {
  label: ReactNode;
  value: ReactNode;
  /** Makes the number a link to the list it counts. */
  to?: string;
  /** A second, quieter line under the number, e.g. the amount behind a count. */
  hint?: ReactNode;
  /** The area this number belongs to, when it differs from the strip's. */
  tone?: AreaTone;
}

/**
 * A single row of plain numbers. No icons, trends or sparklines. While
 * `loading`, labels stay and each number is a placeholder, so a zero is never
 * shown for data that hasn't arrived.
 */
export const StatStrip = ({
  items,
  className,
  loading,
  tone,
}: {
  items: StatItem[];
  className?: string;
  loading?: boolean;
  /** The area these numbers belong to: a small dot in its hue before each label. */
  tone?: AreaTone;
}) => (
  <dl
    aria-busy={loading || undefined}
    className={cn(
      'grid grid-cols-2 divide-(--line) overflow-hidden rounded-(--radius-control) border border-(--line) sm:grid-cols-3 lg:flex lg:divide-x',
      className,
    )}
  >
    {items.map((item, index) => {
      const itemTone = item.tone ?? tone;
      const body = (
        <>
          <dt className="flex items-center gap-1.5 text-xs text-(--muted)">
            {itemTone ? <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', AREA_DOT[itemTone])} /> : null}
            {item.label}
          </dt>
          <dd className="type-metric mt-1 break-words">{loading ? <InlineSkeleton className="h-[1.1em] w-20" /> : item.value}</dd>
          {item.hint ? (
            <dd className="mt-0.5 text-xs text-(--muted)">{loading ? <InlineSkeleton className="w-14" /> : item.hint}</dd>
          ) : null}
        </>
      );
      return (
        <div key={index} className="min-w-0 flex-1 border-(--line) max-lg:border-b">
          {item.to ? (
            <Link to={item.to} className="block h-full px-4 py-3 transition-colors duration-200 hover:bg-(--surface)">
              {body}
            </Link>
          ) : (
            <div className="px-4 py-3">{body}</div>
          )}
        </div>
      );
    })}
  </dl>
);

/* ── Legacy names ──────────────────────────────────────────────────────────
   Kept so pages migrate one at a time. Eyebrows are dropped on purpose. */

export const InternalPageHeader = ({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) => <PageHeader title={title} description={description} actions={actions} className={className} />;

export const InternalSectionCard = ({
  children,
  title,
  description,
  actions,
  className,
  contentClassName,
}: {
  children: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  className?: string;
  contentClassName?: string;
}) => (
  <Section title={title} description={description} actions={actions} className={className} contentClassName={contentClassName}>
    {children}
  </Section>
);

export const InternalStatCard = ({
  label,
  value,
  className,
  loading,
}: {
  label: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  className?: string;
  loading?: boolean;
}) => (
  <article className={cn('card-framed px-4 py-3', className)} aria-busy={loading || undefined}>
    <p className="text-xs text-(--muted)">{label}</p>
    <p className="type-metric mt-1 break-words">{loading ? <InlineSkeleton className="h-[1.1em] w-20" /> : value}</p>
  </article>
);
