import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "./context/AuthContext";
import { LoadingState } from "./components/ui";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import Layout from "./components/Layout";
import ReportsPage from "./pages/ReportsPage";
import NewReportPage from "./pages/NewReportPage";
import ReportDetailPage from "./pages/ReportDetailPage";
import MapPage from "./pages/MapPage";
import NotificationsPage from "./pages/NotificationsPage";
import ManagementPage from "./pages/ManagementPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import ProfilePage from "./pages/ProfilePage";
import AuditPage from "./pages/AuditPage";

function ProtectedWorkspace() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout />;
}

function RequireRole({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <Navigate to="/app/dashboard" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={!loading && user ? <Navigate to="/app" replace /> : <AuthPage mode="login" />} />
      <Route path="/register" element={!loading && user ? <Navigate to="/app" replace /> : <AuthPage mode="register" />} />
      <Route path="/app" element={<ProtectedWorkspace />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="reports/new" element={<RequireRole roles={["citizen"]}><NewReportPage /></RequireRole>} />
        <Route path="reports/:reportId" element={<ReportDetailPage />} />
        <Route path="map" element={<MapPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="people" element={<RequireRole roles={["administrator"]}><ManagementPage /></RequireRole>} />
        <Route path="departments" element={<RequireRole roles={["administrator"]}><DepartmentsPage /></RequireRole>} />
        <Route path="audit" element={<RequireRole roles={["administrator"]}><AuditPage /></RequireRole>} />
      </Route>
      <Route path="*" element={<Navigate to={user ? "/app" : "/login"} replace />} />
    </Routes>
  );
}
