import { useMemo } from 'react';

interface TrainingSession {
  actualDistanceKm: number;
  actualDuration: string;
}

interface Training {
  id: string;
  date: string;
  sessions?: TrainingSession[];
}

interface MonthlyOverviewPanelProps {
  trainings: Training[];
}

interface MonthlyData {
  distance: number;
  duration: number;
  count: number;
}

const toMinutes = (duration: string): number => {
  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)(?:\.(\d+))?$/.exec(duration);
  if (!match) return 0;

  const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;

  const parsedDays = Number(days);
  const parsedHours = Number(hours);
  const parsedMinutes = Number(minutes);
  const parsedSeconds = Number(seconds);

  if (
    ![parsedDays, parsedHours, parsedMinutes, parsedSeconds].every(Number.isFinite) ||
    parsedHours > 23 ||
    parsedMinutes > 59 ||
    parsedSeconds > 59
  ) {
    return 0;
  }

  return parsedDays * 1440 +
    parsedHours * 60 +
    parsedMinutes +
    (parsedSeconds + Number(`0.${fraction}`)) / 60;
};

export function MonthlyOverviewPanel({ trainings }: MonthlyOverviewPanelProps) {
  const monthlyData = useMemo(() => {
    const map: Record<string, MonthlyData> = {};

    trainings.forEach(training => {
      if (!training.date || !/^\d{4}-\d{2}-\d{2}/.test(training.date)) return;

      const monthKey = training.date.substring(0, 7);
      const validSessions = (training.sessions ?? []).filter(session =>
        Number.isFinite(Number(session.actualDistanceKm)) &&
        Number(session.actualDistanceKm) > 0
      );

      if (!validSessions.length) return;

      if (!map[monthKey]) {
        map[monthKey] = { distance: 0, duration: 0, count: 0 };
      }

      validSessions.forEach(session => {
        map[monthKey].distance += Number(session.actualDistanceKm);
        map[monthKey].duration += toMinutes(session.actualDuration);
      });

      map[monthKey].count += 1;
    });

    return Object.keys(map).sort().reverse().map(month => ({
      month,
      ...map[month],
    }));
  }, [trainings]);

  const maxDist = Math.max(...monthlyData.map(item => item.distance), 1);

  return (
    <section className="space-y-4 rounded-2xl border border-app-border bg-app-surface p-3 font-mono text-text shadow-soft sm:space-y-5 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border pb-3">
        <div>
          <span className="technical-label">Histórico consolidado</span>
          <h2 className="text-base font-bold uppercase tracking-tight sm:text-lg">
            Volume mensal
          </h2>
          <p className="text-xs text-text-muted">Quilometragem e duração</p>
        </div>
        <span className="rounded-pill border border-app-border bg-app-surface-soft px-3 py-2 text-[10px] font-bold text-brand-strong">
          {monthlyData.length} meses
        </span>
      </header>

      <div className="space-y-3">
        {monthlyData.length === 0 ? (
          <div className="rounded-xl border border-app-border bg-app-surface-soft px-4 py-10 text-center">
            <p className="text-sm font-semibold text-text">
              Nenhum dado mensal disponível
            </p>
            <p className="mt-1 text-xs text-text-muted">
              Os treinos executados aparecerão aqui.
            </p>
          </div>
        ) : (
          monthlyData.map(item => {
            const percentage = Math.min(100, (item.distance / maxDist) * 100);
            const [year, month] = item.month.split('-');
            const monthLabel = new Date(Number(year), Number(month) - 1, 1)
              .toLocaleDateString('pt-BR', {
                month: 'long',
                year: 'numeric',
              });

            return (
              <article
                key={item.month}
                className="space-y-3 rounded-xl border border-app-border bg-app-surface p-3 transition-colors duration-200 hover:border-brand-strong sm:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase text-text">
                    {monthLabel}
                  </h3>
                  <span className="font-mono text-sm font-bold text-brand-strong">
                    {item.distance.toFixed(1)} km
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div className="rounded-lg bg-app-surface-soft p-2">
                    <span className="technical-label block">Treinos</span>
                    <strong className="text-sm text-text">{item.count}</strong>
                  </div>
                  <div className="rounded-lg bg-app-surface-soft p-2">
                    <span className="technical-label block">Duração</span>
                    <strong className="text-sm text-text">
                      {Math.round(item.duration)} min
                    </strong>
                  </div>
                  <div className="col-span-2 rounded-lg bg-app-surface-soft p-2 sm:col-span-1">
                    <span className="technical-label block">Distância</span>
                    <strong className="text-sm text-brand-strong">
                      {item.distance.toFixed(1)} km
                    </strong>
                  </div>
                </div>

                <div
                  className="h-2 w-full overflow-hidden rounded-pill border border-app-border bg-app-surface-soft"
                  role="progressbar"
                  aria-label={`Volume de ${monthLabel}`}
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
          })
        )}
      </div>
    </section>
  );
}