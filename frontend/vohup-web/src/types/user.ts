export type Vo2HistoryItem = {
  id: string;
  date: string;
  vo2Max: number;
  source: number | string;
  method: string;
  workoutSessionId: string | null;
};

export type UserProfile = {
  name: string;
  birthDate: string | null;
  weight: number;
  height: number;
  vo2Max: number | null;
  maxHr: number;
  anaerobicThresholdHr: number | null;
  zoneMethod: 'maxHr' | 'threshold';
  vo2History: Vo2HistoryItem[];
};

export type UpdateUserProfileRequest = {
  birthDate: string | null;
  weightKg: number;
  heightCm: number;
  maxHeartRate: number;
  anaerobicThresholdHr: number | null;
  zoneMethod: 'maxHr' | 'threshold';
};

export type RunnerProfileApiResponse = {
  name: string;
  birthDate: string | null;
  weightKg: number;
  heightCm: number;
  vo2Max: number | null;
  maxHeartRate: number;
  anaerobicThresholdHr: number | null;
  zoneMethod: 'maxHr' | 'threshold';
  vo2History: {
    id: string;
    vo2Max: number;
    recordedAtUtc: string;
    source: number | string;
    method: string;
    workoutSessionId: string | null;
  }[];
};