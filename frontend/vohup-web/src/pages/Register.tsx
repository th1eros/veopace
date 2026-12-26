import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch {
      setError('Erro ao registrar usuário. Verifique os dados.');
    }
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
            Faça seu registro
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--danger-bg)] text-[var(--danger)] text-xs">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="technical-label">
              Nome
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="input-field"
              placeholder="Seu nome"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="technical-label">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="input-field"
              placeholder="atleta@VOHUP.com"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="technical-label">
              Senha
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="input-field"
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn-primary w-full mt-2">
            Cadastrar
          </button>
        </form>

        <div className="text-center text-sm">
          <span className="text-[var(--muted)]">
            Já tem uma conta?{' '}
          </span>
          <Link
            to="/login"
            className="font-bold text-[var(--primary-strong)] hover:underline"
          >
            Faça login
          </Link>
        </div>
      </div>
    </div>
  );
}