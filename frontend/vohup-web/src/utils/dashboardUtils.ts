import type { TrainingSession } from '../types/training';
import type { DashboardStats } from '../types/dashboard';

const toMinutes = (span: string | null | undefined): number => {
  if (!span) return 0;

  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)(?:\.(\d+))?$/.exec(span);

  if (!match) return 0;

  const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;

  return (
    Number(days) * 1440 +
    Number(hours) * 60 +
    Number(minutes) +
    (Number(seconds) + Number(`0.${fraction}`)) / 60
  );
};

export function calculateStats(trainings: TrainingSession[]): DashboardStats {
  const totalCount = trainings.length;

  const totalPlannedKm = trainings.reduce(
    (total, training) => total + Number(training.plannedDistanceKm || 0),
    0,
  );

  const totalPlannedMin = trainings.reduce(
    (total, training) => total + Number(training.durationMinutes || 0),
    0,
  );

  const totalExecutedKm = trainings.reduce(
    (total, training) =>
      total +
      (training.sessions ?? []).reduce(
        (sessionTotal, session) =>
          sessionTotal + Number(session.actualDistanceKm || 0),
        0,
      ),
    0,
  );

  const totalExecutedMin = trainings.reduce(
    (total, training) =>
      total +
      (training.sessions ?? []).reduce(
        (sessionTotal, session) =>
          sessionTotal + toMinutes(session.actualDuration),
        0,
      ),
    0,
  );

  const completedCount = trainings.filter(
    (training) => (training.sessions ?? []).length > 0,
  ).length;

  const adherencePercent =
    totalCount > 0
      ? Number(((completedCount / totalCount) * 100).toFixed(1))
      : null;

  return {
    totalPlannedKm: Number(totalPlannedKm.toFixed(2)),
    totalExecutedKm: Number(totalExecutedKm.toFixed(2)),
    totalPlannedMin: Number(totalPlannedMin.toFixed(2)),
    totalExecutedMin: Number(totalExecutedMin.toFixed(2)),
    completedCount,
    totalCount,
    adherencePercent,
  };
}