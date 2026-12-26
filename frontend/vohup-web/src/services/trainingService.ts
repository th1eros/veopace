import { api } from '../lib/api';
import type {
  Workout,
  WorkoutExecutionSession,
  TrainingSession,
  CreateTrainingRequest,
} from '../types/training';

const toMinutes = (span: string | null): number => {
  if (!span) return 0;

  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)(?:\.(\d+))?$/.exec(span);

  if (!match) {
    console.warn('TimeSpan inválido recebido da API:', span);
    return 0;
  }

  const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;
  const fractionalSeconds = Number(`0.${fraction}`);

  return Number(days) * 1440 + Number(hours) * 60 + Number(minutes) + (Number(seconds) + fractionalSeconds) / 60;
};

const toTimeSpan = (minutes: number): string => {
  const totalSeconds = Math.round(minutes * 60);
  const hours = Math.floor(totalSeconds / 3600);
  const remainingMinutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, remainingMinutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
};

const toPace = (minutes: number, km: number): string => {
  if (km <= 0 || minutes <= 0) return '00:00';

  const totalSeconds = Math.round((minutes / km) * 60);
  const paceMinutes = Math.floor(totalSeconds / 60);
  const paceSeconds = totalSeconds % 60;

  return `${String(paceMinutes).padStart(2, '0')}:${String(paceSeconds).padStart(2, '0')}`;
};

const toSessionPace = (pace: number): string => {
  if (!Number.isFinite(pace) || pace < 0) return '00:00';

  const totalSeconds = Math.round(pace * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const normalizeSession = (session: WorkoutExecutionSession): WorkoutExecutionSession => ({
  ...session,
  actualDistanceKm: Number(session.actualDistanceKm),
  averagePaceMinKm: Number(session.averagePaceMinKm),
  actualDuration: session.actualDuration,
  avgHeartRate: session.avgHeartRate ?? null,
  executionNotes: session.executionNotes ?? null,
  isCooperTest: Boolean(session.isCooperTest),
});

const normalizeWorkout = (workout: Workout): TrainingSession => {
  const plannedDistanceKm = Number(workout.plannedDistanceKm);
  const durationMinutes = toMinutes(workout.plannedDuration);
  const sessions = (workout.sessions ?? []).map(normalizeSession);

  return {
    ...workout,
    plannedDistanceKm,
    plannedDuration: workout.plannedDuration,
    prescriptionText: workout.prescriptionText ?? null,
    prescriptionStructureJson: workout.prescriptionStructureJson ?? null,
    executedDistanceKm: workout.executedDistanceKm == null ? null : Number(workout.executedDistanceKm),
    executedDuration: workout.executedDuration ?? null,
    executedPace: workout.executedPace ?? null,
    avgHeartRate: workout.avgHeartRate ?? null,
    executionNotes: workout.executionNotes ?? null,
    sessions,
    distanceKm: plannedDistanceKm,
    durationMinutes,
    paceMinPerKm: toPace(durationMinutes, plannedDistanceKm),
    notes: workout.name,
  };
};

export const trainingService = {
  async getAll(): Promise<TrainingSession[]> {
    const { data } = await api.get<Workout[]>('/workouts');

    if (!Array.isArray(data)) {
      throw new Error('A API retornou uma lista de treinos inválida.');
    }

    return data.map(normalizeWorkout);
  },

  async create(payload: CreateTrainingRequest): Promise<TrainingSession> {
    const { data } = await api.post<Workout>('/workouts', {
      name: payload.notes?.trim() || 'Treino',
      date: payload.date,
      plannedDistanceKm: payload.distanceKm,
      plannedDuration: toTimeSpan(payload.durationMinutes),
      prescriptionText: payload.prescriptionText ?? null,
      prescriptionStructureJson: payload.prescriptionStructureJson ?? null,
    });

    return normalizeWorkout(data);
  },

  async update(id: string, payload: CreateTrainingRequest): Promise<TrainingSession> {
    const { data } = await api.put<Workout>(`/workouts/${encodeURIComponent(id)}`, {
      name: payload.notes?.trim() || 'Treino',
      date: payload.date,
      plannedDistanceKm: payload.distanceKm,
      plannedDuration: toTimeSpan(payload.durationMinutes),
      prescriptionText: payload.prescriptionText ?? null,
      prescriptionStructureJson: payload.prescriptionStructureJson ?? null,
    });

    return normalizeWorkout(data);
  },

  formatSessionPace(session: WorkoutExecutionSession): string {
    return toSessionPace(session.averagePaceMinKm);
  },
};