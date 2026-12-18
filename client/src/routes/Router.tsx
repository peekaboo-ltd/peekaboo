import { lazy, ReactElement, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Home } from '../pages/home';
import PublicLayout from '@/containers/navigation/PublicLayout';
import { NotFoundPage, UnauthorizedPage } from '../pages/common';
import { Login, RegisterPage } from '@/pages/auth';
import { ProtectedRoute } from './ProtectedRoute';
import { AuthenticatedLayout } from '../containers/navigation/AuthenticatedLayout';
import SessionExpiredModal from '@/components/auth/SessionExpiredModal';
import { PublicPageSkeleton } from '@/components/skeletons';

// Every page except the home page, sign-in and the error pages loads on
// demand, so the first visit downloads only what it shows. Signed-in pages
// fall back to a skeleton inside the app shell (AuthenticatedLayout).
const PublicOrderDetails = lazy(() => import('@/pages/public/orders/PublicOrderDetails'));
const TrackOrder = lazy(() => import('@/pages/public/orders/TrackOrder'));
const PublicOrderTracking = lazy(() => import('@/pages/public/orders/PublicOrderTracking'));
const OrderDetailsRoute = lazy(() => import('@/pages/orders/OrderDetailsRoute'));
const PublicOrderPaymentSuccess = lazy(() => import('@/pages/public/orders/PublicOrderPaymentSuccess'));
const PublicOrderPaymentPending = lazy(() => import('@/pages/public/orders/PublicOrderPaymentPending'));
const AuthCallback = lazy(() => import('@/pages/auth/AuthCallback'));
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword'));
const CompleteAccount = lazy(() => import('@/pages/auth/CompleteAccount'));
const Dashboard = lazy(() => import('@/pages/dashboard/Dashboard'));
const OrdersPage = lazy(() => import('@/pages/orders/OrdersPage'));
const OrderAssignmentsPage = lazy(() => import('@/pages/order-assignments/OrderAssignmentsPage'));
const UsersPage = lazy(() => import('@/pages/users/UsersPage'));
const UserProfilePage = lazy(() => import('@/pages/users/UserProfilePage'));
const UserDetailsPage = lazy(() => import('@/pages/users/UserDetailsPage'));
const UsersTrackingPage = lazy(() => import('@/pages/users/UsersTrackingPage'));
const UserLocationHistoryPage = lazy(() => import('@/pages/users/UserLocationHistoryPage'));
const RidersPage = lazy(() => import('@/pages/riders/RidersPage'));
const RiderAttendancePage = lazy(() => import('@/pages/riders/RiderAttendancePage'));
const RiderProblemReportsPage = lazy(() => import('@/pages/riders/RiderProblemReportsPage'));
const RiderPerformanceDetailsPage = lazy(() => import('@/pages/users/RiderPerformanceDetailsPage'));
const RiderAttendanceDetailsPage = lazy(() => import('@/pages/users/RiderAttendanceDetailsPage'));
const RiderProblemReportDetailsPage = lazy(() => import('@/pages/users/RiderProblemReportDetailsPage'));
const About = lazy(() => import('@/pages/about/About'));
const OrderFees = lazy(() => import('@/pages/about/OrderFees'));
const Services = lazy(() => import('@/pages/services/Services'));
const PublicServiceDetailsPage = lazy(() => import('@/pages/services/PublicServiceDetailsPage'));
const ContactUsPage = lazy(() => import('@/pages/contact/ContactUsPage'));
const LegalPage = lazy(() => import('@/pages/legal/LegalPage'));
const TermsAndConditionsPage = lazy(() => import('@/pages/legal/TermsAndConditionsPage'));
const RefundPolicyPage = lazy(() => import('@/pages/legal/RefundPolicyPage'));
const CancellationPolicyPage = lazy(() => import('@/pages/legal/CancellationPolicyPage'));
const InviteOrganization = lazy(() => import('@/pages/organizations/InviteOrganization'));
const OrganizationSettingsPage = lazy(() => import('@/pages/organizations/OrganizationSettingsPage'));
const OrganizationsPage = lazy(() => import('@/pages/organizations/OrganizationsPage'));
const ManageOrganizationPage = lazy(() => import('@/pages/organizations/ManageOrganizationPage'));
const BusinessPlansPage = lazy(() => import('@/pages/business-plans/BusinessPlansPage'));
const CreateBusinessPlanPage = lazy(() => import('@/pages/business-plans/CreateBusinessPlanPage'));
const ManageBusinessPlanPage = lazy(() => import('@/pages/business-plans/ManageBusinessPlanPage'));
const PaymentsPage = lazy(() => import('@/pages/payments/PaymentsPage'));
const BillingRoute = lazy(() => import('@/pages/billing/BillingRoute'));
const AdminBusinessBillingPage = lazy(() => import('@/pages/billing/AdminBusinessBillingPage'));
const BusinessBillingDeliveriesPage = lazy(() => import('@/pages/billing/BusinessBillingDeliveriesPage'));
const BusinessBillingHistoryPage = lazy(() => import('@/pages/billing/BusinessBillingHistoryPage'));
const BillingReportPage = lazy(() => import('@/pages/billing/BillingReportPage'));
const OrganizationOnboarding = lazy(() => import('@/pages/onboarding/OrganizationOnboarding'));
const AdminOnboarding = lazy(() => import('@/pages/onboarding/AdminOnboarding'));
const UserManagementOnboarding = lazy(() => import('@/pages/onboarding/UserManagementOnboarding'));
const CompleteOnboarding = lazy(() => import('@/pages/onboarding/CompleteOnboarding'));
const BatchesPage = lazy(() => import('@/pages/batches/BatchesPage'));
const BatchDetailsPage = lazy(() => import('@/pages/batches/BatchDetailsPage'));
const BatchPreviewPage = lazy(() => import('@/pages/batches/BatchPreviewPage'));
const OrderAssignmentDetails = lazy(() => import('@/pages/order-assignments/OrderAssignmentDetails'));
const PaymentDetailsPage = lazy(() => import('@/pages/payments/PaymentDetailsPage'));
import LocalizedSEO from '@/components/seo/LocalizedSEO';
import RedirectWithParams from './RedirectWithParams';

const allRoles = ['ADMIN', 'STAFF', 'BUSINESS', 'RIDER', 'CUSTOMER'] as const;
const batchRoles = ['ADMIN', 'STAFF', 'BUSINESS', 'CUSTOMER'] as const;
const userManagementRoles = ['ADMIN', 'STAFF', 'BUSINESS'] as const;
const adminRoles = ['ADMIN'] as const;
const businessRoles = ['BUSINESS'] as const;
const billingRoles = ['ADMIN', 'BUSINESS'] as const;

type LocalizedSEOConfig = {
  seoKey: string;
  path?: string;
  noindex?: boolean;
  keywords?: string;
};

const withLocalizedSEO = (config: LocalizedSEOConfig, element: ReactElement) => (
  <>
    <LocalizedSEO
      seoKey={config.seoKey}
      path={config.path}
      noindex={config.noindex}
      keywords={config.keywords}
    />
    {element}
  </>
);

/** A signed-in page: role guard plus a noindex SEO head. */
const guarded = (
  roles: readonly string[],
  seoKey: string,
  path: string,
  element: ReactElement,
) => (
  <ProtectedRoute allowedRoles={[...roles]}>
    {withLocalizedSEO({ seoKey, path, noindex: true }, element)}
  </ProtectedRoute>
);

const Router = () => {
  return (
    <>
      <Suspense fallback={<PublicPageSkeleton />}>
      <Routes>
        {/* ─── Public layout ───────────────────────────────────────────────── */}
        <Route path="/" element={<PublicLayout />}>
          <Route
            index
            element={withLocalizedSEO(
              {
                seoKey: 'home',
                keywords:
                  'delivery management, fleet management, logistics software, real-time tracking, route optimization, last-mile delivery',
                path: '/',
              },
              <Home />,
            )}
          />

          <Route path="auth">
            <Route
              path="login"
              element={withLocalizedSEO(
                {
                  seoKey: 'authLogin',
                  keywords: 'peekaboo login, delivery platform login, logistics dashboard access',
                  path: '/auth/login',
                },
                <Login />,
              )}
            />
            <Route
              path="register"
              element={withLocalizedSEO(
                {
                  seoKey: 'authRegister',
                  keywords: 'peekaboo signup, delivery account, logistics platform signup',
                  path: '/auth/register',
                },
                <RegisterPage />,
              )}
            />
            <Route
              path="callback"
              element={withLocalizedSEO(
                {
                  seoKey: 'authCallback',
                  path: '/auth/callback',
                  noindex: true,
                },
                <AuthCallback />,
              )}
            />
            <Route
              path="forgot-password"
              element={withLocalizedSEO(
                {
                  seoKey: 'authForgot',
                  path: '/auth/forgot-password',
                  noindex: true,
                },
                <ForgotPassword />,
              )}
            />
            <Route
              path="reset-password"
              element={withLocalizedSEO(
                {
                  seoKey: 'authReset',
                  path: '/auth/reset-password',
                  noindex: true,
                },
                <ResetPassword />,
              )}
            />
            <Route
              path="complete"
              element={withLocalizedSEO(
                {
                  seoKey: 'authComplete',
                  path: '/auth/complete',
                  noindex: true,
                },
                <CompleteAccount />,
              )}
            />
          </Route>

          <Route path="onboarding">
            <Route
              path="organization"
              element={withLocalizedSEO(
                {
                  seoKey: 'onboardingOrganization',
                  path: '/onboarding/organization',
                  noindex: true,
                },
                <OrganizationOnboarding />,
              )}
            />
            <Route
              path="admin"
              element={withLocalizedSEO(
                {
                  seoKey: 'onboardingAdmin',
                  path: '/onboarding/admin',
                  noindex: true,
                },
                <AdminOnboarding />,
              )}
            />
            <Route
              path="users"
              element={withLocalizedSEO(
                {
                  seoKey: 'onboardingUsers',
                  path: '/onboarding/users',
                  noindex: true,
                },
                <UserManagementOnboarding />,
              )}
            />
            <Route
              path="complete"
              element={withLocalizedSEO(
                {
                  seoKey: 'onboardingComplete',
                  path: '/onboarding/complete',
                  noindex: true,
                },
                <CompleteOnboarding />,
              )}
            />
          </Route>

          <Route
            path="about"
            element={withLocalizedSEO(
              {
                seoKey: 'about',
                keywords: 'about peekaboo, logistics technology company, delivery software platform',
                path: '/about',
              },
              <About />,
            )}
          />

          <Route
            path="about/orders/fees"
            element={withLocalizedSEO(
              {
                seoKey: 'orderFees',
                keywords: 'delivery fees, order pricing, logistics costs',
                path: '/about/orders/fees',
              },
              <OrderFees />,
            )}
          />

          <Route
            path="services"
            element={withLocalizedSEO(
              {
                seoKey: 'services',
                keywords: 'delivery services, fleet services, route planning, logistics analytics',
                path: '/services',
              },
              <Services />,
            )}
          />
          <Route
            path="services/:slug"
            element={withLocalizedSEO(
              {
                seoKey: 'serviceDetails',
                keywords: 'business plan details, delivery pricing, dedicated rider plan, logistics pricing',
                path: '/services',
              },
              <PublicServiceDetailsPage />,
            )}
          />

          <Route
            path="contact"
            element={withLocalizedSEO(
              {
                seoKey: 'contact',
                keywords: 'contact peekaboo, logistics support, delivery software help',
                path: '/contact',
              },
              <ContactUsPage />,
            )}
          />

          <Route
            path="legal"
            element={withLocalizedSEO(
              {
                seoKey: 'legalHub',
                keywords: 'peekaboo legal, terms of service, refund policy, cancellation policy',
                path: '/legal',
              },
              <LegalPage />,
            )}
          />
          <Route
            path="legal/terms-and-conditions"
            element={withLocalizedSEO(
              {
                seoKey: 'legalTerms',
                keywords: 'peekaboo terms, terms of service, delivery platform terms',
                path: '/legal/terms-and-conditions',
              },
              <TermsAndConditionsPage />,
            )}
          />
          <Route
            path="legal/refund-policy"
            element={withLocalizedSEO(
              {
                seoKey: 'legalRefund',
                keywords: 'peekaboo refunds, delivery refund policy',
                path: '/legal/refund-policy',
              },
              <RefundPolicyPage />,
            )}
          />
          <Route
            path="legal/cancellation-policy"
            element={withLocalizedSEO(
              {
                seoKey: 'legalCancellation',
                keywords: 'peekaboo cancellation, order cancellation policy',
                path: '/legal/cancellation-policy',
              },
              <CancellationPolicyPage />,
            )}
          />

          <Route
            path="track"
            element={withLocalizedSEO(
              {
                seoKey: 'track',
                keywords: 'track order, delivery tracking, real-time shipment tracking',
                path: '/track',
              },
              <TrackOrder />,
            )}
          />
        </Route>

        {/* ─── Public order pages (e.g. /p/orders/123) ───────────────────────── */}
        <Route path="/p" element={<PublicLayout />}>
          <Route
            path="orders/:id"
            element={withLocalizedSEO(
              {
                seoKey: 'publicOrder',
                path: '/p/orders',
              },
              <PublicOrderDetails />,
            )}
          />
          <Route
            path="orders/:id/payment-pending"
            element={withLocalizedSEO(
              {
                seoKey: 'paymentPending',
                path: '/p/orders/payment-pending',
                noindex: true,
              },
              <PublicOrderPaymentPending />,
            )}
          />
          <Route
            path="orders/:id/payment-success"
            element={withLocalizedSEO(
              {
                seoKey: 'paymentSuccess',
                path: '/p/orders/payment-success',
                noindex: true,
              },
              <PublicOrderPaymentSuccess />,
            )}
          />
          <Route
            path="orders/:id/tracking"
            element={withLocalizedSEO(
              {
                seoKey: 'orderTracking',
                path: '/p/orders/tracking',
              },
              <PublicOrderTracking />,
            )}
          />
        </Route>

        {/* ─── Authenticated (protected) routes ─────────────────────────────── */}
        <Route element={<AuthenticatedLayout />}>
          <Route
            path="dashboard"
            element={
              <ProtectedRoute allowedRoles={[...allRoles]}>
                {withLocalizedSEO(
                  {
                    seoKey: 'dashboard',
                    path: '/dashboard',
                    noindex: true,
                  },
                  <Dashboard />,
                )}
              </ProtectedRoute>
            }
          />

          <Route path="orders">
            <Route
              index
              element={
                <ProtectedRoute allowedRoles={[...allRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'orders',
                      path: '/orders',
                      noindex: true,
                    },
                    <OrdersPage />,
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path=":id"
              element={
                <ProtectedRoute allowedRoles={[...allRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'orderDetail',
                      path: '/orders',
                      noindex: true,
                    },
                    <OrderDetailsRoute />,
                  )}
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="batches">
            <Route
              index
              element={
                <ProtectedRoute allowedRoles={[...batchRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'batches',
                      path: '/batches',
                      noindex: true,
                    },
                    <BatchesPage />,
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path=":id"
              element={
                <ProtectedRoute allowedRoles={[...batchRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'batchDetail',
                      path: '/batches',
                      noindex: true,
                    },
                    <BatchDetailsPage />,
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path=":id/preview"
              element={
                <ProtectedRoute allowedRoles={[...batchRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'batchPreview',
                      path: '/batches/preview',
                      noindex: true,
                    },
                    <BatchPreviewPage />,
                  )}
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="assignments">
            <Route
              index
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'RIDER']}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'assignments',
                      path: '/assignments',
                      noindex: true,
                    },
                    <OrderAssignmentsPage />,
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path=":id"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'RIDER']}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'assignmentDetail',
                      path: '/assignments',
                      noindex: true,
                    },
                    <OrderAssignmentDetails />,
                  )}
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="users">
            <Route
              index
              element={
                <ProtectedRoute allowedRoles={[...userManagementRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'users',
                      path: '/users',
                      noindex: true,
                    },
                    <UsersPage />,
                  )}
                </ProtectedRoute>
              }
            />
            <Route path="tracking" element={<RedirectWithParams to="/tracking" />} />
            <Route path=":id/location-history" element={<RedirectWithParams to="/tracking/:id" />} />
            <Route
              path=":id"
              element={
                <ProtectedRoute allowedRoles={[...userManagementRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'userDetail',
                      path: '/users',
                      noindex: true,
                    },
                    <UserDetailsPage />,
                  )}
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="tracking">
            <Route index element={guarded(userManagementRoles, 'usersTracking', '/tracking', <UsersTrackingPage />)} />
            <Route path=":id" element={guarded(userManagementRoles, 'userLocationHistory', '/tracking', <UserLocationHistoryPage />)} />
          </Route>

          <Route path="riders">
            <Route index element={guarded(adminRoles, 'riderManagement', '/riders', <RidersPage />)} />
            <Route path="attendance" element={guarded(adminRoles, 'riderManagement', '/riders/attendance', <RiderAttendancePage />)} />
            <Route path="problem-reports" element={guarded(adminRoles, 'riderManagement', '/riders/problem-reports', <RiderProblemReportsPage />)} />
            <Route path="attendance/:proofId" element={guarded(adminRoles, 'riderAttendanceDetail', '/riders/attendance', <RiderAttendanceDetailsPage />)} />
            <Route path="problem-reports/:reportId" element={guarded(adminRoles, 'riderProblemReportDetail', '/riders/problem-reports', <RiderProblemReportDetailsPage />)} />
            <Route path=":riderId" element={guarded(adminRoles, 'riderPerformanceDetail', '/riders', <RiderPerformanceDetailsPage />)} />
          </Route>
          <Route path="rider-management">
            <Route index element={<RedirectWithParams to="/riders" />} />
            <Route path="riders/:riderId" element={<RedirectWithParams to="/riders/:riderId" />} />
            <Route path="attendance/:proofId" element={<RedirectWithParams to="/riders/attendance/:proofId" />} />
            <Route path="problem-reports/:reportId" element={<RedirectWithParams to="/riders/problem-reports/:reportId" />} />
          </Route>

          <Route
            path="user-profile"
            element={
              <ProtectedRoute allowedRoles={[...allRoles]}>
                {withLocalizedSEO(
                  {
                    seoKey: 'userProfile',
                    path: '/user-profile',
                    noindex: true,
                  },
                  <UserProfilePage />,
                )}
              </ProtectedRoute>
            }
          />

          <Route path="payments">
            <Route
              index
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'payments',
                      path: '/payments',
                      noindex: true,
                    },
                    <PaymentsPage />,
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path=":id"
              element={
                <ProtectedRoute allowedRoles={[...userManagementRoles]}>
                  {withLocalizedSEO(
                    {
                      seoKey: 'paymentDetail',
                      path: '/payments',
                      noindex: true,
                    },
                    <PaymentDetailsPage />,
                  )}
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="billing">
            <Route index element={guarded(billingRoles, 'billingPayments', '/billing', <BillingRoute />)} />
            <Route path="deliveries" element={guarded(businessRoles, 'billingPayments', '/billing/deliveries', <BusinessBillingDeliveriesPage />)} />
            <Route path="history" element={guarded(businessRoles, 'billingPayments', '/billing/history', <BusinessBillingHistoryPage />)} />
            <Route path="report" element={guarded(businessRoles, 'billingReport', '/billing/report', <BillingReportPage />)} />
            <Route path=":orgId" element={guarded(adminRoles, 'billingPayments', '/billing', <AdminBusinessBillingPage />)} />
            <Route path=":orgId/report" element={guarded(adminRoles, 'billingReport', '/billing', <BillingReportPage />)} />
          </Route>
          <Route path="billing-payments">
            <Route index element={<RedirectWithParams to="/billing" />} />
            <Route path="report" element={<RedirectWithParams to="/billing/report" />} />
          </Route>

          <Route path="organizations">
            <Route index element={guarded(adminRoles, 'organizations', '/organizations', <OrganizationsPage />)} />
            <Route path="invite" element={guarded(adminRoles, 'organizationInvite', '/organizations/invite', <InviteOrganization />)} />
            <Route path="settings" element={<RedirectWithParams to="/company" />} />
            <Route path=":id/manage" element={<RedirectWithParams to="/organizations/:id" />} />
            <Route path=":id" element={guarded(adminRoles, 'organizationManage', '/organizations', <ManageOrganizationPage />)} />
          </Route>
          <Route path="company" element={guarded(businessRoles, 'organizationSettings', '/company', <OrganizationSettingsPage />)} />

          <Route path="plans">
            <Route index element={guarded(adminRoles, 'businessPlans', '/plans', <BusinessPlansPage />)} />
            <Route path="new" element={guarded(adminRoles, 'businessPlanCreate', '/plans/new', <CreateBusinessPlanPage />)} />
            <Route path=":id" element={guarded(adminRoles, 'businessPlanManage', '/plans', <ManageBusinessPlanPage />)} />
          </Route>
          <Route path="business-plans">
            <Route index element={<RedirectWithParams to="/plans" />} />
            <Route path="create" element={<RedirectWithParams to="/plans/new" />} />
            <Route path=":id/manage" element={<RedirectWithParams to="/plans/:id" />} />
          </Route>
        </Route>

        {/* ─── Standalone pages ─────────────────────────────────────────────── */}
        <Route
          path="/unauthorized"
          element={withLocalizedSEO(
            {
              seoKey: 'unauthorized',
              path: '/unauthorized',
              noindex: true,
            },
            <UnauthorizedPage />,
          )}
        />
        <Route
          path="*"
          element={withLocalizedSEO(
            {
              seoKey: 'notFound',
              noindex: true,
            },
            <NotFoundPage />,
          )}
        />
      </Routes>
      </Suspense>
      <SessionExpiredModal />
    </>
  );
};

export default Router;
