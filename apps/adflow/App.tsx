import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SidebarLayout } from './components/SidebarLayout';
import { AuthProvider, useAuth } from './lib/auth';
import { AdminsPage } from './pages/AdminsPage';
import { AdsPage } from './pages/AdsPage';
import { AgentsPage } from './pages/AgentsPage';
import { AlertsPage } from './pages/AlertsPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { FinancialPage } from './pages/FinancialPage';
import { LoginPage } from './pages/LoginPage';
import { LogsPage } from './pages/LogsPage';
import { MonetagPage } from './pages/MonetagPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedRouter() {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Verificando sessão administrativa...
      </div>
    );
  }

  if (!admin) {
    return <LoginPage />;
  }

  return (
    <SidebarLayout>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/anuncios" element={<AdsPage />} />
        <Route path="/campanhas" element={<CampaignsPage />} />
        <Route path="/monetag" element={<MonetagPage />} />
        <Route path="/agentes" element={<AgentsPage />} />
        <Route path="/monitoramento" element={<MonitoringPage />} />
        <Route path="/relatorios" element={<ReportsPage />} />
        <Route path="/financeiro" element={<FinancialPage />} />
        <Route path="/alertas" element={<AlertsPage />} />
        <Route path="/configuracoes" element={<SettingsPage />} />
        <Route path="/administradores" element={<AdminsPage />} />
        <Route path="/logs" element={<LogsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SidebarLayout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProtectedRouter />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
