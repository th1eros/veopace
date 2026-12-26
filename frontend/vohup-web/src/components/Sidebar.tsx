import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  onOpenNewWorkout?: () => void;
  onLogout?: () => void;
}

const links = [
  { to: '/workouts', label: 'Treinos', icon: 'shoe' },
  { to: '/intelligence', label: 'Intelligence', icon: 'brain' },
];

const ShoeIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 16.5c2.5 0 4.2-.8 5.2-2.8l1.1-2.2 3.1 2.1c1.4 1 2.8 1.4 4.5 1.4H19a2 2 0 0 1 2 2v2H3v-2.5Z" />
    <path d="m9.3 11.5 2.1 1.4M7.8 14.2l2.2.8M3 19h18" />
  </svg>
);

const BrainCircuitIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 5.5a4 4 0 0 0-7.5 1.8A3.8 3.8 0 0 0 4 14.5a3.7 3.7 0 0 0 4 5h4" />
    <path d="M12 5.5a4 4 0 0 1 7.5 1.8 3.8 3.8 0 0 1 .5 7.2 3.7 3.7 0 0 1-4 5h-4" />
    <path d="M12 5.5v14M8 8.5h4M6.5 13H12m4-4.5h-4m5.5 4.5H12" />
    <path d="M8 8.5V6m8 2.5V6M6.5 13H4m13.5 0H20M8 17h4m4 0h-4" />
    <circle cx="8" cy="6" r="1" />
    <circle cx="16" cy="6" r="1" />
    <circle cx="4" cy="13" r="1" />
    <circle cx="20" cy="13" r="1" />
  </svg>
);

export const Sidebar: React.FC<SidebarProps> = ({ onOpenNewWorkout, onLogout }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const avatarUrl = (user as (typeof user & { avatarUrl?: string | null }) | null)?.avatarUrl;
  const initial = user?.name?.trim().charAt(0).toUpperCase() || 'U';

  const UserAvatar = ({ size = 'h-8 w-8' }: { size?: string }) => (
    avatarUrl ? (
      <img src={avatarUrl} alt="Foto do usuário" className={`${size} shrink-0 rounded-full border border-[var(--border)] object-cover`} />
    ) : (
      <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-[var(--surface-soft)] font-semibold text-[var(--primary-strong)]`}>
        {initial}
      </span>
    )
  );

  return (
    <>
      <aside className={`hidden md:flex bg-[var(--surface)] border-r border-[var(--border)] flex-col h-screen sticky top-0 transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'}`}>
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between min-h-[88px]">
          {!collapsed ? (
            <img src="/brand/VOHUPname.png" alt="VOHUP" className="h-16 w-auto max-w-[230px] object-contain" />
          ) : (
            <img src="/brand/VPsimbolo.png" alt="VOHUP" className="h-12 w-12 object-contain mx-auto" />
          )}
          <button type="button" onClick={() => setCollapsed(!collapsed)} className="shrink-0 text-2xl leading-none text-[var(--primary-strong)] transition hover:text-[var(--primary)]" title={collapsed ? 'Expandir menu' : 'Recolher menu'} aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}>
            {collapsed ? '›' : '‹'}
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-1.5">
          <button type="button" onClick={() => navigate('/dashboard')} className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--primary-strong)] hover:bg-[var(--surface)] text-left ${collapsed ? 'justify-center' : ''}`} title={collapsed ? user?.name || 'Perfil' : 'Abrir perfil e biometria'}>
            <UserAvatar />
            {!collapsed && <span className="min-w-0 flex-1 truncate font-semibold normal-case">{user?.name || 'Usuário'}</span>}
          </button>

          <button type="button" onClick={onOpenNewWorkout} className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--primary-strong)] hover:bg-[var(--surface-soft)] text-left ${collapsed ? 'justify-center' : ''}`} title={collapsed ? 'Novo Treino' : undefined}>
            <span>＋</span>
            {!collapsed && <span>Novo Treino</span>}
          </button>

          {links.map((link) => (
            <NavLink key={link.to} to={link.to} title={collapsed ? link.label : undefined} className={({ isActive }) => `flex items-center gap-3 px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider rounded-xl border transition ${collapsed ? 'justify-center' : ''} ${isActive ? 'border-[var(--border)] bg-[var(--surface-soft)] text-[var(--primary-strong)] font-semibold' : 'border-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--surface-soft)] hover:text-[var(--primary-strong)]'}`}>
              {link.icon === 'shoe' ? <ShoeIcon /> : <BrainCircuitIcon />}
              {!collapsed && <span className="truncate">{link.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-[var(--border)] p-3.5">
          {onLogout && (
            <button type="button" onClick={onLogout} className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--primary-strong)] hover:bg-[var(--surface-soft)] text-left font-semibold ${collapsed ? 'justify-center' : ''}`} title={collapsed ? 'Sair do Sistema' : undefined}>
              <span>⇥</span>
              {!collapsed && <span>Sair do Sistema</span>}
            </button>
          )}
        </div>
      </aside>

      <header className="md:hidden fixed top-0 inset-x-0 z-40 h-16 bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-between px-4">
        <img src="/brand/VOHUPname.png" alt="VOHUP" className="h-[44px] w-auto max-w-[230px] object-contain" />
        <div className="flex items-center gap-3">
          <button type="button" onClick={onOpenNewWorkout} className="rounded-xl bg-[var(--primary-strong)] px-3 py-2 text-xs font-semibold text-white">+ Treino</button>
          {onLogout && <button type="button" onClick={onLogout} aria-label="Sair" className="text-xs font-mono text-[var(--primary-strong)]">Sair</button>}
        </div>
      </header>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--surface)] border-t border-[var(--border)] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-3 gap-1">
          <button type="button" onClick={() => navigate('/dashboard')} className="flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-mono uppercase tracking-wide text-[var(--text-muted)]">
            <UserAvatar size="h-6 w-6" />
            <span className="max-w-full truncate">{user?.name || 'Perfil'}</span>
          </button>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-mono uppercase tracking-wide ${isActive ? 'text-[var(--primary-strong)] font-semibold bg-[var(--surface-soft)]' : 'text-[var(--text-muted)]'}`}>
              {link.icon === 'shoe' ? <ShoeIcon /> : <BrainCircuitIcon />}
              <span>{link.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
};