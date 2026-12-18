import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { ListPageSkeleton } from '@/components/skeletons';
import AuthenticatedSidebar from './AuthenticatedSidebar';
import AuthenticatedNavbar from './AuthenticatedNavbar';
import { useInactivityTimeout } from '@/hooks/common/session.hooks';
import { useAppSelector } from '@/states/hooks';

export const AuthenticatedLayout = () => {
  const { isOpen: sidebarOpen } = useAppSelector((state) => state.sidebar);
  useInactivityTimeout();

  return (
    <div className="min-h-screen bg-(--paper) text-(--ink)">
      <AuthenticatedNavbar />
      <AuthenticatedSidebar />
      <main className={sidebarOpen ? 'ml-[240px]' : 'ml-[64px]'}>
        <div className="mx-auto min-h-[calc(100vh-56px)] w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          {/* Pages load on demand; the shell stays put while one does. */}
          <Suspense fallback={<ListPageSkeleton />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
};
