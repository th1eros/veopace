
import { api } from '../lib/api';
import type {
  RunnerProfileApiResponse,
  UpdateUserProfileRequest,
  UserProfile,
} from '../types/user';

const mapProfile = (data: RunnerProfileApiResponse): UserProfile => ({
  name: data.name,
  birthDate: data.birthDate ? data.birthDate.split('T')[0] : null,
  weight: data.weightKg,
  height: data.heightCm / 100,
  vo2Max: data.vo2Max,
  maxHr: data.maxHeartRate,
  anaerobicThresholdHr: data.anaerobicThresholdHr,
  zoneMethod: data.zoneMethod,
  vo2History: data.vo2History.map((record) => ({
    id: record.id,
    date: record.recordedAtUtc,
    vo2Max: record.vo2Max,
    source: record.source,
    method: record.method,
    workoutSessionId: record.workoutSessionId,
  })),
});

const mapProfileRequest = (profile: UserProfile): UpdateUserProfileRequest => ({
  birthDate: profile.birthDate || null,
  weightKg: profile.weight,
  heightCm: profile.height * 100,
  maxHeartRate: profile.maxHr,
  anaerobicThresholdHr: profile.anaerobicThresholdHr ?? null,
  zoneMethod: profile.zoneMethod,
});

export const userService = {
  async getProfile(): Promise<UserProfile> {
    const response = await api.get<RunnerProfileApiResponse>('/runner-profile');
    return mapProfile(response.data);
  },

  async createProfile(profile: UserProfile): Promise<void> {
    await api.post('/runner-profile', mapProfileRequest(profile));
  },

  async saveProfile(profile: UserProfile): Promise<void> {
    await api.put('/runner-profile', mapProfileRequest(profile));
  },
};
