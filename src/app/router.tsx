
import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

// Public Pages
const HomePage = lazy(() => import("../pages/HomePage"));
const AboutPage = lazy(() => import("../pages/AboutPage"));
const ContactPage = lazy(() => import("../pages/ContactPage"));
const ProjectsPage = lazy(() => import("../pages/ProjectsPage"));
const PropertiesPage = lazy(() => import("../pages/PropertiesPage"));
const PropertyDetailsPage = lazy(() => import("../pages/PropertyDetailsPage"));
const ProjectDetailsPage = lazy(() => import("../pages/ProjectDetailsPage"));
const RequestPropertyPage = lazy(() => import("../pages/RequestPropertyPage"));
const NewsPage = lazy(() => import("../pages/NewsPage"));
const NewsDetailPage = lazy(() => import("../pages/NewsDetailPage"));
const PlaceholderPage = lazy(() => import("../pages/PlaceholderPage"));

// Admin Pages
const AdminLoginPage = lazy(() => import("../pages/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("../pages/AdminDashboardPage"));
const AdminProjectsPage = lazy(() => import("../pages/AdminProjectsPage"));
const AdminUnitsPage = lazy(() => import("../pages/AdminUnitsPage"));
const AdminImportPage = lazy(() => import("../pages/AdminImportPage"));
const AdminNewsPage = lazy(() => import("../pages/AdminNewsPage"));
const AdminSocialPublishingPage = lazy(() => import("../pages/AdminSocialPublishingPage"));
const AdminInquiriesPage = lazy(() => import("../pages/AdminInquiriesPage"));
const MarketingAnalyticsPage = lazy(() => import("../pages/MarketingAnalyticsPage"));
const MarketingCenterPage = lazy(() => import("../pages/MarketingCenterPage"));

// Admin Protection
const ProtectedAdminRoute = lazy(
  () => import("../components/ProtectedAdminRoute")
);

// ERP Pages
const ErpLoginPage = lazy(() => import("../pages/ErpLoginPage"));
const ErpChangePasswordPage = lazy(() => import("../pages/ErpChangePasswordPage"));
const ErpDashboardPage = lazy(() => import("../pages/ErpDashboardPage"));
const ErpUsersPage = lazy(() => import("../pages/ErpUsersPage"));
const ErpContractsPage = lazy(() => import("../pages/ErpContractsPage"));
const ErpFinancePage = lazy(() => import("../pages/ErpFinancePage"));

// ERP Protection
const ProtectedErpRoute = lazy(
  () => import("../components/ProtectedErpRoute")
);

export const router = createBrowserRouter([
  // Main Website
  { path: "/", element: <HomePage /> },
  { path: "/about", element: <AboutPage /> },
  { path: "/contact", element: <ContactPage /> },
  { path: "/projects", element: <ProjectsPage /> },
  { path: "/projects/:idOrSlug", element: <ProjectDetailsPage /> },
  { path: "/properties", element: <PropertiesPage /> },
  { path: "/properties/:idOrSlug", element: <PropertyDetailsPage /> },
  { path: "/request-property", element: <RequestPropertyPage /> },
  { path: "/news", element: <NewsPage /> },
  { path: "/news/:slug", element: <NewsDetailPage /> },

  // Admin Login
  { path: "/admin/login", element: <AdminLoginPage /> },

  // Protected Admin Routes
  {
    element: <ProtectedAdminRoute />,
    children: [
      { path: "/admin", element: <AdminDashboardPage /> },
      { path: "/admin/dashboard", element: <AdminDashboardPage /> },
      { path: "/admin/projects", element: <AdminProjectsPage /> },
      { path: "/admin/units", element: <AdminUnitsPage /> },
      { path: "/admin/units/import", element: <AdminImportPage /> },
      { path: "/admin/news", element: <AdminNewsPage /> },
      { path: "/admin/social-publishing", element: <AdminSocialPublishingPage /> },
      { path: "/admin/inquiries", element: <AdminInquiriesPage /> },
      { path: "/admin/marketing-analytics", element: <MarketingAnalyticsPage /> },
      { path: "/admin/marketing-center", element: <MarketingCenterPage /> },
    ],
  },

  // ERP Login
  { path: "/erp/login", element: <ErpLoginPage /> },

  // Protected ERP Routes
  {
    element: <ProtectedErpRoute />,
    children: [
      { path: "/erp", element: <ErpDashboardPage /> },
      { path: "/erp/users", element: <ErpUsersPage /> },
      { path: "/erp/contracts", element: <ErpContractsPage /> },
      { path: "/erp/finance", element: <ErpFinancePage /> },
      { path: "/erp/change-password", element: <ErpChangePasswordPage /> },
    ],
  },

  // Placeholder
  {
    path: "/coming-soon",
    element: (
      <PlaceholderPage
        title="قريبًا"
        description="نعمل على تجهيز هذه الصفحة، وستكون متاحة قريبًا."
      />
    ),
  },

  // Unknown Routes
  { path: "*", element: <Navigate to="/" replace /> },
]);

export default router;
