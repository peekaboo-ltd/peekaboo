import { useAppSelector } from '@/states/hooks';
import type { UserRole } from '@/types/user.type';
import AdminBillingListPage from './AdminBillingListPage';
import BusinessBillingPage from './BusinessBillingPage';

/** /billing lists every business for admins and shows the current bill to a business. */
const BillingRoute = () => {
  const { user } = useAppSelector((state) => state.auth);
  const isAdmin = user?.userRoles?.some((role: UserRole) => role.role.name === 'ADMIN');
  return isAdmin ? <AdminBillingListPage /> : <BusinessBillingPage />;
};

export default BillingRoute;
