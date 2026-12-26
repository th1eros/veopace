import { api } from '../lib/api';

export interface Workout {
  id: string;
  userId: string;
  date: string;
  distanceKm: number;
  durationMinutes: number;
  paceMinPerKm: string;
  notes?: string;
}

export interface GpsCoordinate {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  recordedAtUtc: string;
  countsTowardDistance: boolean;
}

export interface WorkoutRoute {
  id: string;
  workoutSessionId: string;
  name: string;
  coordinates: GpsCoordinate[];
}

export interface CreateGpsExecutionRequest {
  executedDistanceKm: number;
  executedDuration: string;
  executedPace: string | null;
  avgHeartRate: number | null;
  executionNotes: string | null;
  isCooperTest: boolean;
  gpsCoordinates: GpsCoordinate[];
  distanceCountingMode: 'all' | 'runStepsOnly';
  stepAdvanceMode: 'any' | 'all';
}

export interface CreatedWorkoutSession {
  id: string;
  workoutId: string;
  actualDistanceKm: number;
  actualDuration: string;
  averagePaceMinKm: number;
  avgHeartRate: number | null;
  executionNotes: string | null;
  finishedAt: string;
  isCooperTest: boolean;
  distanceCountingMode: 'all' | 'runStepsOnly';
  stepAdvanceMode: 'any' | 'all';
}

export const workoutService = {
  getByUserId: async (userId: string): Promise<Workout[]> => {
    const response = await api.get<Workout[]>(
      `/workouts/user/${encodeURIComponent(userId)}`
    );

    return response.data;
  },

  create: async (
    dto: Omit<Workout, 'id' | 'paceMinPerKm'>
  ): Promise<Workout> => {
    const response = await api.post<Workout>('/workouts', dto);
    return response.data;
  },

  createExecution: async (
    workoutId: string,
    dto: CreateGpsExecutionRequest
  ): Promise<CreatedWorkoutSession> => {
    const response = await api.post<CreatedWorkoutSession>(
      `/workouts/${encodeURIComponent(workoutId)}/sessions`,
      dto
    );

    return response.data;
  },

  getRoute: async (
    workoutId: string,
    sessionId: string
  ): Promise<WorkoutRoute> => {
    const response = await api.get<WorkoutRoute>(
      `/workouts/${encodeURIComponent(workoutId)}/sessions/${encodeURIComponent(sessionId)}/route`
    );

    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/workouts/${encodeURIComponent(id)}`);
  },
};