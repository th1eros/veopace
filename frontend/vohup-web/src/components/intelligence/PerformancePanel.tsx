import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { exportPerformancePdf } from '../../utils/performancePdfReport';
import { WorkoutEditor } from '../WorkoutEditor';
import { DatePicker } from '../DatePicker';
import { calculateSummary, type WorkoutStep } from '../../types/workoutPrescription';

interface ExecutionSession {
  id: string;
  actualDistanceKm: number;
  actualDuration: string;
  averagePaceMinKm: number;
  finishedAt: string;
}

interface TrainingItem {
  id: string;
  name?: string;
  type?: string;
  plannedDistanceKm?: number;
  distanceKm?: number;
  distance?: number;
  expectedDistance?: number;
  actualDistanceKm?: number;
  executedDistanceKm?: number;
  executedDistance?: number;
  plannedDuration?: string;
  durationMinutes?: number;
  actualDuration?: string;
  executedDuration?: string;
  duration?: number | string;
  date: string;
  status?: string;
  steps?: WorkoutStep[];
  sessions?: ExecutionSession[];
}

interface PerformancePanelProps {
  trainings: TrainingItem[];
  onUpdated?: () => void;
}

type Metric = 'km' | 'min';
type ExecutionMetrics = { distance: number; minutes: number; sessions: number };

const DEFAULT_EXEC_STEPS: WorkoutStep[] = [
  { id: 'exec-step-1', kind: 'run', repeatCount: 1, durationValue: 10, durationUnit: 'min', zone: 'Z2' },
];

function getPlannedKm(item: TrainingItem): number {
  const values: unknown[] = [
    item.plannedDistanceKm,
    item.distanceKm,
    item.distance,
    item.expectedDistance,
  ];

  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
      return value;
    }

    if (typeof value === 'string') {
      const parsed = Number(value.trim().replace(',', '.'));
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
  }

  return 0;
}

function parseDurationMinutes(raw?: number | string): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }

  const text = String(raw ?? '').trim();
  if (!text) return 0;

  const match = /^(?:(\d+)\.)?(\d{1,2}):(\d{2}):(\d{2})(?:\.(\d+))?$/.exec(text);

  if (match) {
    const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;
    const parsedDays = Number(days);
    const parsedHours = Number(hours);
    const parsedMinutes = Number(minutes);
    const parsedSeconds = Number(seconds);

    if (
      ![parsedDays, parsedHours, parsedMinutes, parsedSeconds].every(Number.isFinite) ||
      parsedHours > 23 ||
      parsedMinutes > 59 ||
      parsedSeconds > 59
    ) {
      return 0;
    }

    return parsedDays * 1440 +
      parsedHours * 60 +
      parsedMinutes +
      (parsedSeconds + Number(`0.${fraction}`)) / 60;
  }

  const parts = text.split(':').map(Number);

  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return parts[0] + parts[1] / 60;
  }

  const numeric = Number(text);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

function getPlannedMinutes(item: TrainingItem): number {
  return typeof item.durationMinutes === 'number' && Number.isFinite(item.durationMinutes)
    ? Math.max(0, item.durationMinutes)
    : parseDurationMinutes(item.plannedDuration ?? item.duration);
}

function getExecutionMetrics(item: TrainingItem): ExecutionMetrics {
  if (item.sessions?.length) {
    return item.sessions.reduce(
      (total, session) => ({
        distance: total.distance + Math.max(0, Number(session.actualDistanceKm) || 0),
        minutes: total.minutes + parseDurationMinutes(session.actualDuration),
        sessions: total.sessions + 1,
      }),
      { distance: 0, minutes: 0, sessions: 0 },
    );
  }

  const distance = Math.max(
    0,
    Number(item.actualDistanceKm ?? item.executedDistanceKm ?? item.executedDistance) || 0,
  );

  const minutes = parseDurationMinutes(item.actualDuration ?? item.executedDuration);

  return {
    distance,
    minutes,
    sessions: distance > 0 && minutes > 0 ? 1 : 0,
  };
}

function getLatestExecution(item: TrainingItem): ExecutionMetrics {
  if (item.sessions?.length) {
    const latest = [...item.sessions].sort((a, b) => {
      const dateA = new Date(a.finishedAt).getTime();
      const dateB = new Date(b.finishedAt).getTime();

      if (!Number.isFinite(dateA)) return 1;
      if (!Number.isFinite(dateB)) return -1;

      return dateB - dateA;
    })[0];

    return {
      distance: Math.max(0, Number(latest.actualDistanceKm) || 0),
      minutes: parseDurationMinutes(latest.actualDuration),
      sessions: 1,
    };
  }

  return getExecutionMetrics(item);
}

function splitMinutesToHM(totalMinutes: number): { hours: number; minutes: number } {
  const safe = Math.max(0, Math.round(totalMinutes));
  return {
    hours: Math.floor(safe / 60),
    minutes: safe % 60,
  };
}

function combineHMToMinutes(hoursRaw: string, minutesRaw: string): number {
  const hours = Math.max(0, Number(hoursRaw.replace(/\D/g, '')) || 0);
  const minutes = Math.min(59, Math.max(0, Number(minutesRaw.replace(/\D/g, '')) || 0));

  return hours * 60 + minutes;
}

function formatMinutesHHMMSS(totalMinutes: number): string {
  const seconds = Math.max(0, Math.round(totalMinutes * 60));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  return [hours, minutes, seconds % 60]
    .map(value => String(value).padStart(2, '0'))
    .join(':');
}

function calculatePace(distanceKm: number, durationMinutes: number): string {
  if (distanceKm <= 0 || durationMinutes <= 0) return '00:00';

  const seconds = Math.round((durationMinutes / distanceKm) * 60);

  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function extractIsoDay(rawDate: string): string {
  const match = String(rawDate ?? '').match(/^(\d{4}-\d{2}-\d{2})/);

  if (match) return match[1];

  const date = new Date(rawDate);

  if (Number.isNaN(date.getTime())) return '';

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDayLabel(rawDate: string): string {
  const iso = extractIsoDay(rawDate);

  if (!iso) return '—';

  const [, month, day] = iso.split('-');

  return `${day}/${month}`;
}

export const PerformancePanel: React.FC<PerformancePanelProps> = ({ trainings, onUpdated }) => {
  const [selectedModality, setSelectedModality] = useState('ALL');
  const [metric, setMetric] = useState<Metric>('km');
  const [calendarDateFilter, setCalendarDateFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [execKmInput, setExecKmInput] = useState('');
  const [execHoursInput, setExecHoursInput] = useState('0');
  const [execMinutesInput, setExecMinutesInput] = useState('0');
  const [execSteps, setExecSteps] = useState<WorkoutStep[]>(DEFAULT_EXEC_STEPS);
  const [hasSyntaxError, setHasSyntaxError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const modalities = useMemo(() => {
    const values = new Set<string>();

    trainings.forEach(training => {
      const label = String(training.name ?? training.type ?? '').trim();
      if (label) values.add(label);
    });

    return ['ALL', ...Array.from(values)];
  }, [trainings]);

  const filtered = useMemo(() => trainings.filter(training => {
    const modalityMatch = selectedModality === 'ALL' ||
      String(training.name ?? training.type ?? '').trim() === selectedModality;

    const plannedDateMatch = extractIsoDay(training.date) === calendarDateFilter;

    const executionDateMatch = training.sessions?.some(
      session => extractIsoDay(session.finishedAt) === calendarDateFilter,
    ) ?? false;

    return modalityMatch && (!calendarDateFilter || plannedDateMatch || executionDateMatch);
  }), [trainings, selectedModality, calendarDateFilter]);

  const activeTraining = useMemo(
    () => filtered.find(training => training.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  useEffect(() => {
    if (!activeTraining) {
      setExecKmInput('');
      setExecHoursInput('0');
      setExecMinutesInput('0');
      setExecSteps(DEFAULT_EXEC_STEPS);
      return;
    }

    const latest = getLatestExecution(activeTraining);
    const hm = splitMinutesToHM(latest.minutes);

    setExecKmInput(latest.distance > 0 ? String(latest.distance) : '');
    setExecHoursInput(String(hm.hours));
    setExecMinutesInput(String(hm.minutes));
    setExecSteps(activeTraining.steps?.length ? activeTraining.steps : DEFAULT_EXEC_STEPS);
  }, [activeTraining?.id, trainings]);

  const plannedRefKm = activeTraining ? getPlannedKm(activeTraining) : 0;
  const plannedRefHM = splitMinutesToHM(activeTraining ? getPlannedMinutes(activeTraining) : 0);

  const handleSelectTraining = (id: string) => {
    setSelectedId(id);
    setFeedback('');
  };

  const handleStepsChange = (nextSteps: WorkoutStep[]) => {
    setExecSteps(nextSteps);

    const summary = calculateSummary(nextSteps);

    if (summary.totalDistanceKm !== null && summary.totalDistanceKm > 0) {
      setExecKmInput(String(summary.totalDistanceKm));
    }

    if (summary.totalDurationSeconds !== null && summary.totalDurationSeconds > 0) {
      const hm = splitMinutesToHM(Math.round(summary.totalDurationSeconds / 60));

      setExecHoursInput(String(hm.hours));
      setExecMinutesInput(String(hm.minutes));
    }
  };

  const handleSaveExecuted = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!activeTraining?.id || hasSyntaxError || saving) return;

    const distanceKm = Number(execKmInput.replace(',', '.'));
    const durationMinutes = combineHMToMinutes(execHoursInput, execMinutesInput);

    if (!Number.isFinite(distanceKm) || distanceKm <= 0 || durationMinutes <= 0) {
      setFeedback('Informe uma distância e uma duração maiores que zero.');
      return;
    }

    setSaving(true);
    setFeedback('');

    try {
      await api.post(`/workouts/${encodeURIComponent(activeTraining.id)}/sessions`, {
        executedDistanceKm: distanceKm,
        executedDuration: formatMinutesHHMMSS(durationMinutes),
        executedPace: calculatePace(distanceKm, durationMinutes),
        avgHeartRate: null,
        executionNotes: null,
        isCooperTest: false,
      });

      setFeedback('Execução registrada com sucesso.');
      onUpdated?.();
    } catch {
      setFeedback('Falha ao registrar a execução. Verifique a conexão e tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const seriesByDay = useMemo(() => {
    const grouped = new Map<string, {
      key: string;
      label: string;
      plannedKm: number;
      executedKm: number;
      plannedMin: number;
      executedMin: number;
    }>();

    const getDay = (rawDate: string) => {
      const key = extractIsoDay(rawDate);

      if (!key) return null;

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          label: formatDayLabel(key),
          plannedKm: 0,
          executedKm: 0,
          plannedMin: 0,
          executedMin: 0,
        });
      }

      return grouped.get(key)!;
    };

    for (const item of filtered) {
      const plannedDay = getDay(item.date);

      if (plannedDay) {
        plannedDay.plannedKm += getPlannedKm(item);
        plannedDay.plannedMin += getPlannedMinutes(item);
      }

      if (item.sessions?.length) {
        for (const session of item.sessions) {
          const executedDay = getDay(session.finishedAt);

          if (!executedDay) continue;

          executedDay.executedKm += Math.max(0, Number(session.actualDistanceKm) || 0);
          executedDay.executedMin += parseDurationMinutes(session.actualDuration);
        }
      } else {
        const execution = getExecutionMetrics(item);

        if (execution.sessions > 0) {
          const executedDay = getDay(item.date);

          if (executedDay) {
            executedDay.executedKm += execution.distance;
            executedDay.executedMin += execution.minutes;
          }
        }
      }
    }

    return Array.from(grouped.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [filtered]);

  const totals = useMemo(() => {
    let plannedKm = 0;
    let executedKm = 0;
    let plannedMin = 0;
    let executedMin = 0;
    let completed = 0;

    for (const item of filtered) {
      const execution = getExecutionMetrics(item);

      plannedKm += getPlannedKm(item);
      executedKm += execution.distance;
      plannedMin += getPlannedMinutes(item);
      executedMin += execution.minutes;

      if (execution.sessions > 0) completed++;
    }

    return {
      plannedKm,
      executedKm,
      plannedMin: Math.round(plannedMin),
      executedMin: Math.round(executedMin),
      completed,
      total: filtered.length,
      adherence: plannedKm > 0
        ? Math.min(100, Math.round((executedKm / plannedKm) * 100))
        : 0,
    };
  }, [filtered]);

  const hasExecuted = totals.executedKm > 0 || totals.executedMin > 0;

  const chartRows = useMemo(() => seriesByDay.map(day => ({
    key: day.key,
    label: day.label,
    planned: metric === 'km' ? day.plannedKm : day.plannedMin,
    executed: metric === 'km' ? day.executedKm : day.executedMin,
  })), [seriesByDay, metric]);

  const maxValue = useMemo(
    () => Math.max(1, ...chartRows.flatMap(row => [row.planned, row.executed])),
    [chartRows],
  );

  const pdfTrainings = useMemo(() => filtered.map(item => {
    const execution = getExecutionMetrics(item);

    return {
      ...item,
      executedDistanceKm: execution.distance,
      executedDuration: formatMinutesHHMMSS(execution.minutes),
    };
  }), [filtered]);

  const formatValue = (value: number) =>
    metric === 'km' ? `${value.toFixed(1)} km` : `${Math.round(value)} min`;

  return (
    <div className="space-y-5 text-text">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-app-border bg-app-surface p-4 shadow-soft sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {modalities.map(modality => (
            <button
              key={modality}
              type="button"
              onClick={() => setSelectedModality(modality)}
              aria-pressed={selectedModality === modality}
              className={`rounded-pill border px-3 py-1.5 text-xs transition-colors ${
                selectedModality === modality
                  ? 'border-brand-strong bg-brand-strong font-semibold text-white'
                  : 'border-app-border bg-app-surface-soft text-text-muted hover:border-brand-strong hover:text-brand-strong'
              }`}
            >
              {modality === 'ALL' ? 'Todas' : modality}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => exportPerformancePdf({
            modality: selectedModality,
            hasExecuted,
            totals,
            seriesByDay,
            trainings: pdfTrainings,
          })}
          className="shrink-0 rounded-xl border border-brand-strong bg-brand-strong px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          Exportar PDF
        </button>
      </div>

      <form
        onSubmit={handleSaveExecuted}
        className="space-y-4 rounded-2xl border border-app-border bg-app-surface p-4 shadow-soft sm:p-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-app-border pb-3">
          <div>
            <span className="technical-label">Registro de atividade</span>
            <h3 className="text-sm font-bold uppercase text-text">Execução</h3>
          </div>
          <span className="rounded-pill border border-app-border bg-app-surface-soft px-3 py-1.5 font-mono text-[10px] font-semibold text-brand-strong">
            VOHUP
          </span>
        </div>

        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-text-muted">
              Data
            </label>
            <div className="flex gap-1">
              <DatePicker
                value={calendarDateFilter}
                onChange={value => {
                  setCalendarDateFilter(value);
                  setSelectedId('');
                  setFeedback('');
                }}
                className="w-full"
              />

              {calendarDateFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setCalendarDateFilter('');
                    setSelectedId('');
                    setFeedback('');
                  }}
                  className="rounded-xl border border-app-border bg-app-surface px-2 text-xs text-text-muted transition-colors hover:bg-app-surface-soft hover:text-text"
                  aria-label="Limpar data"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="performance-training"
              className="mb-1 block text-[11px] font-semibold text-text-muted"
            >
              Planejado (referência)
            </label>
            <select
              id="performance-training"
              value={activeTraining?.id ?? ''}
              onChange={event => handleSelectTraining(event.target.value)}
              disabled={filtered.length === 0}
              className="w-full rounded-xl border border-app-border bg-app-surface px-3 py-2 text-xs text-text outline-none transition-colors focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/20 disabled:opacity-50"
            >
              {filtered.length === 0
                ? <option value="">Sem treino na data</option>
                : filtered.map(training => (
                  <option key={training.id} value={training.id}>
                    {formatDayLabel(training.date)} · {String(training.name ?? training.type ?? 'Treino')} ({getPlannedKm(training).toFixed(1)} km / {Math.round(getPlannedMinutes(training))} min)
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="performance-distance"
              className="mb-1 block text-[11px] font-semibold text-text-muted"
            >
              Km · Ref {plannedRefKm.toFixed(1)}
            </label>
            <input
              id="performance-distance"
              type="number"
              step="0.01"
              min="0"
              value={execKmInput}
              onChange={event => setExecKmInput(event.target.value)}
              placeholder={plannedRefKm.toFixed(1)}
              disabled={!activeTraining}
              className="w-full rounded-xl border border-app-border bg-app-surface px-3 py-2 text-xs text-text outline-none transition-colors focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/20 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-text-muted">
              Tempo · Ref {plannedRefHM.hours}h {plannedRefHM.minutes}m
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min="0"
                value={execHoursInput}
                onChange={event => setExecHoursInput(event.target.value)}
                aria-label="Horas executadas"
                disabled={!activeTraining}
                className="w-full rounded-xl border border-app-border bg-app-surface px-2 py-2 text-xs text-text outline-none transition-colors focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/20 disabled:opacity-50"
              />
              <input
                type="number"
                min="0"
                max="59"
                value={execMinutesInput}
                onChange={event => setExecMinutesInput(event.target.value)}
                aria-label="Minutos executados"
                disabled={!activeTraining}
                className="w-full rounded-xl border border-app-border bg-app-surface px-2 py-2 text-xs text-text outline-none transition-colors focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/20 disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={saving || hasSyntaxError || !activeTraining}
              className="w-full rounded-xl bg-brand-strong px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>

        {activeTraining && (
          <WorkoutEditor
            steps={execSteps}
            onChange={handleStepsChange}
            onValidationChange={setHasSyntaxError}
          />
        )}

        {feedback && (
          <p
            role="status"
            aria-live="polite"
            className={`rounded-lg border px-3 py-2 text-xs ${
              feedback.includes('sucesso')
                ? 'border-app-border bg-app-surface-soft text-success'
                : 'border-app-border bg-app-surface-soft text-danger'
            }`}
          >
            {feedback}
          </p>
        )}
      </form>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: 'Distância',
            value: (
              <>
                {totals.plannedKm.toFixed(1)}
                <span className="text-xs font-normal text-text-muted">
                  {' '}/ {totals.executedKm.toFixed(1)} km
                </span>
              </>
            ),
          },
          {
            label: 'Duração',
            value: (
              <>
                {totals.plannedMin}
                <span className="text-xs font-normal text-text-muted">
                  {' '}/ {totals.executedMin} min
                </span>
              </>
            ),
          },
          {
            label: 'Concluídos',
            value: (
              <>
                {totals.completed}
                <span className="text-xs font-normal text-text-muted">
                  {' '}/ {totals.total}
                </span>
              </>
            ),
          },
          {
            label: 'Adesão',
            value: hasExecuted ? `${totals.adherence}%` : '—',
          },
        ].map(item => (
          <div
            key={item.label}
            className="rounded-2xl border border-app-border bg-app-surface p-4 shadow-soft"
          >
            <span className="technical-label block">{item.label}</span>
            <div className={`mt-1.5 font-mono text-base font-bold ${
              item.label === 'Adesão' ? 'text-brand-strong' : 'text-text'
            }`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <section className="space-y-5 rounded-2xl border border-app-border bg-app-surface p-4 shadow-soft sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="technical-label">Análise comparativa</span>
            <h2 className="text-sm font-bold uppercase text-text">
              {metric === 'km'
                ? 'Planejado vs Executado (km)'
                : 'Planejado vs Executado (min)'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-pill border border-app-border bg-app-surface-soft p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMetric('km')}
                aria-pressed={metric === 'km'}
                className={`rounded-pill px-3 py-1.5 font-semibold transition-colors ${
                  metric === 'km'
                    ? 'bg-brand-strong text-white'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                km
              </button>
              <button
                type="button"
                onClick={() => setMetric('min')}
                aria-pressed={metric === 'min'}
                className={`rounded-pill px-3 py-1.5 font-semibold transition-colors ${
                  metric === 'min'
                    ? 'bg-brand-strong text-white'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                min
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[10px] text-text-muted">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-app-border" />
                Planejado
              </span>
              <span className="flex items-center gap-1.5 text-brand-strong">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-strong" />
                Executado
              </span>
            </div>
          </div>
        </div>

        {chartRows.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">
            Nenhum treino para comparar.
          </p>
        ) : (
          <div className="space-y-4">
            <div
              className="flex h-48 items-end gap-3 overflow-x-auto border-b border-app-border pb-2"
              role="img"
              aria-label={`Gráfico de comparação entre valores planejados e executados em ${metric === 'km' ? 'quilômetros' : 'minutos'}`}
            >
              {chartRows.map(row => {
                const planPct = row.planned > 0
                  ? Math.max(6, Math.round((row.planned / maxValue) * 100))
                  : 0;

                const execPct = row.executed > 0
                  ? Math.max(6, Math.round((row.executed / maxValue) * 100))
                  : 0;

                return (
                  <div
                    key={row.key}
                    className="flex min-w-[60px] flex-1 flex-col items-center gap-2"
                  >
                    <span className="font-mono text-[11px] text-text">
                      {formatValue(row.planned)}
                    </span>
                    <div className="flex h-32 w-full items-end justify-center gap-1.5">
                      <div
                        style={{ height: `${planPct}%` }}
                        className="w-3 rounded-t-sm bg-app-border transition-all"
                      />
                      <div
                        style={{ height: `${execPct}%` }}
                        className="w-3 rounded-t-sm bg-brand-strong transition-all"
                      />
                    </div>
                    <span className="font-mono text-[11px] text-text-muted">
                      {row.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3">
              {chartRows.map(row => {
                const ratioPct = row.planned > 0
                  ? Math.min(100, Math.round((row.executed / row.planned) * 100))
                  : 0;

                return (
                  <div key={`row-${row.key}`} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs">
                      <span className="font-semibold text-text">
                        {row.label}
                      </span>
                      <span className="text-right text-text-muted">
                        {formatValue(row.planned)} · {hasExecuted
                          ? `${formatValue(row.executed)} (${ratioPct}%)`
                          : '—'}
                      </span>
                    </div>

                    <div
                      className="h-2 w-full overflow-hidden rounded-pill border border-app-border bg-app-surface-soft"
                      role="progressbar"
                      aria-label={`Execução em ${row.label}`}
                      aria-valuenow={ratioPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        style={{ width: `${ratioPct}%` }}
                        className="h-full rounded-pill bg-gradient-cta transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};