import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage, CreateAccountPage } from '../pages/AuthPages.jsx';
import { AnalyticsPage, CitizenPage, CommandPage, HomePage, IncidentsPage, IntelligencePage, ResourcesPage, RoutesPage } from '../pages/WorkspacePages.jsx';
import { AppShell } from '../components/AppShell.jsx';
import { RequireAuth } from '../components/AuthProvider.jsx';

export function AppRoutes({ mode, onThemeChange }) {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<CreateAccountPage />} />
      <Route path="/create-account" element={<CreateAccountPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell mode={mode} onThemeChange={onThemeChange} />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/citizen" element={<CitizenPage />} />
          <Route path="/command" element={<CommandPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/intelligence" element={<IntelligencePage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}