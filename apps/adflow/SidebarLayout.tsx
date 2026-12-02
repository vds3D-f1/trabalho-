import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  DollarSign,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MonitorPlay,
  Settings,
  Users,
  X
} from 'lucide-react';
import { ADVIEW_PUBLIC_URL } from '../lib/api';
import { useAuth } from '../lib/auth';

const menuItems = [
  { to: '/', label: 'Visão Geral', icon: LayoutDashboard },
  { to: '/anuncios', label: 'Anúncios', icon: MonitorPlay },
  { to: '/campanhas', label: 'Campanhas', icon: Megaphone },
  { to: '/monetag', label: 'Integração Monetag', icon: Globe },
  { to: '/agentes', label: '100 Agentes', icon: Bot },
  { to: '/monitoramento', label: 'Monitoramento', icon: Activity },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/financeiro', label: 'Financeiro', icon: DollarSign },
  { to: '/alertas', label: 'Alertas', icon: Bell },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
  { to: '/administradores', label: 'Administradores', icon: Users },
  { to: '/logs', label: 'Logs do Sistema', icon: FileText }
];

export function SidebarLayout({ children }: { children: ReactNode }) {
  const { admin, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#0b1120] text-slate-200">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5">
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white">
              AD<span className="text-purple-400">FLOW</span>
            </span>
            <p className="text-[11px] text-slate-400">Central Operacional SaaS</p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-purple-950/40'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-800 p-4">
        <a
          href={ADVIEW_PUBLIC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-purple-300 transition hover:border-purple-500"
        >
          <span>Abrir Site ADVIEW</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        <div className="flex items-center justify-between rounded-xl bg-slate-900/90 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">{admin?.name}</p>
            <p className="truncate text-[11px] text-slate-400">{admin?.role}</p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            title="Sair"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64">{navContent}</div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-base font-extrabold text-slate-900">
            AD<span className="text-purple-600">FLOW</span>
          </span>
          <span className="text-xs font-medium text-slate-500">{admin?.role}</span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
