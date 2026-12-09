import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PublicLayout from './components/layout/PublicLayout';
import AdminLayout from './components/layout/AdminLayout';
import ProtectedAdminRoute from './components/auth/ProtectedAdminRoute';

import DashboardPage from './pages/public/DashboardPage';
import KpiPage from './pages/public/KpiPage';
import SdgsPage from './pages/public/SdgsPage';
import ReportsPage from './pages/public/ReportsPage';
import ProgramsImpactPage from './pages/public/ProgramsImpactPage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminKpiPage from './pages/admin/AdminKpiPage';
import AdminSdgsPage from './pages/admin/AdminSdgsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminProgramsImpactPage from './pages/admin/AdminProgramsImpactPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/kpi" element={<KpiPage />} />
            <Route path="/sdgs" element={<SdgsPage />} />
            <Route path="/laporan" element={<ReportsPage />} />
            <Route path="/program-dampak" element={<ProgramsImpactPage />} />
          </Route>

          {/* Admin Login (Hidden Route - no public nav link) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route index element={<Navigate to="/admin/kpi" replace />} />
            <Route path="kpi" element={<AdminKpiPage />} />
            <Route path="sdgs" element={<AdminSdgsPage />} />
            <Route path="laporan" element={<AdminReportsPage />} />
            <Route path="program-dampak" element={<AdminProgramsImpactPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
