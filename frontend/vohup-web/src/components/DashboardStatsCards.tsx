
import React from 'react';

interface DashboardStatsCardsProps {
  totalPlannedKm: number;
  totalExecutedKm: number;
  totalPlannedMin: number;
  totalExecutedMin: number;
  completedCount: number;
  totalCount: number;
  adherencePercent: number | null;
}

interface StatCardProps {
  label: string;
  planned?: string;
  executed?: string;
  value?: string;
  description?: string;
  highlight?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({
  label,
  planned,
  executed,
  value,
  description,
  highlight = false,
}) => (
  <div className="rounded-2xl border border-stone-200/80 bg-[#fcfbf9] p-4 shadow-sm transition-all hover:border-stone-300">
    <span className="block text-[11px] font-medium uppercase tracking-wider text-stone-500">
      {label}
    </span>

    {planned !== undefined && executed !== undefined ? (
      <div className="mt-3 space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-stone-500">Planejado</span>
          <span className="text-base font-semibold tabular-nums text-stone-900">
            {planned}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-stone-500">Executado</span>
          <span className="text-base font-semibold tabular-nums text-rose-700">
            {executed}
          </span>
        </div>
      </div>
    ) : (
      <div className="mt-3">
        <span
          className={`text-2xl font-semibold tracking-tight tabular-nums ${
            highlight ? 'text-rose-700' : 'text-stone-900'
          }`}
        >
          {value}
        </span>
        {description && (
          <p className="mt-1 text-xs text-stone-500">{description}</p>
        )}
      </div>
    )}
  </div>
);

export const DashboardStatsCards: React.FC<DashboardStatsCardsProps> = ({
  totalPlannedKm,
  totalExecutedKm,
  totalPlannedMin,
  totalExecutedMin,
  completedCount,
  totalCount,
  adherencePercent,
}) => (
  <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard
      label="Distância"
      planned={`${totalPlannedKm.toFixed(1)} km`}
      executed={`${totalExecutedKm.toFixed(1)} km`}
    />

    <StatCard
      label="Duração"
      planned={`${Math.round(totalPlannedMin)} min`}
      executed={`${Math.round(totalExecutedMin)} min`}
    />

    <StatCard
      label="Treinos concluídos"
      value={`${completedCount} / ${totalCount}`}
      description="Treinos com sessão registrada"
    />

    <StatCard
      label="Adesão"
      value={adherencePercent !== null ? `${adherencePercent.toFixed(1)}%` : '—'}
      description="Treinos com execução registrada"
      highlight
    />
  </section>
);
