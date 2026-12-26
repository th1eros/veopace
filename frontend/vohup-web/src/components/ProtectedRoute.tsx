import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main
        className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#f7f5f0] text-stone-800"
        role="status"
        aria-live="polite"
      >
        <div className="rounded-2xl bg-[#fcfbf9] border border-stone-200/80 px-8 py-6 flex flex-col items-center gap-3.5 shadow-2xs">
          <span className="font-mono text-sm text-rose-700 font-semibold">∴ RATIO</span>

          <div
            className="h-6 w-6 border-2 border-stone-200 border-t-rose-700 rounded-full animate-spin"
            aria-hidden="true"
          />

          <p className="text-xs font-mono text-stone-500">Verificando autenticação...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}