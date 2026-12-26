import { useMemo } from 'react';

interface TrainingSession {
  id: string;
  actualDistanceKm: number;
  actualDuration: string;
  averagePaceMinKm: number;
  finishedAt: string;
}

interface Training {
  id: string;
  name: string;
  sessions?: TrainingSession[];
}

interface PaceHistoryPanelProps {
  trainings: Training[];
}

interface PaceHistoryItem {
  id: string;
  date: string;
  title: string;
  paceNum: number;
  paceFormatted: string;
  distance: number;
}

const toMinutes = (duration: string): number => {
  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)(?:\.(\d+))?$/.exec(duration);
  if (!match) return 0;

  const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;

  return (
    Number(days) * 1440 +
    Number(hours) * 60 +
    Number(minutes) +
    (Number(seconds) + Number(`0.${fraction}`)) / 60
  );
};

const formatPace = (pace: number): string => {
  const totalSeconds = Math.round(pace * 60);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
};

export function PaceHistoryPanel({ trainings }: PaceHistoryPanelProps) {
  const paceHistory = useMemo(() => {
    const history: PaceHistoryItem[] = [];

    trainings.forEach((training) => {
      (training.sessions ?? []).forEach((session) => {
        const distance = Number(session.actualDistanceKm);
        const duration = toMinutes(session.actualDuration);

        if (
          !session.id ||
          !session.finishedAt ||
          !Number.isFinite(distance) ||
          !Number.isFinite(duration) ||
          distance <= 0 ||
          duration <= 0
        ) return;

        const paceNum = duration / distance;

        history.push({
          id: session.id,
          date: session.finishedAt,
          title: training.name || 'Treino',
          paceNum,
          paceFormatted: formatPace(paceNum),
          distance,
        });
      });
    });

    return history.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [trainings]);

  const maxPace = Math.max(...paceHistory.map((item) => item.paceNum), 6);
  const minPace = Math.min(...paceHistory.map((item) => item.paceNum), 3);

  return (
    <section className="space-y-4 rounded-2xl border border-app-border bg-app-surface p-4 shadow-soft sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border pb-3">
        <div className="min-w-0">
          <span className="technical-label">Evolução</span>
          <h2 className="mt-1 text-base font-bold text-text sm:text-lg">
            Histórico de ritmo
          </h2>
          <p className="text-xs text-text-muted">Ritmo médio em min/km</p>
        </div>

        <span className="rounded-pill bg-app-surface-soft px-3 py-1.5 text-xs font-semibold text-brand-strong">
          {paceHistory.length} sessões
        </span>
      </header>

      {paceHistory.length === 0 ? (
        <div className="rounded-xl border border-dashed border-app-border bg-app-surface-soft px-4 py-8 text-center">
          <p className="text-sm font-semibold text-text">
            Nenhum histórico disponível
          </p>
          <p className="mt-1 text-xs text-text-muted">
            As sessões executadas aparecerão aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {paceHistory.map((item) => {
            const range = maxPace - minPace || 1;
            const percentage = Math.max(
              10,
              Math.min(100, ((maxPace - item.paceNum) / range) * 100)
            );

            return (
              <article
                key={item.id}
                className="space-y-3 rounded-xl border border-app-border bg-app-surface-soft p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="technical-label">
                      {new Date(item.date).toLocaleDateString('pt-BR')}
                    </span>
                    <h3 className="mt-1 truncate text-sm font-semibold text-text">
                      {item.title}
                    </h3>
                    <p className="text-xs text-text-muted">
                      {item.distance.toFixed(2)} km percorridos
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <strong className="text-lg font-bold tabular-nums text-brand-strong">
                      {item.paceFormatted}
                    </strong>
                    <span className="block text-[10px] text-text-muted">
                      min/km
                    </span>
                  </div>
                </div>

                <div
                  className="h-2 w-full overflow-hidden rounded-pill border border-app-border bg-app-surface"
                  role="progressbar"
                  aria-label={`Ritmo de ${item.paceFormatted} minutos por quilômetro`}
                  aria-valuenow={Math.round(percentage)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-pill bg-gradient-cta transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}