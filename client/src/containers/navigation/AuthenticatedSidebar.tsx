import { faAnglesLeft, faBars } from '@fortawesome/free-solid-svg-icons';
import { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { IconProp } from '@fortawesome/fontawesome-svg-core';
import { AREA_TILE, type AreaTone } from '@/lib/areaTone';
import { cn } from '@/lib/utils';
import { Link, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/states/hooks';
import { findActivePath, getVisibleSections } from '@/constants/navigation.constants';
import { setIsOpen } from '@/states/slices/sidebar.slice';
import { RoleTypes } from '@/types/auth.type';
import { useI18n } from '@/i18n/i18n';

const itemClassName = (active: boolean, open: boolean) =>
  `flex min-h-(--control-lg) items-center gap-2.5 rounded-(--radius-control) py-2.5 text-sm outline-none transition-[background-color,color,box-shadow] duration-200 ease-(--ease-flat) active:shadow-[var(--press-on-paper)_999px_999px_0_inset] focus-visible:shadow-[var(--paper)_0_0_0_2px_inset,var(--ink)_0_0_0_2px] ${
    active ? 'bg-(--ink) font-medium text-(--paper)' : 'font-normal text-(--muted) hover:bg-(--surface) hover:text-(--ink)'
  } ${open ? 'px-3' : 'justify-center px-0'}`;


/**
 * A menu icon on its area's tint, so each section reads as one part of the
 * business. The selected item stays inverted: no tile, icon in paper.
 */
const SidebarIcon = ({ icon, tone, active }: { icon: IconProp; tone?: AreaTone; active: boolean }) => (
  <span
    aria-hidden="true"
    className={cn(
      'flex size-6 shrink-0 items-center justify-center rounded-[6px]',
      !active && tone ? AREA_TILE[tone] : undefined,
    )}
  >
    <FontAwesomeIcon icon={icon} className="size-3.5" />
  </span>
);

const AuthenticatedSidebar = () => {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const { isOpen: sidebarOpen } = useAppSelector((state) => state.sidebar);
  const { user } = useAppSelector((state) => state.auth);
  const { t } = useI18n();

  const sections = useMemo(
    () =>
      getVisibleSections(
        (user?.userRoles?.map((role) => role.role.name).filter(Boolean) ?? []) as RoleTypes[],
      ),
    [user?.userRoles],
  );
  const activePath = useMemo(() => findActivePath(pathname, sections), [pathname, sections]);

  return (
    <aside
      className={`fixed bottom-0 left-0 top-14 z-40 flex flex-col border-r border-(--line) bg-(--paper) ${
        sidebarOpen ? 'w-[240px]' : 'w-[64px]'
      }`}
    >
      <div className={`flex h-12 items-center ${sidebarOpen ? 'justify-end px-3' : 'justify-center'}`}>
        <button
          type="button"
          onClick={() => dispatch(setIsOpen(!sidebarOpen))}
          className="flex size-8 items-center justify-center rounded-(--radius-control) text-(--muted) outline-none transition-[background-color,color,box-shadow] duration-200 ease-(--ease-flat) hover:bg-(--surface) hover:text-(--ink) active:shadow-[var(--press-on-paper)_999px_999px_0_inset] focus-visible:shadow-[var(--paper)_0_0_0_2px_inset,var(--ink)_0_0_0_2px]"
          aria-label={sidebarOpen ? t('nav.sidebar.collapse') : t('nav.sidebar.expand')}
        >
          <FontAwesomeIcon icon={sidebarOpen ? faAnglesLeft : faBars} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-4" aria-label={t('nav.sidebar.label')}>
        {sections.map((section, index) => {
          const headingId = `sidebar-section-${section.key}`;
          return (
            <section
              key={section.key}
              aria-labelledby={section.labelKey && sidebarOpen ? headingId : undefined}
              className={index > 0 ? 'mt-4' : undefined}
            >
              {section.labelKey ? (
                sidebarOpen ? (
                  <h2 id={headingId} className="mb-1 px-3 text-xs font-normal text-(--muted)">
                    {t(section.labelKey)}
                  </h2>
                ) : (
                  // Collapsed, the heading would not fit; a rule keeps the groups apart.
                  <hr className="mx-3 mb-2 border-(--line)" />
                )
              ) : null}
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const active = item.path === activePath;
                  return (
                    <li key={`${section.key}-${item.path}`}>
                      <Link
                        to={item.path}
                        aria-current={active ? 'page' : undefined}
                        className={itemClassName(active, sidebarOpen)}
                        title={sidebarOpen ? undefined : t(item.labelKey)}
                      >
                        <SidebarIcon icon={item.icon} tone={item.tone ?? section.tone} active={active} />
                        {sidebarOpen ? <span className="truncate">{t(item.labelKey)}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </nav>
    </aside>
  );
};

export default AuthenticatedSidebar;
