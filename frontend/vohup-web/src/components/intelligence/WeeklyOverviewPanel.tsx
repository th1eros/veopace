import { useMemo } from 'react';

interface TrainingSession {
  id: string;
  actualDistanceKm: number;
  actualDuration: string;
  finishedAt: string;
}

interface Training {
  id: string;
  sessions?: TrainingSession[];
}

interface WeeklyOverviewPanelProps {
  trainings: Training[];
}

interface WeeklyData {
  distance: number;
  duration: number;
  count: number;
  weekLabel: string;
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

const getIsoWeek = (date: Date): { key: string; label: string } => {
  const utcDate = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );

  const day = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day);

  const year = utcDate.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil(
    ((utcDate.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );

  return {
    key: `${year}-W${String(week).padStart(2, '0')}`,
    label: `Semana ${week} (${year})`,
  };
};

export function WeeklyOverviewPanel({
  trainings,
}: WeeklyOverviewPanelProps) {
  const weeklyData = useMemo(() => {
    const map: Record<string, WeeklyData> = {};

    trainings.forEach((training) => {
      (training.sessions ?? []).forEach((session) => {
        const distance = Number(session.actualDistanceKm);
        const duration = toMinutes(session.actualDuration);
        const finishedAt = new Date(session.finishedAt);

        if (
          !session.id ||
          !session.finishedAt ||
          !Number.isFinite(finishedAt.getTime()) ||
          !Number.isFinite(distance) ||
          !Number.isFinite(duration) ||
          distance <= 0 ||
          duration <= 0
        ) {
          return;
        }

        const week = getIsoWeek(finishedAt);

        if (!map[week.key]) {
          map[week.key] = {
            distance: 0,
            duration: 0,
            count: 0,
            weekLabel: week.label,
          };
        }

        map[week.key].distance += distance;
        map[week.key].duration += duration;
        map[week.key].count += 1;
      });
    });

    return Object.keys(map)
      .sort()
      .reverse()
      .map((weekKey) => ({
        weekKey,
        ...map[weekKey],
      }));
  }, [trainings]);

  const maxDist = Math.max(
    ...weeklyData.map((week) => week.distance),
    1
  );

  return (
    <section className="bg-app-surface p-5 sm:p-6 border border-app-border rounded-2xl space-y-6">
      <div className="border-b border-app-border pb-3 flex flex-wrap justify-between items-center gap-3">
        <div>
          <span className="text-[10px] tracking-widest text-text/60 uppercase block">
            VOHUP / Consolidado
          </span>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight uppercase text-text">
            Volume Semanal e Quilometragem
          </h2>
        </div>

        <span className="text-xs text-brand-strong font-bold uppercase">
          {weeklyData.length} semanas registradas
        </span>
      </div>

      <div className="space-y-4">
        {weeklyData.length === 0 ? (
          <div className="py-12 text-center text-xs text-text/60 uppercase">
            Nenhum dado semanal disponível.
          </div>
        ) : (
          weeklyData.map((item) => {
            const percentage = (item.distance / maxDist) * 100;

            return (
              <article
                key={item.weekKey}
                className="p-4 border border-app-border bg-app-surface-soft rounded-xl space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-bold text-text uppercase text-xs">
                    {item.weekLabel}
                  </h3>

                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-text/70">
                    <span>
                      Sessões:{' '}
                      <strong className="text-text">{item.count}</strong>
                    </span>

                    <span>
                      Duração:{' '}
                      <strong className="text-text">
                        {Math.round(item.duration)} min
                      </strong>
                    </span>

                    <span>
                      Distância:{' '}
                      <strong className="text-brand-strong">
                        {item.distance.toFixed(1)} km
                      </strong>
                    </span>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={`Volume de corrida da ${item.weekLabel}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(percentage)}
                  className="h-2 w-full bg-app-surface border border-app-border rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-brand-strong rounded-full transition-all duration-500"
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