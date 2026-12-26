import { useCallback, useEffect, useState } from 'react';
import { CalendarPanel } from '../components/intelligence/CalendarPanel';
import { PerformancePanel } from '../components/intelligence/PerformancePanel';
import { PlannedVsExecutedCircular } from '../components/PlannedVsExecutedCircular';
import { trainingService } from '../services/trainingService';
import { userService } from '../services/userService';
import type { TrainingSession, TrainingItem } from '../types/training';
import type { UserProfile } from '../types/user';

type WorkoutsView = 'treinos' | 'performance' | 'feedback';

const VIEW_META: Record<WorkoutsView, { title: string; description: string }> = {
  treinos: { title: 'Treinos', description: 'Acompanhe seus treinos e analise sua evolução.' },
  performance: { title: 'Performance', description: 'Acompanhe seu desempenho e evolução esportiva.' },
  feedback: { title: 'Feedback', description: 'Compare seus resultados planejados e executados.' },
};

const tabs: { id: WorkoutsView; label: string }[] = [
  { id: 'treinos', label: 'Treinos' },
  { id: 'performance', label: 'Performance' },
  { id: 'feedback', label: 'Feedback' },
];

const parseDurationMinutes = (value: string | null): number | undefined => {
  if (!value) return undefined;
  const parts = value.split(':').map(Number);
  return parts.length !== 3 || parts.some(part => !Number.isFinite(part) || part < 0) || parts[1] >= 60 || parts[2] >= 60
    ? undefined
    : parts[0] * 60 + parts[1] + parts[2] / 60;
};

const toTrainingItem = (training: TrainingSession): TrainingItem & { id: string } => ({
  id: training.id,
  date: training.date,
  title: training.name,
  type: training.name,
  distance: training.plannedDistanceKm,
  duration: training.durationMinutes,
  expectedDistance: training.plannedDistanceKm,
  expectedDuration: training.durationMinutes,
  expectedPace: training.paceMinPerKm,
  executedDistance: training.executedDistanceKm ?? undefined,
  executedDuration: parseDurationMinutes(training.executedDuration),
  executedPace: training.executedPace ?? undefined,
  avgHeartRate: training.avgHeartRate ?? undefined,
  notes: training.executionNotes ?? undefined,
  isCompleted: training.sessions.length > 0,
  prescriptionText: training.prescriptionText ?? null,
  prescriptionStructureJson: training.prescriptionStructureJson ?? null,
});

export const WorkoutsPage = () => {
  const [view, setView] = useState<WorkoutsView>('treinos');
  const [trainings, setTrainings] = useState<TrainingSession[]>([]);
  const [heartRateProfile, setHeartRateProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTrainings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTrainings(await trainingService.getAll());
    } catch {
      setError('Não foi possível carregar os treinos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHeartRateProfile = useCallback(async () => {
    try {
      setHeartRateProfile(await userService.getProfile());
    } catch {
      setHeartRateProfile(null);
    }
  }, []);

  useEffect(() => {
    void loadTrainings();
    void loadHeartRateProfile();
  }, [loadTrainings, loadHeartRateProfile]);

  const activeMeta = VIEW_META[view];
  const trainingItems = trainings.map(toTrainingItem);
  const performanceItems = trainings.map(training => ({
    ...training,
    executedDistanceKm: training.executedDistanceKm ?? undefined,
    executedDuration: training.executedDuration ?? undefined,
    executedPace: training.executedPace ?? undefined,
    avgHeartRate: training.avgHeartRate ?? undefined,
    executionNotes: training.executionNotes ?? undefined,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-8">
      <header className="space-y-2">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h1 className="text-lg font-semibold tracking-tight text-brand-strong italic">{activeMeta.title}</h1>
          <img src="/brand/VPsimbolo.png" alt="Símbolo VOHUP" className="h-8 w-8 object-contain" />
        </div>
        <p className="text-sm text-text-muted">{activeMeta.description}</p>
      </header>

      <nav aria-label="Visualizações de treinos" className="grid grid-cols-3 gap-3">
        {tabs.map(tab => {
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-11 rounded-xl border px-2 py-3 font-mono text-[10px] font-bold uppercase tracking-wide shadow-soft transition-all duration-200 sm:text-xs ${
                active
                  ? 'border-brand bg-app-surface-soft text-brand-strong'
                  : 'border-app-border bg-app-surface text-text-muted hover:border-brand hover:bg-app-surface-soft hover:text-brand-strong'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {loading ? (
        <section aria-label="Carregando treinos" className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4 shadow-soft">
          <div className="mb-3 h-5 w-1/3 animate-pulse rounded-lg bg-app-surface-soft" />
          {[1, 2, 3].map(item => <div key={item} className="h-14 animate-pulse rounded-lg bg-app-surface-soft" />)}
        </section>
      ) : error ? (
        <section className="space-y-3 rounded-xl border border-status-danger/30 bg-app-surface p-4 text-center shadow-soft">
          <p role="alert" className="text-sm text-status-danger">{error}</p>
          <button type="button" onClick={() => void loadTrainings()} className="btn-primary w-full sm:mx-auto sm:w-auto">Tentar novamente</button>
        </section>
      ) : view === 'treinos' ? (
        <CalendarPanel trainings={trainingItems} heartRateProfile={heartRateProfile} onUpdated={loadTrainings} />
      ) : view === 'performance' ? (
        <PerformancePanel trainings={performanceItems} onUpdated={loadTrainings} />
      ) : (
        <PlannedVsExecutedCircular trainings={trainingItems} />
      )}
    </div>
  );
};