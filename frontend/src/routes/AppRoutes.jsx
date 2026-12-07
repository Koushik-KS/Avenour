import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { BodyEvolutionPage } from "../pages/BodyEvolutionPage";
import { BodyImpactPage } from "../pages/BodyImpactPage";
import { BodySystemsPage } from "../pages/BodySystemsPage";
import { CauseEffectPage } from "../pages/CauseEffectPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DigitalTwinPage } from "../pages/DigitalTwinPage";
import { LifestylePage } from "../pages/LifestylePage";
import { ProfilePage } from "../pages/ProfilePage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/digital-twin" element={<DigitalTwinPage />} />
        <Route path="/lifestyle" element={<LifestylePage />} />
        <Route path="/body-systems" element={<BodySystemsPage />} />
        <Route path="/body-impact" element={<BodyImpactPage />} />
        <Route path="/cause-effect" element={<CauseEffectPage />} />
        <Route path="/evolution" element={<BodyEvolutionPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
