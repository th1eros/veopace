import React, { useMemo, useState } from 'react';
import type { TrainingItem } from '../types/training';

interface PlannedVsExecutedCircularProps {
  trainings: TrainingItem[];
}

type MetricMode = 'km' | 'min';

const DONE_STATUSES = new Set(['completed', 'done', 'concluido', 'concluído']);

function parseDurationMinutes(raw?: number | string): number {
  if (typeof raw === 'number' && !Number.isNaN(raw)) return raw;
  const text = String(raw ?? '').trim();
  if (!text) return 0;

  const parts = text.split(':').map(Number);
  if (parts.length === 3 && parts.every(n => !Number.isNaN(n))) return parts[0] * 60 + parts[1] + parts[2] / 60;
  if (parts.length === 2 && parts.every(n => !Number.isNaN(n))) return parts[0] + parts[1] / 60;

  const num = Number(text);
  return Number.isNaN(num) ? 0 : num;
}

function getPlannedKm(t: TrainingItem): number {
  const rec = t as unknown as Record<string, unknown>;
  const raw = rec.plannedDistanceKm ?? t.distance ?? rec.expectedDistance ?? 0;
  const num = Number(String(raw).replace(',', '.'));
  return Number.isNaN(num) ? 0 : num;
}

function getExecutedKm(t: TrainingItem): number {
  const rec = t as unknown as Record<string, unknown>;
  const actual = rec.actualDistanceKm ?? rec.executedDistanceKm;

  if (actual !== undefined && actual !== null && String(actual).trim() !== '') {
    const num = Number(String(actual).replace(',', '.'));
    if (!Number.isNaN(num)) return num;
  }

  return DONE_STATUSES.has(String(rec.status ?? '').toLowerCase()) ? getPlannedKm(t) : 0;
}

function getPlannedMin(t: TrainingItem): number {
  const rec = t as unknown as Record<string, unknown>;
  if (typeof rec.durationMinutes === 'number' && !Number.isNaN(rec.durationMinutes)) return rec.durationMinutes;
  return parseDurationMinutes((rec.plannedDuration ?? t.duration) as number | string | undefined);
}

function getExecutedMin(t: TrainingItem): number {
  const rec = t as unknown as Record<string, unknown>;
  const actual = rec.actualDuration ?? rec.executedDuration;

  if (actual !== undefined && actual !== null && String(actual).trim() !== '') {
    return parseDurationMinutes(actual as number | string);
  }

  return DONE_STATUSES.has(String(rec.status ?? '').toLowerCase()) ? getPlannedMin(t) : 0;
}

function formatDay(isoDate?: string): string {
  const safe = typeof isoDate === 'string' ? isoDate : '';
  const match = safe.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[3]}/${match[2]}`;

  const date = new Date(safe);
  if (Number.isNaN(date.getTime())) return '—';

  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export const PlannedVsExecutedCircular: React.FC<PlannedVsExecutedCircularProps> = ({ trainings }) => {
  const [metric, setMetric] = useState<MetricMode>('km');

  const { totals, rows } = useMemo(() => {
    const map = new Map<string, {
      key: string;
      label: string;
      planKm: number;
      execKm: number;
      planMin: number;
      execMin: number;
    }>();

    let planKmTotal = 0;
    let execKmTotal = 0;
    let planMinTotal = 0;
    let execMinTotal = 0;

    trainings.forEach((t, index) => {
      const pKm = getPlannedKm(t);
      const eKm = getExecutedKm(t);
      const pMin = getPlannedMin(t);
      const eMin = getExecutedMin(t);

      planKmTotal += pKm;
      execKmTotal += eKm;
      planMinTotal += pMin;
      execMinTotal += eMin;

      const rawDate = typeof t.date === 'string' ? t.date : '';
      const dateKey = rawDate.slice(0, 10);
      const key = dateKey || `undated-${t.id ?? index}`;

      const current = map.get(key) ?? {
        key,
        label: dateKey ? formatDay(rawDate) : '—',
        planKm: 0,
        execKm: 0,
        planMin: 0,
        execMin: 0,
      };

      current.planKm += pKm;
      current.execKm += eKm;
      current.planMin += pMin;
      current.execMin += eMin;
      map.set(key, current);
    });

    const plannedTotal = metric === 'km' ? planKmTotal : Math.round(planMinTotal);
    const executedTotal = metric === 'km' ? execKmTotal : Math.round(execMinTotal);
    const pctTotal = plannedTotal > 0 ? Math.min(100, Math.round(executedTotal / plannedTotal * 100)) : 0;

    const sortedRows = Array.from(map.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map(d => {
        const planned = metric === 'km' ? d.planKm : Math.round(d.planMin);
        const executed = metric === 'km' ? d.execKm : Math.round(d.execMin);
        const pct = planned > 0 ? Math.min(100, Math.round(executed / planned * 100)) : 0;
        return { key: d.key, label: d.label, planned, executed, pct };
      });

    return {
      totals: { planned: plannedTotal, executed: executedTotal, pct: pctTotal },
      rows: sortedRows,
    };
  }, [trainings, metric]);

  const fmt = (value: number) => metric === 'km' ? `${value.toFixed(1)} km` : `${Math.round(value)} min`;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - totals.pct / 100 * circumference;

  return (
    <div className="space-y-4 text-[#1F1B24]">
      <section className="flex flex-col gap-4 rounded-2xl border border-[#F7CAD6] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-4">
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 124 124" role="img" aria-label={`Execução de ${totals.pct}%`}>
              <circle cx="62" cy="62" r={radius} fill="none" stroke="#FDE4EA" strokeWidth="10" />
              <circle cx="62" cy="62" r={radius} fill="none" stroke="#F0447C" strokeWidth="10" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className="transition-all duration-500" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-xl font-semibold text-[#D4245F]">{totals.pct}%</span>
              <span className="font-mono text-[10px] text-[#6B6475]">executado</span>
            </div>
          </div>

          <div className="min-w-0 space-y-2">
            <span className="block font-mono text-[10px] uppercase tracking-widest text-[#6B6475]">Comparativo geral</span>
            <h2 className="text-base font-semibold">
              {fmt(totals.executed)}
              <span className="ml-1 font-mono text-xs font-normal text-[#6B6475]">/ {fmt(totals.planned)}</span>
            </h2>
            <div className="flex flex-wrap gap-3 text-[10px] text-[#6B6475]">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F7CAD6]" />Planejado</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F0447C]" />Executado</span>
            </div>
          </div>
        </div>

        <div className="inline-flex self-start rounded-xl border border-[#F7CAD6] bg-[#FFF5F7] p-1 sm:self-center">
          {(['km', 'min'] as MetricMode[]).map(option => (
            <button
              key={option}
              type="button"
              onClick={() => setMetric(option)}
              aria-pressed={metric === option}
              className={`rounded-lg px-4 py-1.5 font-mono text-xs transition-all duration-200 ${
                metric === option ? 'bg-white font-semibold text-[#D4245F] shadow-sm' : 'text-[#6B6475] hover:text-[#D4245F]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#F7CAD6] bg-white shadow-sm">
        <header className="flex items-center justify-between gap-2 border-b border-[#F7CAD6] px-4 py-3">
          <span className="text-xs font-semibold">Planejado x Executado por dia</span>
          <span className="font-mono text-[10px] text-[#6B6475]">{rows.length} {rows.length === 1 ? 'dia' : 'dias'}</span>
        </header>

        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-[#6B6475]">Nenhum treino para comparar.</p>
        ) : (
          <div className="divide-y divide-[#F7CAD6]">
            {rows.map(row => (
              <div key={row.key} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-200 hover:bg-[#FFF5F7]">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F0447C]" />
                  <div className="min-w-0 space-y-0.5">
                    <span className="block font-mono text-xs font-semibold">{row.label}</span>
                    <span className="block truncate font-mono text-[10px] text-[#6B6475]">
                      Plan {fmt(row.planned)} · Exec {fmt(row.executed)}
                    </span>
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F7CAD6] bg-[#FFF5F7] font-mono text-[11px] font-semibold text-[#D4245F]">
                  {row.pct}%
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};