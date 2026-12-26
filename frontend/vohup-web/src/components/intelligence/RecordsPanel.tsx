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

interface RecordsPanelProps {
  trainings: Training[];
}

interface SessionRecord {
  id: string;
  name: string;
  distance: number;
  duration: number;
  pace: number;
  date: string;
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
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, '0')} /km`;
};

const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString('pt-BR');

export function RecordsPanel({ trainings }: RecordsPanelProps) {
  const records = useMemo(() => {
    const sessions: SessionRecord[] = [];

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
        ) {
          return;
        }

        sessions.push({
          id: session.id,
          name: training.name || 'Treino',
          distance,
          duration,
          pace: duration / distance,
          date: session.finishedAt,
        });
      });
    });

    if (sessions.length === 0) return null;

    const maxDistance = sessions.reduce((best, current) =>
      current.distance > best.distance ? current : best
    );

    const maxDuration = sessions.reduce((best, current) =>
      current.duration > best.duration ? current : best
    );

    const bestPace = sessions.reduce((best, current) =>
      current.pace < best.pace ? current : best
    );

    return {
      maxDistance: `${maxDistance.distance.toFixed(2)} km (${formatDate(maxDistance.date)})`,
      maxDuration: `${maxDuration.duration.toFixed(1)} min (${formatDate(maxDuration.date)})`,
      bestPace: `${formatPace(bestPace.pace)} (${formatDate(bestPace.date)})`,
      sessionCount: sessions.length,
    };
  }, [trainings]);

  if (!records) {
    return (
      <div className="bg-white p-8 border border-slate-200 text-center font-mono text-xs text-slate-500">
        Nenhuma sessão executada registrada. Registre suas execuções para visualizar suas marcas pessoais.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-white p-6 border border-slate-200 space-y-2">
        <span className="font-mono text-[10px] text-slate-500 uppercase block">
          Maior Distância Registrada
        </span>
        <span className="text-xl font-bold font-mono text-slate-900 block">
          {records.maxDistance}
        </span>
      </div>

      <div className="bg-white p-6 border border-slate-200 space-y-2">
        <span className="font-mono text-[10px] text-slate-500 uppercase block">
          Melhor Ritmo Registrado
        </span>
        <span className="text-xl font-bold font-mono text-rose-700 block">
          {records.bestPace}
        </span>
      </div>

      <div className="bg-white p-6 border border-slate-200 space-y-2">
        <span className="font-mono text-[10px] text-slate-500 uppercase block">
          Maior Duração de Sessão
        </span>
        <span className="text-xl font-bold font-mono text-slate-900 block">
          {records.maxDuration}
        </span>
      </div>

      <div className="bg-white p-6 border border-slate-200 space-y-2">
        <span className="font-mono text-[10px] text-slate-500 uppercase block">
          Sessões Executadas
        </span>
        <span className="text-xl font-bold font-mono text-slate-900 block">
          {records.sessionCount}
        </span>
      </div>
    </div>
  );
}