import React, { useMemo, useState } from 'react';
import { DatePicker } from '../DatePicker';

interface TrainingSession {
  actualDistanceKm: number;
  actualDuration: string;
  averagePaceMinKm: number;
}

interface Training {
  id: string;
  type?: string;
  name?: string;
  date: string;
  sessions?: TrainingSession[];
}

interface ExplorerPanelProps {
  trainings: Training[];
}

interface AppliedFilters {
  types: string[];
  minDist: string;
  maxDist: string;
  minDur: string;
  maxDur: string;
  startDate: string;
  endDate: string;
}

const trainingTypes = [
  { id: 'leve', name: 'Leve' },
  { id: 'regenerativo', name: 'Regenerativo' },
  { id: 'longo', name: 'Longo' },
  { id: 'intervalado', name: 'Intervalado' },
  { id: 'fartlek', name: 'Fartlek' },
  { id: 'ritmo', name: 'Ritmo / Tempo Run' },
  { id: 'progressive', name: 'Progressivo' },
  { id: 'subida', name: 'Subida' },
  { id: 'race_pace', name: 'Ritmo de Prova' },
];

const inputClass = 'min-h-11 w-full rounded-xl border border-app-border bg-white px-3 py-2 text-xs font-mono text-text outline-none transition-colors placeholder:text-text-muted focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15';

const toMinutes = (duration: string): number => {
  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)(?:\.(\d+))?$/.exec(duration);
  if (!match) return 0;

  const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;

  return Number(days) * 1440 + Number(hours) * 60 +
    Number(minutes) + (Number(seconds) + Number(`0.${fraction}`)) / 60;
};

const formatPace = (pace: number): string => {
  if (!Number.isFinite(pace) || pace <= 0) return '--';

  const totalSeconds = Math.round(pace * 60);
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
};

const normalizeType = (value: string): string =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const matchesTrainingType = (training: Training, selectedType: string): boolean => {
  const type = normalizeType(training.type || training.name || '');
  const aliases: Record<string, string[]> = {
    leve: ['leve'],
    regenerativo: ['regenerativo', 'recuperacao'],
    longo: ['longo', 'longao'],
    intervalado: ['intervalado', 'intervalos'],
    fartlek: ['fartlek'],
    ritmo: ['ritmo', 'temporun', 'tempo'],
    progressive: ['progressivo', 'progressiva'],
    subida: ['subida', 'subidas'],
    race_pace: ['ritmodeprova', 'prova', 'racepace'],
  };

  return (aliases[selectedType] || [normalizeType(selectedType)]).some(alias => type.includes(alias));
};

const getExecutedMetrics = (training: Training) => {
  const sessions = training.sessions || [];
  const validSessions = sessions.filter(session =>
    Number.isFinite(Number(session.actualDistanceKm)) && Number(session.actualDistanceKm) > 0
  );

  const distance = validSessions.reduce((total, session) => total + Number(session.actualDistanceKm), 0);
  const duration = validSessions.reduce((total, session) => total + toMinutes(session.actualDuration), 0);
  const validPaces = validSessions.map(session => Number(session.averagePaceMinKm)).filter(pace => Number.isFinite(pace) && pace > 0);

  return {
    distance,
    duration,
    bestPace: validPaces.length ? Math.min(...validPaces) : null,
    sessionCount: validSessions.length,
  };
};

export const ExplorerPanel: React.FC<ExplorerPanelProps> = ({ trainings }) => {
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [minDist, setMinDist] = useState('');
  const [maxDist, setMaxDist] = useState('');
  const [minDur, setMinDur] = useState('');
  const [maxDur, setMaxDur] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [appliedFilters, setAppliedFilters] = useState<AppliedFilters>({
    types: [], minDist: '', maxDist: '', minDur: '', maxDur: '', startDate: '', endDate: '',
  });

  const toggleType = (id: string) => {
    setSelectedTypes(previous =>
      previous.includes(id) ? previous.filter(type => type !== id) : [...previous, id]
    );
  };

  const handleApply = () => {
    setAppliedFilters({ types: selectedTypes, minDist, maxDist, minDur, maxDur, startDate, endDate });
  };

  const filteredTrainings = useMemo(() => trainings.filter(training => {
    const metrics = getExecutedMetrics(training);
    if (metrics.sessionCount === 0) return false;

    if (appliedFilters.types.length && !appliedFilters.types.some(type => matchesTrainingType(training, type))) return false;
    if (appliedFilters.minDist !== '' && metrics.distance < Number(appliedFilters.minDist)) return false;
    if (appliedFilters.maxDist !== '' && metrics.distance > Number(appliedFilters.maxDist)) return false;
    if (appliedFilters.minDur !== '' && metrics.duration < Number(appliedFilters.minDur)) return false;
    if (appliedFilters.maxDur !== '' && metrics.duration > Number(appliedFilters.maxDur)) return false;

    const trainingDate = training.date.slice(0, 10);
    if (appliedFilters.startDate && trainingDate < appliedFilters.startDate) return false;
    if (appliedFilters.endDate && trainingDate > appliedFilters.endDate) return false;

    return true;
  }), [trainings, appliedFilters]);

  const totalDist = filteredTrainings.reduce((total, training) => total + getExecutedMetrics(training).distance, 0);
  const totalDur = filteredTrainings.reduce((total, training) => total + getExecutedMetrics(training).duration, 0);
  const bestPaces = filteredTrainings.map(training => getExecutedMetrics(training).bestPace).filter((pace): pace is number => pace !== null);
  const bestPace = bestPaces.length ? Math.min(...bestPaces) : null;

  const metrics = [
    ['Treinos', filteredTrainings.length],
    ['Distância executada', `${totalDist.toFixed(2)} km`],
    ['Tempo executado', `${totalDur.toFixed(1)} min`],
    ['Melhor ritmo', bestPace !== null ? `${formatPace(bestPace)} /km` : '--'],
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
      <section className="h-fit space-y-4 rounded-2xl border border-app-border bg-app-surface p-3 shadow-soft sm:p-4">
        <header className="border-b border-app-border pb-3">
          <span className="technical-label">Consulta personalizada</span>
          <h3 className="text-base font-semibold text-text">Filtros avançados</h3>
        </header>

        <div className="space-y-2">
          <label className="technical-label block">Modalidade</label>
          <div className="flex flex-wrap gap-1.5">
            {trainingTypes.map(item => {
              const isSelected = selectedTypes.includes(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleType(item.id)}
                  aria-pressed={isSelected}
                  className={`min-h-9 rounded-pill border px-3 py-1.5 text-[10px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 ${
                    isSelected
                      ? 'border-brand-strong bg-brand-strong text-white'
                      : 'border-app-border bg-white text-text-muted hover:border-brand-strong hover:bg-app-surface-soft'
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="technical-label block">Distância executada (km)</label>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min="0" step="0.1" placeholder="Mínimo" aria-label="Distância mínima" value={minDist} onChange={e => setMinDist(e.target.value)} className={inputClass} />
            <input type="number" min="0" step="0.1" placeholder="Máximo" aria-label="Distância máxima" value={maxDist} onChange={e => setMaxDist(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="space-y-2">
          <label className="technical-label block">Duração executada (min)</label>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min="0" step="1" placeholder="Mínimo" aria-label="Duração mínima" value={minDur} onChange={e => setMinDur(e.target.value)} className={inputClass} />
            <input type="number" min="0" step="1" placeholder="Máximo" aria-label="Duração máxima" value={maxDur} onChange={e => setMaxDur(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="space-y-2">
          <label className="technical-label block">Período</label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <DatePicker value={startDate} onChange={setStartDate} placeholder="Data inicial" className="w-full" />
            <DatePicker value={endDate} onChange={setEndDate} placeholder="Data final" min={startDate || undefined} className="w-full" />
          </div>
        </div>

        <button
          type="button"
          onClick={handleApply}
          className="min-h-11 w-full rounded-pill bg-gradient-cta px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-soft transition-transform duration-200 hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/40"
        >
          Aplicar filtros
        </button>
      </section>

      <section className="space-y-4 lg:col-span-2">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {metrics.map(([label, value]) => (
            <article key={String(label)} className="min-w-0 rounded-xl border border-app-border bg-app-surface p-3 shadow-soft sm:p-4">
              <span className="technical-label block min-h-7">{label}</span>
              <span className="mt-1 block break-words font-mono text-base font-bold text-text sm:text-lg">{value}</span>
            </article>
          ))}
        </div>

        <div className="space-y-3">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-app-border pb-2">
            <span className="technical-label">Resultados da consulta</span>
            <span className="font-mono text-[10px] text-text-muted">{filteredTrainings.length} encontrados</span>
          </header>

          {filteredTrainings.length === 0 ? (
            <div className="rounded-xl border border-app-border bg-app-surface p-5 text-center shadow-soft">
              <p className="text-sm font-medium text-text">Nenhum treino encontrado</p>
              <p className="mt-1 text-xs text-text-muted">Não há treinos executados com os filtros selecionados.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTrainings.map(training => {
                const trainingMetrics = getExecutedMetrics(training);

                return (
                  <article key={training.id} className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface p-3 shadow-soft transition-colors duration-200 hover:border-brand-strong sm:p-4">
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-bold uppercase text-brand-strong">
                        {training.type || training.name || 'Treino'}
                      </span>
                      <p className="mt-1 text-sm font-semibold text-text">
                        {trainingMetrics.distance.toFixed(2)} km · {trainingMetrics.duration.toFixed(1)} min
                      </p>
                      <span className="font-mono text-[10px] text-text-muted">
                        {new Date(`${training.date.slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR')}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="block font-mono text-[10px] text-text-muted">
                        {trainingMetrics.sessionCount} sessões
                      </span>
                      <span className="font-mono text-xs font-bold text-brand-strong">
                        {trainingMetrics.bestPace !== null ? `${formatPace(trainingMetrics.bestPace)} /km` : '--'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};