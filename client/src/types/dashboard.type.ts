import { RoleTypes } from './auth.type';
import { UUID } from '.';

export interface OrderStatusCount {
  status: string;
  count: number;
}

export interface AssignmentStatusCount {
  status: string;
  count: number;
}

export interface PaymentStatusCount {
  status: string;
  count: number;
}

export interface RecentActivity {
  id: UUID;
  type: 'order' | 'assignment' | 'payment';
  title: string;
  description: string;
  status: string;
  timestamp: string;
}

export interface AdminMetrics {
  totalOrders: number;
  ordersThisMonth: number;
  ordersByStatus: OrderStatusCount[];
  totalRevenue: number;
  billingAndPaymentsThisMonth: number;
  pendingStatuses: number;
  activeAssignments: number;
  totalAssignments: number;
  activeRiders: number;
  totalCustomers: number;
  pendingPayments: number;
  completedPayments: number;
  recentActivity: RecentActivity[];
  totalOrganizations: number;
  businessOrdersCount: number;
  businessOrdersPercentage: number;
}

export interface RiderMetrics {
  activeAssignments: number;
  completedDeliveries: number;
  cancelledAssignments: number;
  deliveriesThisMonth: number;
  completionRate: number;
  acceptanceRate: number;
  pendingAssignments: number;
  assignmentsByStatus: AssignmentStatusCount[];
  recentActivity: RecentActivity[];
  totalEarnings: number;
  earningsThisMonth: number;
  averageEarningPerDelivery: number;
}

export interface CustomerMetrics {
  totalOrders: number;
  activeOrders: number;
  pendingOrders: number;
  completedOrders: number;
  ordersThisMonth: number;
  cancelledOrders: number;
  deliverySuccessRate: number;
  ordersByStatus: OrderStatusCount[];
  recentActivity: RecentActivity[];
  totalSpent: number;
  averageOrderCost: number;
  spendingThisMonth: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
}

export interface BusinessMetrics {
  currentAmountDue: number;
  totalOrders: number;
  pendingOrders: number;
  activeOrders: number;
  completedOrders: number;
  teamMembers: number;
  ordersThisWeek: number;
  pendingPayments: number;
  completedPayments: number;
  billingAndPaymentsThisMonth: number;
  ordersByStatus: OrderStatusCount[];
  recentActivity: RecentActivity[];
  monthlyOrderVolume: { label: string; value: number }[] | ChartDataPoint[];
  averageOrderValue: number;
  deliverySuccessRate: number;
}

export interface DashboardMetrics {
  role: RoleTypes;
  metrics: AdminMetrics | RiderMetrics | CustomerMetrics | BusinessMetrics;
}
