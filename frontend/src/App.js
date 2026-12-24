import Planning from "./components/planning";
import Navbar from "./components/navbar";
import TopBar from "./components/topbar";
import Teacher from "./components/teacher";
import ClassRoom from "./components/class";
import Subject from "./components/subject";
import AdminMessages from "./components/admin/AdminMessages";
import AnnonceManagement from "./components/admin/AnnonceManagement";
import CodeAccesManagement from "./components/admin/CodeAccesManagement";
import NotificationHistory from "./components/notifications/NotificationHistory";
import PushSubscriptionManager from "./components/notifications/PushSubscriptionManager";
import InstallPrompt from "./components/notifications/InstallPrompt";

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import { useState } from "react";
import { Toaster } from "sonner";

import Login from "./components/auth/login";
import Dashboard from "./components/dashboard";
import Register from "./components/auth/register";
import Disponibility from "./components/statistics/disponibility";
import TeacherHour from "./components/statistics/teacherHour";
import Week from "./components/statistics/week";
import Profil from "./components/settings/profil";
import Sector from "./components/settings/sector";
import ForgotPassword from "./components/auth/forgetPassword";
import Users from "./components/users";
import Audit from "./components/audit";
import Corbeille from "./components/corbeille";
import TestPublishModal from "./components/publish/testPublishModal";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { MessageNotificationProvider } from "./context/MessageNotificationContext";
import { ConfirmDialogProvider } from "./components/common/ConfirmDialog";
import { TeacherLayout } from "./components/teacher/TeacherLayout";
import TeacherDashboard from "./pages/teacher/Dashboard";
import TeacherSchedule from "./pages/teacher/Schedule";
import TeacherAvailability from "./pages/teacher/Availability";
import TeacherMessages from "./pages/teacher/Messages";
import TeacherAnnouncements from "./pages/teacher/Announcements";
import TeacherCancellations from "./pages/teacher/Cancellations";
import TeacherNotifications from "./pages/teacher/Notifications";
import TeacherSettings from "./pages/teacher/Settings";

function PrivateRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, isLoading, role } = useAuth();

  if (isLoading) return <div>Chargement de votre session...</div>;

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (!role) return <div>Rôle utilisateur non reconnu.</div>;

  if (!allowedRoles.includes(role)) {
    return role === "teacher" ? (
      <Navigate to="/teacher/dashboard" replace />
    ) : (
      <Navigate to="/dashboard" replace />
    );
  }

  return children ?? <Outlet />;
}

function PublicRoute({ children }) {
  const { isAuthenticated, isLoading, role } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        Chargement...
      </div>
    );
  }

  if (isAuthenticated) {
    if (role === "teacher") {
      return <Navigate to="/teacher/dashboard" replace />;
    }

    if (role === "admin" || role === "secretary") {
      return <Navigate to="/dashboard" replace />;
    }

    return (
      <div className="flex h-screen items-center justify-center">
        Rôle utilisateur non reconnu.
      </div>
    );
  }

  return children;
}

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <InstallPrompt />

      <Navbar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <TopBar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />

      <div className="sm:ml-64 min-h-screen flex flex-col bg-slate-50">
        <main className="flex-1 pt-24 px-6 pb-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function AppContent() {
  return (
    <>
      <Toaster
        position="top-center"
        richColors
        closeButton
        duration={4000}
        theme="light"
      />

      <ConfirmDialogProvider>
        <Routes>
        {/* Routes publiques */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/forgotPassword"
          element={
            <PublicRoute>
              <ForgotPassword />
            </PublicRoute>
          }
        />

        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* Espace administration */}
        <Route element={<PrivateRoute allowedRoles={["admin", "secretary"]} />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/enseignant" element={<Teacher />} />
            <Route path="/planning" element={<Planning />} />
            <Route path="/salle" element={<ClassRoom />} />
            <Route path="/matiere" element={<Subject />} />

            <Route
              path="/statistique/disponibilite"
              element={<Disponibility />}
            />
            <Route
              path="/statistique/heures-enseignants"
              element={<TeacherHour />}
            />
            <Route path="/statistique/semaine" element={<Week />} />

            <Route path="/parametre/profile" element={<Profil />} />
            <Route path="/profile" element={<Profil />} />
            <Route path="/parametre/curcus" element={<Sector />} />

            <Route path="/users" element={<Users />} />
            <Route path="/audit" element={<Audit />} />
            <Route path="/admin/messages" element={<AdminMessages />} />
            <Route path="/annonces" element={<AnnonceManagement />} />
            <Route path="/codes-acces" element={<CodeAccesManagement />} />
            <Route path="/notifications" element={<NotificationHistory />} />
            <Route
              path="/notifications/preferences"
              element={<PushSubscriptionManager />}
            />
            <Route path="/corbeille" element={<Corbeille />} />

            <Route index element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Route>

        {/* Espace enseignant */}
        <Route
          path="/teacher"
          element={
            <PrivateRoute allowedRoles={["teacher"]}>
              <TeacherLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<Navigate to="/teacher/dashboard" replace />} />

          <Route path="dashboard" element={<TeacherDashboard />} />
          <Route path="schedule" element={<TeacherSchedule />} />
          <Route path="availability" element={<TeacherAvailability />} />
          <Route path="messages" element={<TeacherMessages />} />
          <Route path="announcements" element={<TeacherAnnouncements />} />
          <Route path="cancellations" element={<TeacherCancellations />} />
          <Route path="notifications" element={<TeacherNotifications />} />
          <Route path="settings" element={<TeacherSettings />} />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </ConfirmDialogProvider>
    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <MessageNotificationProvider>
          <div className="App min-h-screen bg-slate-50 text-slate-800 antialiased">
            <AppContent />
          </div>
        </MessageNotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
