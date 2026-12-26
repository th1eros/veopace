
import { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useTrainings, useCreateTraining } from '../hooks/useTrainings';
import { TrainingForm, type TrainingFormSubmitData } from '../components/TrainingForm';
import { authService } from '../services/authService';
import { TrainingChart } from '../components/TrainingChart';
import { DashboardStatsCards } from '../components/DashboardStatsCards';
import { calculateStats } from '../utils/dashboardUtils';
import { exportTrainingsToCSV } from '../utils/exportUtils';
import type { TrainingItem } from '../types/training';

const durationToSeconds = (duration: string | null | undefined): number => {
  if (!duration) return 0;

  const match = /^(?:(\d+)\.)?(\d+):([0-5]\d):([0-5]\d)(?:\.(\d{1,7}))?$/.exec(duration);

  if (!match) return 0;

  const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;

  const values = [days, hours, minutes, seconds].map(Number);

  if (values.some((value) => !Number.isFinite(value))) return 0;

  if (Number(days) > 0 && Number(hours) > 23) return 0;

  const total =
    Number(days) * 86400 +
    Number(hours) * 3600 +
    Number(minutes) * 60 +
    Number(seconds) +
    Number(`0.${fraction}`);

  return Number.isFinite(total) ? total : 0;
};

const secondsToTimeSpan = (totalSeconds: number): string => {
  const safeSeconds = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.round(totalSeconds))
    : 0;

  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;

  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
};

const getValidDistance = (distance: number | null | undefined): number => {
  const value = Number(distance);

  return Number.isFinite(value) && value > 0 ? value : 0;
};

const formatTrainingDate = (date: string): string => {
  const parsedDate = new Date(date);

  return Number.isNaN(parsedDate.getTime())
    ? 'Data indisponível'
    : parsedDate.toLocaleDateString('pt-BR');
};

export function DashboardPage() {
  const context = useOutletContext<{
    isModalOpen?: boolean;
    setIsModalOpen?: (value: boolean) => void;
  }>() || {};

  const [internalModalOpen, setInternalModalOpen] = useState(false);

  const isModalOpen = context.isModalOpen ?? internalModalOpen;
  const setIsModalOpen = context.setIsModalOpen ?? setInternalModalOpen;

  const { data: trainings, isLoading, error } = useTrainings();
  const createTraining = useCreateTraining();

  const stats = useMemo(
    () => calculateStats(trainings ?? []),
    [trainings],
  );

  const chartTrainings = useMemo<TrainingItem[]>(
    () =>
      (trainings ?? []).map((training) => {
        const sessions = training.sessions ?? [];

        const executedDistance = sessions.reduce(
          (total, session) => total + getValidDistance(session.actualDistanceKm),
          0,
        );

        const executedSeconds = sessions.reduce(
          (total, session) => total + durationToSeconds(session.actualDuration),
          0,
        );

        return {
          id: training.id,
          date: training.date,
          title: training.name,
          type: 'Treino',
          distance: training.plannedDistanceKm,
          duration: training.durationMinutes,
          expectedDistance: training.plannedDistanceKm,
          expectedDuration: training.durationMinutes,
          expectedPace: training.paceMinPerKm,
          executedDistance,
          executedDuration: executedSeconds,
          isCompleted: sessions.length > 0,
        };
      }),
    [trainings],
  );

  const handleFormSubmit = async (data: TrainingFormSubmitData) => {
    await createTraining.mutateAsync({
      date: data.date,
      distanceKm: data.distance,
      durationMinutes: data.durationMinutes,
      notes: data.name,
    });

    setIsModalOpen(false);
  };

  const handleLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  return (
    <div className="min-h-screen flex flex-col p-6 max-w-5xl mx-auto gap-6">
      <header className="flex justify-between items-center pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <img
            src="/brand/VPsimbolo.png"
            alt="Símbolo VOHUP"
            className="h-9 w-9 object-contain"
          />
          <h1 className="text-xl font-bold text-brand-strong">
            VOHUP Dashboard
          </h1>
        </div>

        <button
          onClick={handleLogout}
          className="btn-secondary text-xs py-1.5 px-3"
        >
          Sair
        </button>
      </header>

      <DashboardStatsCards
        totalPlannedKm={stats.totalPlannedKm}
        totalExecutedKm={stats.totalExecutedKm}
        totalPlannedMin={stats.totalPlannedMin}
        totalExecutedMin={stats.totalExecutedMin}
        completedCount={stats.completedCount}
        totalCount={stats.totalCount}
        adherencePercent={stats.adherencePercent}
      />

      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-[var(--text)]">
          Sessões de Treino
        </h2>

        <div className="flex gap-2">
          <button
            onClick={() => exportTrainingsToCSV(trainings ?? [])}
            className="btn-secondary text-xs py-2 px-4"
          >
            Exportar CSV
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="btn-primary text-xs py-2 px-4"
          >
            + Novo Treino
          </button>
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-[var(--muted)]" role="status">
          Carregando treinos...
        </p>
      )}

      {error && (
        <p className="text-sm text-[var(--danger)]" role="alert">
          Erro ao carregar sessões de treino.
        </p>
      )}

      {trainings && trainings.length > 0 && (
        <TrainingChart trainings={chartTrainings} />
      )}

      {trainings && (
        <div className="grid gap-3">
          {trainings.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Nenhum treino registrado.
            </p>
          ) : (
            trainings.map((training) => {
              const sessions = training.sessions ?? [];

              const executedDistance = sessions.reduce(
                (total, session) =>
                  total + getValidDistance(session.actualDistanceKm),
                0,
              );

              return (
                <div
                  key={training.id}
                  className="surface p-4 flex justify-between items-center"
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[var(--muted)]">
                      {formatTrainingDate(training.date)}
                    </span>

                    <span className="font-medium text-[var(--text)]">
                      {training.name}
                    </span>

                    <span className="text-xs text-[var(--muted)]">
                      Planejado: {training.plannedDistanceKm} km em{' '}
                      {training.durationMinutes.toFixed(1)} min
                    </span>

                    <span className="text-xs text-[var(--muted)]">
                      Executado: {executedDistance.toFixed(2)} km
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-brand-strong">
                    {training.paceMinPerKm} /km
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="surface w-full max-w-xl p-6 flex flex-col gap-4 bg-app-surface border border-[var(--border)] shadow-2xl">
            <TrainingForm
              onSubmit={handleFormSubmit}
              onCancel={() => setIsModalOpen(false)}
              isLoading={createTraining.isPending}
            />
          </div>
        </div>
      )}
    </div>
  );
}
