import type { TrainingSession } from '../types/training';

const parseTimeSpanToMinutes = (value: string | null | undefined): number => {
  if (!value) return 0;

  const match = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)(?:\.(\d+))?$/.exec(value);

  if (!match) return 0;

  const [, days = '0', hours, minutes, seconds, fraction = '0'] = match;

  return (
    Number(days) * 1440 +
    Number(hours) * 60 +
    Number(minutes) +
    (Number(seconds) + Number(`0.${fraction}`)) / 60
  );
};

const formatNumber = (value: number): string => {
  return Number.isFinite(value) ? value.toFixed(2) : '0.00';
};

const protectCsvText = (value: string): string => {
  const safeValue = /^[\s\u0000-\u001F]*[=+\-@]/.test(value)
    ? `'${value}`
    : value;

  return `"${safeValue.replace(/"/g, '""')}"`;
};

const downloadFile = (
  content: string,
  fileName: string,
  contentType: string,
): void => {
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export function exportTrainingReport<TProfile, TZones>(
  trainings: TrainingSession[],
  profile: TProfile,
  zones: TZones,
): void {
  const data = {
    generatedAt: new Date().toISOString(),
    profile,
    zones,
    trainings,
  };

  const content = JSON.stringify(data, null, 2);
  const date = new Date().toISOString().split('T')[0];

  downloadFile(
    content,
    `VOHUP-report-${date}.json`,
    'application/json;charset=utf-8',
  );
}

export function exportTrainingsToCSV(trainings: TrainingSession[]): void {
  const headers = [
    'Data',
    'Treino',
    'Distância Planejada (km)',
    'Distância Executada (km)',
    'Duração Planejada (min)',
    'Duração Executada (min)',
    'Sessões Registradas',
    'Concluído',
  ];

  const rows = trainings.map((training) => {
    const sessions = training.sessions ?? [];

    const executedDistance = sessions.reduce(
      (total, session) => total + Number(session.actualDistanceKm || 0),
      0,
    );

    const executedDuration = sessions.reduce(
      (total, session) =>
        total + parseTimeSpanToMinutes(session.actualDuration),
      0,
    );

    return [
      protectCsvText(training.date ?? ''),
      protectCsvText(training.name ?? ''),
      formatNumber(Number(training.plannedDistanceKm)),
      formatNumber(executedDistance),
      formatNumber(Number(training.durationMinutes)),
      formatNumber(executedDuration),
      String(sessions.length),
      sessions.length > 0 ? 'Sim' : 'Não',
    ];
  });

  const csvContent = [
    headers.map(protectCsvText).join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\r\n');

  const date = new Date().toISOString().split('T')[0];

  downloadFile(
    `\uFEFF${csvContent}`,
    `VOHUP-trainings-${date}.csv`,
    'text/csv;charset=utf-8;',
  );
}