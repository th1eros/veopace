export interface WorkoutExecutionSession {
  id: string;
  workoutId: string;
  actualDistanceKm: number;
  actualDuration: string;
  averagePaceMinKm: number;
  avgHeartRate: number | null;
  executionNotes: string | null;
  finishedAt: string;
  isCooperTest: boolean;
}

export interface Workout {
  id: string;
  userId: string;
  name: string;
  date: string;
  plannedDistanceKm: number;
  plannedDuration: string;
  status: string;
  executedDistanceKm: number | null;
  executedDuration: string | null;
  executedPace: string | null;
  avgHeartRate: number | null;
  executionNotes: string | null;
  prescriptionText: string | null;
  prescriptionStructureJson: string | null;
  sessions: WorkoutExecutionSession[];
}

export interface TrainingSession extends Workout {
  distanceKm: number;
  durationMinutes: number;
  paceMinPerKm: string;
  notes?: string;
}

export interface CreateTrainingRequest {
  date: string;
  distanceKm: number;
  durationMinutes: number;
  notes?: string;
  prescriptionText?: string | null;
  prescriptionStructureJson?: string | null;
}

export type TrainingItem = {
  id?: string;
  _id?: string;
  date: string;
  title: string;
  type: string;
  distance?: number;
  duration?: number;
  expectedDistance: number;
  expectedDuration: number;
  expectedPace?: string;
  expectedHeartRate?: number;
  description?: string;
  executedDistance?: number;
  executedDuration?: number;
  executedPace?: string;
  avgHeartRate?: number;
  heartRate?: number;
  notes?: string;
  isCompleted?: boolean;
  prescriptionText?: string | null;
  prescriptionStructureJson?: string | null;
};