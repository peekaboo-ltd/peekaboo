import { useAppSelector } from '@/states/hooks';
import type { UserRole } from '@/types/user.type';
import PublicOrderTracking from '@/pages/public/orders/PublicOrderTracking';
import OrderDetailsPage from './OrderDetailsPage';

const OPERATOR_ROLES = ['ADMIN', 'STAFF', 'BUSINESS'];

/** Operators get the full order page; customers and riders keep tracking. */
const OrderDetailsRoute = () => {
  const { user } = useAppSelector((state) => state.auth);
  const isOperator = user?.userRoles?.some((role: UserRole) => OPERATOR_ROLES.includes(role.role.name));
  return isOperator ? <OrderDetailsPage /> : <PublicOrderTracking />;
};

export default OrderDetailsRoute;
