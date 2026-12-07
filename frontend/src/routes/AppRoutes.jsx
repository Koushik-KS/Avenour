import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { LoadingState } from "../components/common/StateFeedback";
import { AppLayout } from "../components/layout/AppLayout";
import { useAvenour } from "../context/AvenourContext";
import { AIAssistantPage } from "../pages/AIAssistantPage";
import { BodyEvolutionPage } from "../pages/BodyEvolutionPage";
import { BodyImpactPage } from "../pages/BodyImpactPage";
import { BodySystemsPage } from "../pages/BodySystemsPage";
import { CauseEffectPage } from "../pages/CauseEffectPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DigitalTwinPage } from "../pages/DigitalTwinPage";
import { LifestylePage } from "../pages/LifestylePage";
import { ProfilePage } from "../pages/ProfilePage";
import { SignInPage } from "../pages/SignInPage";
import { SignUpPage } from "../pages/SignUpPage";

function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAvenour();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-charcoal-950 flex items-center justify-center p-6">
        <LoadingState message="Verifying your AVENOUR session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, authLoading } = useAvenour();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-charcoal-950 flex items-center justify-center p-6">
        <LoadingState message="Checking authentication status..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/signin"
        element={
          <PublicOnlyRoute>
            <SignInPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicOnlyRoute>
            <SignUpPage />
          </PublicOnlyRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/digital-twin" element={<DigitalTwinPage />} />
        <Route path="/body-systems" element={<BodySystemsPage />} />
        <Route path="/body-impact" element={<BodyImpactPage />} />
        <Route path="/cause-effect" element={<CauseEffectPage />} />
        <Route path="/evolution" element={<BodyEvolutionPage />} />
        <Route path="/lifestyle" element={<LifestylePage />} />
        <Route path="/ai-assistant" element={<AIAssistantPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
