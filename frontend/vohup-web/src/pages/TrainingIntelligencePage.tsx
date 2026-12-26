import { useTrainings } from '../hooks/useTrainings';
import { ExplorerPanel } from '../components/intelligence/ExplorerPanel';

export function TrainingIntelligencePage() {
  const { data: trainings, isLoading, error } = useTrainings();

  if (isLoading) {
    return <div className="p-8 font-mono text-xs text-text-muted">Carregando inteligência esportiva...</div>;
  }

  if (error) {
    return <div role="alert" className="p-8 font-mono text-xs text-status-danger">Erro ao carregar dados de treinamento.</div>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <header className="space-y-2">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h1 className="text-lg font-semibold tracking-tight text-brand-strong italic">
            Training Intelligence
          </h1>
          <img src="/brand/VPsimbolo.png" alt="Símbolo VOHUP" className="h-8 w-8 object-contain" />
        </div>
        <p className="text-sm text-text-muted">Análise e inteligência do seu desempenho esportivo.</p>
      </header>

      <div className="pt-2">
        <ExplorerPanel trainings={trainings ?? []} />
      </div>
    </div>
  );
}