import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('E-mail inválido').max(256),
  password: z.string().min(8, 'Mínimo de 8 caracteres').max(128),
});

export type LoginFormData = z.infer<typeof loginSchema>;