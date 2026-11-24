import { createBrowserRouter, Navigate } from "react-router-dom";

// Public Pages
import HomePage from "../pages/HomePage";
import AboutPage from "../pages/AboutPage";
import ContactPage from "../pages/ContactPage";
import ProjectsPage from "../pages/ProjectsPage";
import PropertiesPage from "../pages/PropertiesPage";
import PropertyDetailsPage from "../pages/PropertyDetailsPage";
import ProjectDetailsPage from "../pages/ProjectDetailsPage";
import RequestPropertyPage from "../pages/RequestPropertyPage";
import NewsPage from "../pages/NewsPage";
import NewsDetailPage from "../pages/NewsDetailPage";
import PlaceholderPage from "../pages/PlaceholderPage";

// Existing Admin Pages
import AdminLoginPage from "../pages/AdminLoginPage";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import AdminProjectsPage from "../pages/AdminProjectsPage";
import AdminUnitsPage from "../pages/AdminUnitsPage";
import AdminImportPage from "../pages/AdminImportPage";
import AdminNewsPage from "../pages/AdminNewsPage";
import AdminSocialPublishingPage from "../pages/AdminSocialPublishingPage";
import AdminInquiriesPage from "../pages/AdminInquiriesPage";
import MarketingAnalyticsPage from "../pages/MarketingAnalyticsPage";
import MarketingCenterPage from "../pages/MarketingCenterPage";

// Existing Admin Protection
import ProtectedAdminRoute from "../components/ProtectedAdminRoute";

// Separate ERP Pages and Protection
import ErpLoginPage from "../pages/ErpLoginPage";
import ErpChangePasswordPage from "../pages/ErpChangePasswordPage";
import ErpDashboardPage from "../pages/ErpDashboardPage";
import ErpUsersPage from "../pages/ErpUsersPage";
import ErpContractsPage from "../pages/ErpContractsPage";
import ErpFinancePage from "../pages/ErpFinancePage";
import ProtectedErpRoute from "../components/ProtectedErpRoute";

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

  // Existing Admin Login
  { path: "/admin/login", element: <AdminLoginPage /> },

  // Existing Protected Admin Routes - kept separate from ERP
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

  // ERP Login - intentionally public so users can authenticate
  { path: "/erp/login", element: <ErpLoginPage /> },

  // ERP routes - protected independently from the existing Admin portal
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

  // Placeholder Pages
  {
    path: "/coming-soon",
    element: (
      <PlaceholderPage
        title="قريبًا"
        description="نعمل على تجهيز هذه الصفحة، وستكون متاحة قريبًا."
      />
    ),
  },

  // Redirect Unknown Routes
  { path: "*", element: <Navigate to="/" replace /> },
]);

export default router;
