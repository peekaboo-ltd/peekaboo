import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { NAVIGATION_LINKS } from '@/constants/navigation.constants';
import LanguageSelector from '@/components/inputs/LanguageSelector';
import peekabooLogo from '/peekaboo.png';
import Button from '@/components/inputs/Button';
import { useI18n } from '@/i18n/i18n';

const publicLabelKeys: Record<string, string> = {
  HOME: 'nav.home',
  SERVICES: 'nav.services',
  ABOUT: 'nav.about',
  TRACK_ORDER: 'nav.trackOrder',
};

const PublicNavbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { t } = useI18n();

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((previous) => !previous);
  }, []);

  useEffect(() => setIsMobileMenuOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  const publicLinks = Object.entries(NAVIGATION_LINKS).filter(
    ([label]) => label !== 'MY_ACCOUNT',
  );

  return (
    <header className="invert-surface sticky top-0 z-50 h-14">
      <nav className="app-container flex h-14 items-center justify-between" aria-label={t('nav.primary')}>
        <Link
          to="/"
          className="flex h-(--control-md) shrink-0 items-center rounded-(--radius-control) px-1 outline-none focus-visible:shadow-[var(--paper)_0_0_0_2px_inset,var(--ink)_0_0_0_2px]"
          aria-label={t('nav.homeLabel')}
        >
          <img
            src={peekabooLogo}
            className="h-8 w-auto object-contain invert dark:invert-0"
            alt="Peekaboo"
          />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {publicLinks.map(([label, link]) => (
            <li key={label}>
              <Link
                to={link}
                aria-current={pathname === link ? 'page' : undefined}
                className="inline-flex min-h-(--control-md) items-center rounded-(--radius-control) px-3 text-sm font-normal transition-[background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0,0,1,1)] hover:bg-(--surface) active:shadow-[var(--press-on-ink)_999px_999px_0_inset] focus-visible:shadow-[var(--paper)_0_0_0_2px_inset,var(--ink)_0_0_0_2px]"
              >
                {t(publicLabelKeys[label])}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            <LanguageSelector />
            <Button variant="primary" className="flex-1" route={NAVIGATION_LINKS.MY_ACCOUNT}>
              {t('nav.myAccount')}
            </Button>
          </div>
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="relative z-50 flex size-11 items-center justify-center rounded-(--radius-control) outline-none transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0,0,1,1)] hover:bg-(--surface) active:shadow-[var(--press-on-ink)_999px_999px_0_inset] focus-visible:shadow-[var(--paper)_0_0_0_2px_inset,var(--ink)_0_0_0_2px] lg:hidden"
            aria-label={isMobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {isMobileMenuOpen ? (
        <div className="fixed inset-x-0 bottom-0 top-14 z-40 bg-(--paper) text-(--ink) lg:hidden">
          <nav className="flex h-full flex-col overflow-y-auto px-5 py-6" aria-label={t('nav.mobile')}>
            <ul className="border-t border-(--line)">
              {publicLinks.map(([label, link]) => (
                <li key={label} className="border-b border-(--line)">
                  <Link
                    to={link}
                    aria-current={pathname === link ? 'page' : undefined}
                    className="flex min-h-14 items-center px-3 text-lg font-normal outline-none transition-[background-color,color] duration-200 ease-[cubic-bezier(0,0,1,1)] hover:bg-(--surface)"
                  >
                    {t(publicLabelKeys[label])}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex items-center gap-3 pt-8">
              <LanguageSelector />
              <Button variant="primary" className="flex-1" route={NAVIGATION_LINKS.MY_ACCOUNT}>
                {t('nav.myAccount')}
              </Button>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
};

export default PublicNavbar;
