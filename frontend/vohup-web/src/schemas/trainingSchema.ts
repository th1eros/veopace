import { z } from 'zod';

export const trainingSchema = z.object({
  date: z.string().min(1, 'Data obrigatória'),
  distanceKm: z.number().positive('Distância deve ser maior que zero'),
  durationMinutes: z.number().int().positive('Duração deve ser maior que zero'),
  notes: z.string().max(500).optional(),
});

export type TrainingFormData = z.infer<typeof trainingSchema>;