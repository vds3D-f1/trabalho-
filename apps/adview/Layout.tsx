import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShieldCheck, Tv, X } from 'lucide-react';

interface LayoutProps {
  siteName: string;
  tagline: string;
  children: ReactNode;
}

const navItems = [
  { to: '/', label: 'Publicidade' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/privacidade', label: 'Privacidade' },
  { to: '/cookies', label: 'Cookies' },
  { to: '/termos', label: 'Termos' },
  { to: '/contato', label: 'Contato' }
];

export function Layout({ siteName, tagline, children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col text-slate-100">
      <header className="sticky top-0 z-40 border-b border-[#1e294b]/80 bg-[#050711]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 shadow-lg shadow-purple-900/40 transition-transform group-hover:scale-105">
              <Tv className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-white">
                {siteName || 'ADVIEW'}
              </span>
              <span className="hidden text-xs text-slate-400 sm:block">{tagline}</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-[#1e294b] bg-[#0b1022] p-2 text-slate-200 md:hidden"
            aria-label="Abrir menu de navegação"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <nav className="border-t border-[#1e294b] bg-[#0b1022] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-purple-600/20 text-purple-300' : 'text-slate-300 hover:bg-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>

      <footer className="border-t border-[#1e294b]/80 bg-[#070a17]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-purple-400" />
              <span>{siteName || 'ADVIEW'} — Plataforma Pública de Publicidade</span>
            </div>
            <p className="text-xs text-slate-400">
              Exibição organizada de campanhas autorizadas e espaços publicitários oficiais com transparência.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
            <Link to="/sobre" className="hover:text-purple-300 transition-colors">
              Sobre o ADVIEW
            </Link>
            <Link to="/privacidade" className="hover:text-purple-300 transition-colors">
              Política de Privacidade
            </Link>
            <Link to="/cookies" className="hover:text-purple-300 transition-colors">
              Política de Cookies
            </Link>
            <Link to="/termos" className="hover:text-purple-300 transition-colors">
              Termos de Uso
            </Link>
            <Link to="/contato" className="hover:text-purple-300 transition-colors">
              Contato
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
