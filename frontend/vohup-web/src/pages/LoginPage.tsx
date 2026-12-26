import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { loginSchema, type LoginFormData } from '../schemas/authSchema';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const [authError, setAuthError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: () => {
      setAuthError(null);
      navigate('/dashboard', { replace: true });
    },
    onError: () => {
      setAuthError('Credenciais inválidas ou falha na comunicação com o servidor.');
    },
  });

  const onSubmit = (data: LoginFormData) => {
    setAuthError(null);
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="surface w-full max-w-sm p-6 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-0">
          <div className="VOHUP-led-frame VOHUP-led-symbol">
            <img
              src="/brand/VPsimbolo.png"
              alt="Símbolo VOHUP"
            />
          </div>

          <div className="VOHUP-led-frame VOHUP-led-name -mt-20">
            <img
              src="/brand/VOHUPname.png"
              alt="VOHUP"
            />
          </div>

          <span className="brand-tagline mt-0">
            Sua evolução na corrida começa aqui.
          </span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="technical-label">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="input-field"
              placeholder="atleta@VOHUP.com"
              {...register('email')}
            />
            {errors.email && (
              <span className="text-xs text-[var(--danger)]">{errors.email.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="technical-label">
              Senha
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="input-field"
              placeholder="••••••••"
              {...register('password')}
            />
            {errors.password && (
              <span className="text-xs text-[var(--danger)]">{errors.password.message}</span>
            )}
          </div>

          {authError && (
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--danger-bg)] text-[var(--danger)] text-xs">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="btn-primary w-full mt-2"
          >
            {loginMutation.isPending ? 'Autenticando...' : 'Entrar'}
          </button>
        </form>

        <div className="text-center text-sm">
          <span className="text-[var(--muted)]">Ainda não tem uma conta? </span>
          <Link
            to="/register"
            className="font-bold text-[var(--primary-strong)] hover:underline"
          >
            Criar conta
          </Link>
        </div>
      </div>
    </div>
  );
}