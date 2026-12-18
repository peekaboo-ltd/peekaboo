import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

export interface PageTab {
  label: string;
  to: string;
  /** Overrides path matching, e.g. for tabs that differ only by a query parameter. */
  current?: boolean;
}

/**
 * Sibling pages of one area, as links. The current page is shown by
 * inversion, like the selected sidebar item.
 */
const PageTabs = ({ tabs, label, className }: { tabs: PageTab[]; label: string; className?: string }) => {
  const { pathname } = useLocation();
  return (
    <nav aria-label={label} className={cn('-mx-1 overflow-x-auto', className)}>
      <ul className="flex w-max gap-1 px-1">
        {tabs.map((tab) => {
          const current = tab.current ?? pathname.replace(/\/+$/, '') === tab.to;
          return (
            <li key={tab.to}>
              <Link
                to={tab.to}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'inline-flex h-(--control-sm) items-center rounded-(--radius-control) px-3 text-sm whitespace-nowrap transition-colors',
                  current ? 'bg-(--ink) text-(--paper)' : 'text-(--muted) hover:bg-(--surface) hover:text-(--ink)',
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default PageTabs;
