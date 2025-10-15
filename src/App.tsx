import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { QueryProvider } from "@/contexts/QueryContext";
import { AppProvider } from "@/contexts/AppContext";
import { LoginForm } from "@/components/LoginForm";
import { AppLayout } from "@/components/Layout/AppLayout";
import { Dashboard } from "@/pages/Dashboard";
import { Notices } from "@/pages/Notices";
import { Resources } from "@/pages/Resources";
import { Attendance } from "@/pages/Attendance";
import { Assignments } from "@/pages/Assignments";
import { QueryForum } from "@/pages/QueryForum";
import { StudentTracking } from "@/pages/StudentTracking";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Redirects initial root loads to /login (runs after AuthProvider so it can access auth)
const InitialLoginRedirect: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const ranRef = React.useRef(false);

  React.useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    // Always clear any existing session and force navigation to /login on first app load
    try {
      logout();
    } catch (e) {
      // ignore
    }
    navigate('/login', { replace: true });
  }, [location.pathname, navigate, logout]);

  return null;
};

const AuthenticatedApp = () => {
  const { user } = useAuth();
  const location = useLocation();

  // If not authenticated, show the login form inline so protected routes aren't shown
  if (!user) {
    return <LoginForm />;
  }
  // If user is authenticated and tries to visit /login, redirect to dashboard
  if (location.pathname === '/login') {
    return <Navigate to="/dashboard" replace />;
  }
  
  return (
    <AppLayout>
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/notices" element={<Notices />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/assignments" element={<Assignments />} />
        <Route path="/queries" element={<QueryForum />} />
        <Route path="/tracking" element={<StudentTracking />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppLayout>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <InitialLoginRedirect />
          <QueryProvider>
            <AppProvider>
              <AuthenticatedApp />
            </AppProvider>
          </QueryProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;