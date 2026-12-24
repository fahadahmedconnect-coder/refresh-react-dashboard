import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts';
import { LoadingSpinner } from '@/shared/components/feedback';
import { ProtectedRoute, PublicRoute } from '@/shared/components/auth';
import { ROUTES } from '@/config/routes';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage'));
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const AnalyticsPage = lazy(() => import('@/features/analytics/AnalyticsPage'));
const BlogsPage = lazy(() => import('@/features/blogs/BlogsPage'));
const BlogFormPage = lazy(() => import('@/features/blogs/BlogFormPage'));
const ConsentPage = lazy(() => import('@/features/consent/ConsentPage'));
const ConsentDetailPage = lazy(() => import('@/features/consent/ConsentDetailPage'));
const PagesPage = lazy(() => import('@/features/pages/PagesPage'));
const PageFormPage = lazy(() => import('@/features/pages/PageFormPage'));
const PatientsPage = lazy(() => import('@/features/patients/PatientsPage'));
const PatientDetailPage = lazy(() => import('@/features/patients/PatientDetailPage'));
const FaqsPage = lazy(() => import('@/features/faqs/FaqsPage'));
const FaqFormPage = lazy(() => import('@/features/faqs/FaqFormPage'));
const PaymentQuestionsPage = lazy(() => import('@/features/payment-questions/PaymentQuestionsPage'));
const PaymentQuestionFormPage = lazy(() => import('@/features/payment-questions/PaymentQuestionFormPage'));
const MedicationsPage = lazy(() => import('@/features/medications/MedicationsPage'));
const MedicationFormPage = lazy(() => import('@/features/medications/MedicationFormPage'));
const MedicationQuestionsManagerPage = lazy(() => import('@/features/medications/MedicationQuestionsManagerPage'));
const MedicationQuestionsPage = lazy(() => import('@/features/medication-questions/MedicationQuestionsPage'));
const MedicationQuestionFormPage = lazy(() => import('@/features/medication-questions/MedicationQuestionFormPage'));
const MedicationProgramPage = lazy(() => import('@/features/medication-program/MedicationProgramPage'));
const MedicationProgramDetailPage = lazy(() => import('@/features/medication-program/MedicationProgramDetailPage'));
const ProvidersPage = lazy(() => import('@/features/providers/ProvidersPage'));
const ProviderFormPage = lazy(() => import('@/features/providers/ProviderFormPage'));
const StaffPage = lazy(() => import('@/features/staff/StaffPage'));
const StaffFormPage = lazy(() => import('@/features/staff/StaffFormPage'));
const RedeemRequestsPage = lazy(() => import('@/features/redeem/RedeemRequestsPage'));
const TransactionsPage = lazy(() => import('@/features/transactions/TransactionsPage'));
const ReferralsPage = lazy(() => import('@/features/referrals/ReferralsPage'));
const RewardsPage = lazy(() => import('@/features/rewards/RewardsPage'));
const RewardFormPage = lazy(() => import('@/features/rewards/RewardFormPage'));
const ServicesPage = lazy(() => import('@/features/services/ServicesPage'));
const ServiceFormPage = lazy(() => import('@/features/services/ServiceFormPage'));
const LocationsPage = lazy(() => import('@/features/locations/LocationsPage'));
const LocationFormPage = lazy(() => import('@/features/locations/LocationFormPage'));
const SupportPage = lazy(() => import('@/features/support/SupportPage'));
const SupportDetailPage = lazy(() => import('@/features/support/SupportDetailPage'));
const OrdersPage = lazy(() => import('@/features/orders/OrdersPage'));
const OrderDetailPage = lazy(() => import('@/features/orders/OrderDetailPage'));
const OrderFormPage = lazy(() => import('@/features/orders/OrderFormPage'));
const PointTiersPage = lazy(() => import('@/features/point-tiers/PointTiersPage'));
const PointTierFormPage = lazy(() => import('@/features/point-tiers/PointTierFormPage'));
const UsersPage = lazy(() => import('@/features/users/UsersPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const AppSettingsPage = lazy(() => import('@/features/settings/AppSettingsPage'));
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage'));
const ScheduledNotificationsPage = lazy(() => import('@/features/notifications/ScheduledNotificationsPage'));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'));
const WorkflowsPage = lazy(() => import('@/features/workflows/WorkflowsPage'));
const WorkflowFormPage = lazy(() => import('@/features/workflows/WorkflowFormPage'));
const WorkflowDetailPage = lazy(() => import('@/features/workflows/WorkflowDetailPage'));
// Care
const CareCategoriesPage = lazy(() => import('@/features/care/CareCategoriesPage'));
const CareCategoryFormPage = lazy(() => import('@/features/care/CareCategoryFormPage'));
const CareGuidesPage = lazy(() => import('@/features/care/CareGuidesPage'));
const CareGuideFormPage = lazy(() => import('@/features/care/CareGuideFormPage'));
// Gallery
const GalleryCategoriesPage = lazy(() => import('@/features/gallery/CategoriesPage'));
const GalleryCategoryFormPage = lazy(() => import('@/features/gallery/CategoryFormPage'));
const GalleryTreatmentsPage = lazy(() => import('@/features/gallery/TreatmentsPage'));
const GalleryTreatmentFormPage = lazy(() => import('@/features/gallery/TreatmentFormPage'));
const GalleryResultsPage = lazy(() => import('@/features/gallery/ResultsPage'));
const GalleryResultFormPage = lazy(() => import('@/features/gallery/ResultFormPage'));
// AI
const AiDocsPage = lazy(() => import('@/features/ai-docs/AiDocsPage'));
const AiDocFormPage = lazy(() => import('@/features/ai-docs/AiDocFormPage'));
const QuickRepliesPage = lazy(() => import('@/features/quick-replies/QuickRepliesPage'));
const QuickReplyFormPage = lazy(() => import('@/features/quick-replies/QuickReplyFormPage'));
const SupportTicketsPage = lazy(() => import('@/features/support-tickets/SupportTicketsPage'));
const SupportTicketDetailPage = lazy(() => import('@/features/support-tickets/SupportTicketDetailPage'));
// Gamification
const BadgesPage = lazy(() => import('@/features/badges/BadgesPage'));
const BadgeFormPage = lazy(() => import('@/features/badges/BadgeFormPage'));
const StreaksPage = lazy(() => import('@/features/streaks/StreaksPage'));
const StreakFormPage = lazy(() => import('@/features/streaks/StreakFormPage'));
const UserStreaksPage = lazy(() => import('@/features/streaks/UserStreaksPage'));
// Quiz
const QuizPage = lazy(() => import('@/features/recommendation-quiz/QuizPage'));
const QuizFormPage = lazy(() => import('@/features/recommendation-quiz/QuizFormPage'));
const RecommendationTagsPage = lazy(() => import('@/features/recommendation-quiz/RecommendationTagsPage'));
// Pharmetika
const PharmetikaProductsPage = lazy(() => import('@/features/pharmetika-products/PharmetikaProductsPage'));
const PharmetikaProductDetailPage = lazy(() => import('@/features/pharmetika-products/PharmetikaProductDetailPage'));

function SuspenseWrapper({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    path: ROUTES.LOGIN,
    element: (
      <PublicRoute>
        <SuspenseWrapper>
          <LoginPage />
        </SuspenseWrapper>
      </PublicRoute>
    ),
  },
  {
    path: ROUTES.FORGOT_PASSWORD,
    element: (
      <PublicRoute>
        <SuspenseWrapper>
          <ForgotPasswordPage />
        </SuspenseWrapper>
      </PublicRoute>
    ),
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to={ROUTES.DASHBOARD} replace />,
      },
      {
        path: ROUTES.DASHBOARD,
        element: (
          <SuspenseWrapper>
            <DashboardPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.ANALYTICS,
        element: (
          <SuspenseWrapper>
            <AnalyticsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.BLOGS,
        element: (
          <SuspenseWrapper>
            <BlogsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.BLOG_ADD,
        element: (
          <SuspenseWrapper>
            <BlogFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.BLOG_DETAIL,
        element: (
          <SuspenseWrapper>
            <BlogFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.CONSENT,
        element: (
          <SuspenseWrapper>
            <ConsentPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.CONSENT_DETAIL,
        element: (
          <SuspenseWrapper>
            <ConsentDetailPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PAGES,
        element: (
          <SuspenseWrapper>
            <PagesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PAGE_ADD,
        element: (
          <SuspenseWrapper>
            <PageFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PAGE_DETAIL,
        element: (
          <SuspenseWrapper>
            <PageFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PATIENTS,
        element: (
          <SuspenseWrapper>
            <PatientsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PATIENT_DETAIL,
        element: (
          <SuspenseWrapper>
            <PatientDetailPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.FAQS,
        element: (
          <SuspenseWrapper>
            <FaqsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.FAQ_ADD,
        element: (
          <SuspenseWrapper>
            <FaqFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.FAQ_DETAIL,
        element: (
          <SuspenseWrapper>
            <FaqFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PAYMENT_QUESTIONS,
        element: (
          <SuspenseWrapper>
            <PaymentQuestionsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PAYMENT_QUESTION_ADD,
        element: (
          <SuspenseWrapper>
            <PaymentQuestionFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PAYMENT_QUESTION_DETAIL,
        element: (
          <SuspenseWrapper>
            <PaymentQuestionFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATIONS,
        element: (
          <SuspenseWrapper>
            <MedicationsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_ADD,
        element: (
          <SuspenseWrapper>
            <MedicationFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_DETAIL,
        element: (
          <SuspenseWrapper>
            <MedicationFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_QUESTIONS_MANAGER,
        element: (
          <SuspenseWrapper>
            <MedicationQuestionsManagerPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_QUESTIONS,
        element: (
          <SuspenseWrapper>
            <MedicationQuestionsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_QUESTION_ADD,
        element: (
          <SuspenseWrapper>
            <MedicationQuestionFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_QUESTION_DETAIL,
        element: (
          <SuspenseWrapper>
            <MedicationQuestionFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_PROGRAM,
        element: (
          <SuspenseWrapper>
            <MedicationProgramPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.MEDICATION_PROGRAM_DETAIL,
        element: (
          <SuspenseWrapper>
            <MedicationProgramDetailPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PROVIDERS,
        element: (
          <SuspenseWrapper>
            <ProvidersPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PROVIDER_ADD,
        element: (
          <SuspenseWrapper>
            <ProviderFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PROVIDER_DETAIL,
        element: (
          <SuspenseWrapper>
            <ProviderFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.STAFF,
        element: (
          <SuspenseWrapper>
            <StaffPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.STAFF_ADD,
        element: (
          <SuspenseWrapper>
            <StaffFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.STAFF_DETAIL,
        element: (
          <SuspenseWrapper>
            <StaffFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.REDEEM_REQUESTS,
        element: (
          <SuspenseWrapper>
            <RedeemRequestsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.TRANSACTIONS,
        element: (
          <SuspenseWrapper>
            <TransactionsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.REFERRALS,
        element: (
          <SuspenseWrapper>
            <ReferralsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.REWARDS,
        element: (
          <SuspenseWrapper>
            <RewardsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.REWARD_ADD,
        element: (
          <SuspenseWrapper>
            <RewardFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.REWARD_DETAIL,
        element: (
          <SuspenseWrapper>
            <RewardFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SERVICES,
        element: (
          <SuspenseWrapper>
            <ServicesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SERVICE_ADD,
        element: (
          <SuspenseWrapper>
            <ServiceFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SERVICE_DETAIL,
        element: (
          <SuspenseWrapper>
            <ServiceFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.LOCATIONS,
        element: (
          <SuspenseWrapper>
            <LocationsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.LOCATION_ADD,
        element: (
          <SuspenseWrapper>
            <LocationFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.LOCATION_DETAIL,
        element: (
          <SuspenseWrapper>
            <LocationFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SUPPORT,
        element: (
          <SuspenseWrapper>
            <SupportPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SUPPORT_DETAIL,
        element: (
          <SuspenseWrapper>
            <SupportDetailPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.ORDERS,
        element: (
          <SuspenseWrapper>
            <OrdersPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.ORDER_ADD,
        element: (
          <SuspenseWrapper>
            <OrderFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.ORDER_DETAIL,
        element: (
          <SuspenseWrapper>
            <OrderDetailPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.POINT_TIERS,
        element: (
          <SuspenseWrapper>
            <PointTiersPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.POINT_TIER_ADD,
        element: (
          <SuspenseWrapper>
            <PointTierFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.POINT_TIER_DETAIL,
        element: (
          <SuspenseWrapper>
            <PointTierFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.USERS,
        element: (
          <SuspenseWrapper>
            <UsersPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SETTINGS,
        element: (
          <SuspenseWrapper>
            <SettingsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.APP_SETTINGS,
        element: (
          <SuspenseWrapper>
            <AppSettingsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.NOTIFICATIONS,
        element: <Navigate to={ROUTES.NOTIFICATIONS_SEND} replace />,
      },
      {
        path: ROUTES.NOTIFICATIONS_SEND,
        element: (
          <SuspenseWrapper>
            <NotificationsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.NOTIFICATIONS_SCHEDULED,
        element: (
          <SuspenseWrapper>
            <ScheduledNotificationsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.REPORTS,
        element: (
          <SuspenseWrapper>
            <ReportsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.WORKFLOWS,
        element: (
          <SuspenseWrapper>
            <WorkflowsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.WORKFLOW_ADD,
        element: (
          <SuspenseWrapper>
            <WorkflowFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.WORKFLOW_DETAIL,
        element: (
          <SuspenseWrapper>
            <WorkflowDetailPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.WORKFLOW_EDIT,
        element: (
          <SuspenseWrapper>
            <WorkflowFormPage />
          </SuspenseWrapper>
        ),
      },
      // Care Routes
      {
        path: ROUTES.CARE_CATEGORIES,
        element: (
          <SuspenseWrapper>
            <CareCategoriesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.CARE_CATEGORY_ADD,
        element: (
          <SuspenseWrapper>
            <CareCategoryFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.CARE_CATEGORY_DETAIL,
        element: (
          <SuspenseWrapper>
            <CareCategoryFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.CARE_GUIDES,
        element: (
          <SuspenseWrapper>
            <CareGuidesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.CARE_GUIDE_ADD,
        element: (
          <SuspenseWrapper>
            <CareGuideFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.CARE_GUIDE_DETAIL,
        element: (
          <SuspenseWrapper>
            <CareGuideFormPage />
          </SuspenseWrapper>
        ),
      },
      // Gallery Routes
      {
        path: ROUTES.GALLERY_CATEGORIES,
        element: (
          <SuspenseWrapper>
            <GalleryCategoriesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_CATEGORY_ADD,
        element: (
          <SuspenseWrapper>
            <GalleryCategoryFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_CATEGORY_DETAIL,
        element: (
          <SuspenseWrapper>
            <GalleryCategoryFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_TREATMENTS,
        element: (
          <SuspenseWrapper>
            <GalleryTreatmentsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_TREATMENT_ADD,
        element: (
          <SuspenseWrapper>
            <GalleryTreatmentFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_TREATMENT_DETAIL,
        element: (
          <SuspenseWrapper>
            <GalleryTreatmentFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_RESULTS,
        element: (
          <SuspenseWrapper>
            <GalleryResultsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_RESULT_ADD,
        element: (
          <SuspenseWrapper>
            <GalleryResultFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.GALLERY_RESULT_DETAIL,
        element: (
          <SuspenseWrapper>
            <GalleryResultFormPage />
          </SuspenseWrapper>
        ),
      },
      // AI Routes
      {
        path: ROUTES.AI_DOCS,
        element: (
          <SuspenseWrapper>
            <AiDocsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.AI_DOC_ADD,
        element: (
          <SuspenseWrapper>
            <AiDocFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.AI_DOC_DETAIL,
        element: (
          <SuspenseWrapper>
            <AiDocFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.QUICK_REPLIES,
        element: (
          <SuspenseWrapper>
            <QuickRepliesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.QUICK_REPLY_ADD,
        element: (
          <SuspenseWrapper>
            <QuickReplyFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.QUICK_REPLY_DETAIL,
        element: (
          <SuspenseWrapper>
            <QuickReplyFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SUPPORT_TICKETS,
        element: (
          <SuspenseWrapper>
            <SupportTicketsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.SUPPORT_TICKET_DETAIL,
        element: (
          <SuspenseWrapper>
            <SupportTicketDetailPage />
          </SuspenseWrapper>
        ),
      },
      // Gamification Routes
      {
        path: ROUTES.BADGES,
        element: (
          <SuspenseWrapper>
            <BadgesPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.BADGE_ADD,
        element: (
          <SuspenseWrapper>
            <BadgeFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.BADGE_DETAIL,
        element: (
          <SuspenseWrapper>
            <BadgeFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.STREAKS,
        element: (
          <SuspenseWrapper>
            <StreaksPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.STREAK_ADD,
        element: (
          <SuspenseWrapper>
            <StreakFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.STREAK_DETAIL,
        element: (
          <SuspenseWrapper>
            <StreakFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.USER_STREAKS,
        element: (
          <SuspenseWrapper>
            <UserStreaksPage />
          </SuspenseWrapper>
        ),
      },
      // Quiz Routes
      {
        path: ROUTES.RECOMMENDATION_QUIZ,
        element: (
          <SuspenseWrapper>
            <QuizPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.RECOMMENDATION_QUIZ_ADD,
        element: (
          <SuspenseWrapper>
            <QuizFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.RECOMMENDATION_QUIZ_DETAIL,
        element: (
          <SuspenseWrapper>
            <QuizFormPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.RECOMMENDATION_TAGS,
        element: (
          <SuspenseWrapper>
            <RecommendationTagsPage />
          </SuspenseWrapper>
        ),
      },
      // Pharmetika Routes
      {
        path: ROUTES.PHARMETIKA_PRODUCTS,
        element: (
          <SuspenseWrapper>
            <PharmetikaProductsPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: ROUTES.PHARMETIKA_PRODUCT_DETAIL,
        element: (
          <SuspenseWrapper>
            <PharmetikaProductDetailPage />
          </SuspenseWrapper>
        ),
      },
    ],
  },
])
// , { basename: '/refresh' });
