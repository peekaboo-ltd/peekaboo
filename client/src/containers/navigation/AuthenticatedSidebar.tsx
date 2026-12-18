import { faAnglesLeft, faBars, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Link, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/states/hooks';
import { SIDEBAR_NAV, type SidebarNav } from '@/constants/navigation.constants';
import { setIsOpen } from '@/states/slices/sidebar.slice';
import { RoleTypes } from '@/types/auth.type';
import { useI18n } from '@/i18n/i18n';

function canSeeItem(userRoles: Set<RoleTypes>, itemRoles: RoleTypes[]) {
  return itemRoles.some((role) => userRoles.has(role));
}

interface NavItemWithAllowedSubs extends SidebarNav {
  allowedSubCategories: SidebarNav[];
}

function getFilteredNavWithAllowedSubs(userRoles: Set<RoleTypes>): NavItemWithAllowedSubs[] {
  return SIDEBAR_NAV.filter((nav) => {
    const allowedSubs = nav.subCategories?.filter((sub) => canSeeItem(userRoles, sub.roles)) ?? [];
    return canSeeItem(userRoles, nav.roles) || allowedSubs.length > 0;
  }).map((nav) => {
    const allowedSubCategories =
      nav.subCategories?.filter((sub) => canSeeItem(userRoles, sub.roles)) ?? [];
    // A group with a single visible entry is just that entry: a rider sees
    // "Assignments", not "Rider management" wrapping "Assignments".
    if (allowedSubCategories.length === 1) {
      return { ...allowedSubCategories[0], allowedSubCategories: [] };
    }
    return { ...nav, allowedSubCategories };
  });
}

const matches = (pathname: string, path: string) =>
  Boolean(path) && (pathname === path || pathname.startsWith(`${path}/`));

/** The deepest nav path that contains the current URL, so /users/tracking
 *  lights up "Live tracking" and not "Users". */
function findActivePath(pathname: string, nav: NavItemWithAllowedSubs[]) {
  const paths = nav.flatMap((item) => [item.path, ...item.allowedSubCategories.map((sub) => sub.path)]);
  return paths
    .filter((path) => matches(pathname, path))
    .sort((a, b) => b.length - a.length)[0];
}

const AuthenticatedSidebar = () => {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const { isOpen: sidebarOpen } = useAppSelector((state) => state.sidebar);
  const { user } = useAppSelector((state) => state.auth);
  const [openCategories, setOpenCategories] = useState<string[]>([]);
  const { t } = useI18n();
  const userRoleNames = useMemo(
    () =>
      new Set<RoleTypes>(
        (user?.userRoles?.map((role) => role.role.name).filter(Boolean) ?? []) as RoleTypes[],
      ),
    [user?.userRoles],
  );
  const filteredNav = useMemo(
    () => getFilteredNavWithAllowedSubs(userRoleNames),
    [userRoleNames],
  );

  const activePath = useMemo(() => findActivePath(pathname, filteredNav), [pathname, filteredNav]);

  useEffect(() => {
    if (!sidebarOpen) {
      setOpenCategories([]);
      return;
    }
    // Keep the group holding the current page open.
    const activeGroup = filteredNav.find((nav) =>
      nav.allowedSubCategories.some((sub) => sub.path === activePath),
    );
    if (activeGroup) {
      setOpenCategories((current) =>
        current.includes(activeGroup.label) ? current : [...current, activeGroup.label],
      );
    }
  }, [sidebarOpen, activePath, filteredNav]);

  const toggleCategory = useCallback((title: string) => {
    setOpenCategories((current) =>
      current.includes(title)
        ? current.filter((category) => category !== title)
        : [...current, title],
    );
  }, []);

  return (
    <aside
      className={`fixed bottom-0 left-0 top-14 z-40 flex flex-col border-r border-(--line) bg-(--paper) ${
        sidebarOpen ? 'w-[224px]' : 'w-[64px]'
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

      <nav className="flex-1 overflow-y-auto px-2" aria-label={t('nav.sidebar.label')}>
        <ul className="space-y-1 pb-4">
          {filteredNav.map((nav) => {
            const hasSubcategories = nav.allowedSubCategories.length > 0;
            const isSubcategoriesOpen = openCategories.includes(nav.label);
            const isSubcategoryActive = nav.allowedSubCategories.some((sub) => sub.path === activePath);
            // A group header is only "selected" while it is collapsed; open, the
            // child row carries the highlight.
            const isActive = hasSubcategories
              ? isSubcategoryActive && !(isSubcategoriesOpen && sidebarOpen)
              : nav.path === activePath;

            return (
              <li key={nav.label}>
                <Link
                  to={nav.path}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-(--control-lg) items-center gap-2.5 rounded-(--radius-control) py-2.5 text-sm font-normal outline-none ${
                    isActive ? 'bg-(--ink) font-medium text-(--paper)' : 'text-(--muted) hover:bg-(--surface) hover:text-(--ink)'
                  } transition-[background-color,color,box-shadow] duration-200 ease-(--ease-flat) active:shadow-[var(--press-on-paper)_999px_999px_0_inset] focus-visible:shadow-[var(--paper)_0_0_0_2px_inset,var(--ink)_0_0_0_2px] ${
                    sidebarOpen ? 'px-3' : 'justify-center px-0'
                  }`}
                  onClick={(event) => {
                    if (hasSubcategories) {
                      event.preventDefault();
                      if (!sidebarOpen) dispatch(setIsOpen(true));
                      else toggleCategory(nav.label);
                    }
                  }}
                  title={t(nav.labelKey)}
                >
                  <FontAwesomeIcon icon={nav.icon} className="size-4 shrink-0" />
                  {sidebarOpen ? <span className="truncate">{t(nav.labelKey)}</span> : null}
                  {hasSubcategories && sidebarOpen ? (
                    <FontAwesomeIcon
                      icon={faChevronDown}
                      className={`ml-auto size-3 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${isSubcategoriesOpen ? 'rotate-180' : ''}`}
                    />
                  ) : null}
                </Link>

                {hasSubcategories && isSubcategoriesOpen && sidebarOpen ? (
                  <ul className="mt-1 ml-5 space-y-1 border-l border-(--line) pl-2">
                    {nav.allowedSubCategories.map((subCategory) => {
                      const isSubActive = subCategory.path === activePath;
                      return (
                        <li key={subCategory.label}>
                          <Link
                            to={subCategory.path}
                            aria-current={isSubActive ? 'page' : undefined}
                            className={`flex min-h-(--control-md) items-center rounded-(--radius-control) px-2.5 py-2 text-sm outline-none transition-[background-color,color] duration-200 ease-(--ease-flat) ${
                              isSubActive
                                ? 'bg-(--ink) font-medium text-(--paper)'
                                : 'text-(--muted) hover:bg-(--surface) hover:text-(--ink)'
                            }`}
                          >
                            <span className="truncate">{t(subCategory.labelKey)}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

    </aside>
  );
};

export default AuthenticatedSidebar;
