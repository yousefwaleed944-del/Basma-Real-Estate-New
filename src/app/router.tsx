import { createBrowserRouter, Navigate } from "react-router-dom";

// Public Pages
import HomePage from "../pages/HomePage";
import AboutPage from "../pages/AboutPage";
import ContactPage from "../pages/ContactPage";
import ProjectsPage from "../pages/ProjectsPage";
import PropertiesPage from "../pages/PropertiesPage";
import PropertyDetailsPage from "../pages/PropertyDetailsPage";
import RequestPropertyPage from "../pages/RequestPropertyPage";
import NewsPage from "../pages/NewsPage";
import NewsDetailPage from "../pages/NewsDetailPage";
import PlaceholderPage from "../pages/PlaceholderPage";

// Admin Pages
import AdminLoginPage from "../pages/AdminLoginPage";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import AdminUnitsPage from "../pages/AdminUnitsPage";
import AdminImportPage from "../pages/AdminImportPage";
import AdminNewsPage from "../pages/AdminNewsPage";
import AdminSocialPublishingPage from "../pages/AdminSocialPublishingPage";

// Admin Protection
import ProtectedAdminRoute from "../components/ProtectedAdminRoute";

export const router = createBrowserRouter([
  // Main Website
  {
    path: "/",
    element: <HomePage />,
  },
  {
    path: "/about",
    element: <AboutPage />,
  },
  {
    path: "/contact",
    element: <ContactPage />,
  },
  {
    path: "/projects",
    element: <ProjectsPage />,
  },
  {
    path: "/projects/:idOrSlug",
    element: <PropertyDetailsPage />,
  },
  {
    path: "/properties",
    element: <PropertiesPage />,
  },
  {
    path: "/properties/:idOrSlug",
    element: <PropertyDetailsPage />,
  },
  {
    path: "/request-property",
    element: <RequestPropertyPage />,
  },
  {
    path: "/news",
    element: <NewsPage />,
  },
  {
    // News article details page
    path: "/news/:slug",
    element: <NewsDetailPage />,
  },

  // Admin Login
  {
    path: "/admin/login",
    element: <AdminLoginPage />,
  },

  // Protected Admin Routes
  {
    element: <ProtectedAdminRoute />,
    children: [
      {
        path: "/admin",
        element: <AdminDashboardPage />,
      },
      {
        path: "/admin/dashboard",
        element: <AdminDashboardPage />,
      },
      {
        path: "/admin/units",
        element: <AdminUnitsPage />,
      },
      {
        path: "/admin/units/import",
        element: <AdminImportPage />,
      },
      {
        path: "/admin/news",
        element: <AdminNewsPage />,
      },
      {
        path: "/admin/social-publishing",
        element: <AdminSocialPublishingPage />,
      },
    ],
  },

  // Placeholder Pages
  {
    path: "/coming-soon",
    element: <PlaceholderPage />,
  },

  // Redirect Unknown Routes
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

export default router;
