import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { PageLoader } from './components/common/LoadingSkeleton';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdminLayout } from './layouts/AdminLayout';

// Lazy-loaded routes for optimal RAM & initial load on Intel Core i5 / 8 GB RAM systems
const LandingPage = lazy(() =>
  import('./pages/public/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const AboutPage = lazy(() =>
  import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/public/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/public/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

const UserDashboard = lazy(() =>
  import('./pages/citizen/UserDashboard').then((m) => ({ default: m.UserDashboard }))
);
const ReportPotholePage = lazy(() =>
  import('./pages/citizen/ReportPotholePage').then((m) => ({ default: m.ReportPotholePage }))
);
const AIDetectionPage = lazy(() =>
  import('./pages/citizen/AIDetectionPage').then((m) => ({ default: m.AIDetectionPage }))
);
const BikeRideMonitorPage = lazy(() =>
  import('./pages/citizen/BikeRideMonitorPage').then((m) => ({ default: m.BikeRideMonitorPage }))
);
const MapPage = lazy(() =>
  import('./pages/citizen/MapPage').then((m) => ({ default: m.MapPage }))
);
const MyReportsPage = lazy(() =>
  import('./pages/citizen/MyReportsPage').then((m) => ({ default: m.MyReportsPage }))
);
const ReportDetailsPage = lazy(() =>
  import('./pages/citizen/ReportDetailsPage').then((m) => ({ default: m.ReportDetailsPage }))
);
const ComplaintTrackingPage = lazy(() =>
  import('./pages/citizen/ComplaintTrackingPage').then((m) => ({ default: m.ComplaintTrackingPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/citizen/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/citizen/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/citizen/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const RepairManagementPage = lazy(() =>
  import('./pages/admin/RepairManagementPage').then((m) => ({ default: m.RepairManagementPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/admin/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const ReportChatbot = lazy(() =>
  import('./components/chat/ReportChatbot').then((m) => ({ default: m.ReportChatbot }))
);

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <BrowserRouter>
                <Suspense fallback={<PageLoader label="Loading RoadGuard AI..." />}>
                  <Routes>
                    {/* Public Layout Routes */}
                    <Route element={<PublicLayout />}>
                      <Route path="/" element={<LandingPage />} />
                      <Route path="/map" element={<MapPage />} />
                      <Route path="/bike-mode" element={<BikeRideMonitorPage />} />
                      <Route path="/ai-detection" element={<AIDetectionPage />} />
                      <Route path="/about" element={<AboutPage />} />
                      <Route path="/contact" element={<ContactPage />} />
                      <Route path="/privacy" element={<PrivacyPage />} />
                      <Route path="/terms" element={<TermsPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/reset-password" element={<ResetPasswordPage />} />
                    </Route>

                    {/* Protected Citizen Dashboard Routes */}
                    <Route
                      element={
                        <ProtectedRoute>
                          <DashboardLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route path="/dashboard" element={<UserDashboard />} />
                      <Route path="/report" element={<ReportPotholePage />} />
                      <Route path="/my-reports" element={<MyReportsPage />} />
                      <Route path="/reports/:id" element={<ReportDetailsPage />} />
                      <Route path="/tracking" element={<ComplaintTrackingPage />} />
                      <Route path="/notifications" element={<NotificationsPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                    </Route>

                    {/* Protected Administrator Routes */}
                    <Route
                      element={
                        <ProtectedRoute requireAdmin>
                          <AdminLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/admin/reports" element={<AdminReportsPage />} />
                      <Route path="/admin/repairs" element={<RepairManagementPage />} />
                      <Route path="/admin/analytics" element={<AnalyticsPage />} />
                      <Route path="/admin/users" element={<AdminUsersPage />} />
                    </Route>

                    {/* Fallback 404 */}
                    <Route element={<PublicLayout />}>
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Routes>
                </Suspense>
                <ToastContainer />
                <Suspense fallback={null}>
                  <ReportChatbot />
                </Suspense>
              </BrowserRouter>
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
