import React from 'react';

interface NavbarProps {
  currentTab: 'novo' | 'proximo' | 'historico';
  onTabChange: (tab: 'novo' | 'proximo' | 'historico') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onTabChange }) => {
  const navItems = [
    { id: 'novo', label: 'Novo Treino' },
    { id: 'proximo', label: 'Próximo Treino' },
    { id: 'historico', label: 'Histórico' },
  ] as const;

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 mb-6 bg-[#fcfbf9] px-5 py-3.5 shadow-2xs">
      <div className="flex items-center gap-3">
        <span className="font-mono text-lg text-rose-700 font-semibold">∴</span>
        <span className="font-mono text-xs uppercase tracking-widest text-stone-900 font-semibold">VOHUP</span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 bg-stone-100/80 p-1 rounded-xl">
        {navItems.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider transition-all rounded-lg ${
                isActive
                  ? 'bg-white text-rose-700 font-semibold shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
};