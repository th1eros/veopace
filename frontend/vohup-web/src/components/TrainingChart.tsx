import React, { useMemo, useState } from 'react';
import type { TrainingItem } from '../types/training';

interface TrainingChartProps {
  trainings: TrainingItem[];
}

type ChartMetric = 'km' | 'min';

function parseDurationMinutes(raw?: number | string): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }

  const text = String(raw ?? '').trim();

  if (!text) return 0;

  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)(?:\.(\d+))?$/.exec(text);

  if (match) {
    const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;

    return (
      Number(days) * 1440 +
      Number(hours) * 60 +
      Number(minutes) +
      Number(seconds) / 60 +
      Number(`0.${fraction}`) / 60
    );
  }

  const parts = text.split(':').map(Number);

  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return parts[0] + parts[1] / 60;
  }

  const value = Number(text.replace(',', '.'));

  return Number.isFinite(value) ? value : 0;
}

function getPlannedKm(training: TrainingItem): number {
  const value = Number(training.expectedDistance ?? training.distance ?? 0);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function getExecutedKm(training: TrainingItem): number {
  const value = Number(training.executedDistance ?? 0);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function getPlannedMin(training: TrainingItem): number {
  return parseDurationMinutes(
    training.expectedDuration ?? training.duration,
  );
}

function getExecutedMin(training: TrainingItem): number {
  return parseDurationMinutes(training.executedDuration);
}

function formatDay(isoDate?: string): string {
  const safeDate = String(isoDate ?? '');
  const match = safeDate.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (match) return `${match[3]}/${match[2]}`;

  const date = new Date(safeDate);

  if (Number.isNaN(date.getTime())) return '—';

  return `${String(date.getDate()).padStart(2, '0')}/${String(
    date.getMonth() + 1,
  ).padStart(2, '0')}`;
}

export const TrainingChart: React.FC<TrainingChartProps> = ({ trainings }) => {
  const [metric, setMetric] = useState<ChartMetric>('km');

  const rows = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        planKm: number;
        execKm: number;
        planMin: number;
        execMin: number;
      }
    >();

    trainings.forEach((training, index) => {
      const rawDate = String(training.date ?? '').trim();
      const dateKey = rawDate.slice(0, 10);
      const key = dateKey || `undated-${training.id ?? index}`;

      const current = map.get(key) ?? {
        key,
        label: dateKey ? formatDay(rawDate) : '—',
        planKm: 0,
        execKm: 0,
        planMin: 0,
        execMin: 0,
      };

      current.planKm += getPlannedKm(training);
      current.execKm += getExecutedKm(training);
      current.planMin += getPlannedMin(training);
      current.execMin += getExecutedMin(training);

      map.set(key, current);
    });

    return Array.from(map.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((day) => ({
        key: day.key,
        label: day.label,
        planned: metric === 'km' ? day.planKm : day.planMin,
        executed: metric === 'km' ? day.execKm : day.execMin,
      }));
  }, [trainings, metric]);

  const maxVal = useMemo(
    () =>
      Math.max(
        1,
        rows.reduce(
          (maximum, row) => Math.max(maximum, row.planned, row.executed),
          0,
        ),
      ),
    [rows],
  );

  const formatValue = (value: number) =>
    metric === 'km'
      ? `${value.toFixed(1)} km`
      : `${value.toFixed(0)} min`;

  const totalPlanned = rows.reduce((total, row) => total + row.planned, 0);
  const totalExecuted = rows.reduce((total, row) => total + row.executed, 0);

  return (
    <section className="rounded-2xl border border-stone-200 bg-[#fcfbf9] p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold tracking-tight text-stone-900">
            Planejado vs Executado
          </h3>
          <p className="text-xs text-stone-500">
            Comparativo de desempenho dos seus treinos
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-stone-200 bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setMetric('km')}
            aria-pressed={metric === 'km'}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              metric === 'km'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Distância
          </button>
          <button
            type="button"
            onClick={() => setMetric('min')}
            aria-pressed={metric === 'min'}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              metric === 'min'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Duração
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-stone-200/80 bg-white p-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-stone-700" />
            <span className="text-[11px] font-medium text-stone-500">
              Planejado
            </span>
          </div>
          <p className="text-lg font-semibold tracking-tight text-stone-900 tabular-nums">
            {formatValue(totalPlanned)}
          </p>
        </div>

        <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-700" />
            <span className="text-[11px] font-medium text-rose-700">
              Executado
            </span>
          </div>
          <p className="text-lg font-semibold tracking-tight text-rose-800 tabular-nums">
            {formatValue(totalExecuted)}
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-200 bg-white/60 px-4 text-center">
          <span className="text-sm font-medium text-stone-600">
            Nenhum treino disponível
          </span>
          <p className="text-xs text-stone-400">
            Seus dados aparecerão aqui após cadastrar treinos.
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
              Evolução por dia
            </span>
            <div className="flex items-center gap-3 text-[10px] font-medium">
              <span className="flex items-center gap-1.5 text-stone-600">
                <span className="h-2 w-2 rounded-sm bg-stone-700" />
                Plano
              </span>
              <span className="flex items-center gap-1.5 text-rose-700">
                <span className="h-2 w-2 rounded-sm bg-rose-700" />
                Execução
              </span>
            </div>
          </div>

          <div className="flex h-48 items-end gap-3 overflow-x-auto border-b border-stone-200/80 pb-2">
            {rows.map((row) => {
              const plannedPercent =
                row.planned > 0
                  ? Math.max(5, (row.planned / maxVal) * 100)
                  : 0;

              const executedPercent =
                row.executed > 0
                  ? Math.max(5, (row.executed / maxVal) * 100)
                  : 0;

              return (
                <div
                  key={row.key}
                  className="flex min-w-[58px] flex-1 flex-col items-center gap-2"
                >
                  <div className="flex w-full flex-col items-center gap-1">
                    <span className="text-[9px] font-medium tabular-nums text-stone-500">
                      {row.planned > 0 ? formatValue(row.planned) : '—'}
                    </span>
                    <div className="flex h-28 w-full items-end justify-center gap-1">
                      <div
                        title={`Planejado: ${formatValue(row.planned)}`}
                        style={{ height: `${plannedPercent}%` }}
                        className="w-3 max-w-[35%] rounded-t-md bg-stone-700 transition-all duration-300"
                      />
                      <div
                        title={`Executado: ${formatValue(row.executed)}`}
                        style={{ height: `${executedPercent}%` }}
                        className="w-3 max-w-[35%] rounded-t-md bg-rose-700 transition-all duration-300"
                      />
                    </div>
                  </div>
                  <span className="text-[10px] font-medium tabular-nums text-stone-500">
                    {row.label}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-[10px] leading-relaxed text-stone-400">
            Os valores executados consideram somente sessões de treino
            registradas na aplicação.
          </p>
        </>
      )}
    </section>
  );
};