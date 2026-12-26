import React from 'react';

export type TrainingFilterType = 'ALL' | 'Leve' | 'Intervalado' | 'Longo' | 'Tempo' | 'Regenerativo' | 'Tiro';

interface TrainingFiltersProps {
  selectedType: string;
  onSelectType: (type: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

const TYPES: string[] = ['ALL', 'Leve', 'Intervalado', 'Longo', 'Tempo', 'Regenerativo'];

export const TrainingFilters: React.FC<TrainingFiltersProps> = ({
  selectedType,
  onSelectType,
  searchQuery,
  onSearchChange,
}) => (
  <div className="rounded-2xl bg-[#fcfbf9] border border-stone-200/80 p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
    <div className="flex flex-wrap gap-1.5">
      {TYPES.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onSelectType(t)}
          className={`px-3 py-1 rounded-full text-xs transition-colors ${
            selectedType === t ? 'bg-rose-700 text-white font-medium' : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
          }`}
        >
          {t === 'ALL' ? 'Todos' : t}
        </button>
      ))}
    </div>
    <input
      type="text"
      value={searchQuery}
      onChange={(e) => onSearchChange(e.target.value)}
      placeholder="Buscar treino..."
      className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 sm:w-52 outline-none focus:border-rose-400"
    />
  </div>
);