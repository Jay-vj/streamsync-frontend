import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import ScrollToTopButton from "./components/ScrollToTopButton";

// Auth Pages (small, loaded immediately)
import LoginPage from "./pages/auth/Login";
import RegisterPage from "./pages/auth/Register";
import VerifyOtpPage from "./pages/auth/VerifyOtp.jsx";
import VerifyEmailPage from "./pages/auth/VerifyEmail";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

// Role Portals (code-split so clients don't download admin/staff bundles)
const ClientMain = lazy(() => import("./pages/client/ClientMain"));
const ClientDashboard = lazy(() => import("./pages/client/ClientDashboard"));
const BookingForm = lazy(() => import("./pages/client/BookingForm"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const StaffDashboard = lazy(() => import("./pages/staff/StaffDashboard"));

const PageLoader = () => (
  <div className="h-screen w-full bg-black text-neutral-400 flex items-center justify-center text-sm tracking-wide">
    Loading StreamSync...
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
        <Route path="/" element={<LoginPage />} />

        {/* Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* --- CLIENT ROUTES --- */}
        <Route
          path="/client-main"
          element={
            <ProtectedRoute allowedRole="client">
              <ClientMain />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client/dashboard"
          element={
            <ProtectedRoute allowedRole="client">
              <ClientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client/booking"
          element={
            <ProtectedRoute allowedRole="client">
              <BookingForm />
            </ProtectedRoute>
          }
        />

        {/* Protected Admin & Staff Dashboards */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/dashboard"
          element={
            <ProtectedRoute allowedRole="staff">
              <StaffDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
      </Suspense>
      <ScrollToTopButton />
    </BrowserRouter>
  );
}

export default App;