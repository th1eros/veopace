import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  TrainingForm,
  type InitialTrainingData,
  type TrainingFormSubmitData,
} from '../TrainingForm';
import { trainingService } from '../../services/trainingService';
import type { UserProfile } from '../../types/user';

interface TrainingItem {
  id: string;
  name?: string;
  type?: string;
  plannedDistanceKm?: number;
  distanceKm?: number;
  distance?: number;
  expectedDistance?: number;
  plannedDuration?: string;
  durationMinutes?: number;
  duration?: number | string;
  prescriptionText?: string | null;
  prescriptionStructureJson?: string | null;
  date: string;
  status?: string;
}

interface CalendarPanelProps {
  trainings: TrainingItem[];
  heartRateProfile: UserProfile | null;
  onUpdated?: () => void;
}

const WEEKDAYS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

const cardClass = 'rounded-xl border border-app-border bg-app-surface p-3 shadow-soft sm:p-4';

function resolveWorkoutLabel(item: TrainingItem): string {
  return String(item.name ?? item.type ?? '').trim() || 'Leve';
}

function extractDistanceKm(item: TrainingItem): number {
  const candidates: unknown[] = [item.plannedDistanceKm, item.distanceKm, item.distance, item.expectedDistance];

  for (const val of candidates) {
    if (typeof val === 'number' && Number.isFinite(val)) return val;

    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val.trim().replace(',', '.'));
      if (Number.isFinite(parsed)) return parsed;
    }
  }

  return 0;
}

function parseDurationToMinutes(item: TrainingItem): number {
  if (typeof item.durationMinutes === 'number' && Number.isFinite(item.durationMinutes)) {
    return item.durationMinutes;
  }

  if (typeof item.duration === 'number' && Number.isFinite(item.duration)) {
    return item.duration;
  }

  const raw = String(item.plannedDuration ?? item.duration ?? '').trim();
  if (!raw) return 0;

  const parts = raw.split(':').map(Number);

  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return parts[0] * 60 + parts[1] + parts[2] / 60;
  }

  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return parts[0] + parts[1] / 60;
  }

  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

export const CalendarPanel: React.FC<CalendarPanelProps> = ({ trainings, heartRateProfile, onUpdated }) => {
  const navigate = useNavigate();
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [editingTraining, setEditingTraining] = useState<TrainingItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthLabel = useMemo(() => {
    return currentDate.toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    }).replace(/\b\w/g, (c) => c.toUpperCase());
  }, [currentDate]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];

    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);

    return cells;
  }, [year, month]);

  const trainingsByDay = useMemo(() => {
    const map = new Map<number, TrainingItem[]>();

    for (const item of trainings) {
      const [itemYear, itemMonth, itemDay] = item.date.slice(0, 10).split('-').map(Number);

      if (itemYear === year && itemMonth === month + 1 && itemDay >= 1 && itemDay <= 31) {
        map.set(itemDay, [...(map.get(itemDay) ?? []), item]);
      }
    }

    return map;
  }, [trainings, year, month]);

  const openModalForDay = (day: number) => {
    const dayTrainings = trainingsByDay.get(day) ?? [];
    const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    setFeedback('');
    setEditingTraining(dayTrainings[0] ?? { id: '', date: isoDate });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTraining(null);
    setFeedback('');
  };

  useEffect(() => {
    if (!modalOpen) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusableSelector = [
      'button:not(:disabled)',
      'input:not(:disabled)',
      'select:not(:disabled)',
      'textarea:not(:disabled)',
      '[href]',
      '[tabindex]:not([tabindex="-1"])',
    ].join(',');

    const focusFirstElement = () => {
      const first = modalRef.current?.querySelector<HTMLElement>(focusableSelector);
      first?.focus();
    };

    focusFirstElement();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key !== 'Tab' || !modalRef.current) return;

      const focusable = Array.from(modalRef.current.querySelectorAll<HTMLElement>(focusableSelector));

      if (focusable.length === 0) {
        event.preventDefault();
        modalRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [modalOpen]);

  const initialFormData: InitialTrainingData | undefined = useMemo(() => {
    if (!editingTraining) return undefined;

    return {
      name: editingTraining.name,
      type: editingTraining.type,
      distance: extractDistanceKm(editingTraining),
      durationMinutes: parseDurationToMinutes(editingTraining),
      date: editingTraining.date.slice(0, 10),
      prescriptionText: editingTraining.prescriptionText ?? null,
      prescriptionStructureJson: editingTraining.prescriptionStructureJson ?? null,
    };
  }, [editingTraining]);

  const handleFormSubmit = async (data: TrainingFormSubmitData) => {
    setSaving(true);
    setFeedback('');

    const targetDate = editingTraining?.date
      ? editingTraining.date.slice(0, 10)
      : data.date.slice(0, 10);

    const payload = {
      date: `${targetDate}T00:00:00`,
      distanceKm: Number(data.distance),
      durationMinutes: Number(data.durationMinutes),
      notes: data.name,
      prescriptionText: data.prescriptionText,
      prescriptionStructureJson: data.prescriptionStructureJson,
    };

    try {
      if (editingTraining?.id) {
        await trainingService.update(editingTraining.id, payload);
      } else {
        await trainingService.create(payload);
      }

      setModalOpen(false);
      setEditingTraining(null);
      onUpdated?.();
    } catch {
      setFeedback('Falha ao salvar registro.');
    } finally {
      setSaving(false);
    }
  };

  const startRun = () => {
    if (!editingTraining?.id) return;

    navigate(`/workouts/${encodeURIComponent(editingTraining.id)}/run`, {
      state: {
        workout: {
          id: editingTraining.id,
          name: resolveWorkoutLabel(editingTraining),
          plannedDistanceKm: extractDistanceKm(editingTraining),
          prescriptionStructureJson: editingTraining.prescriptionStructureJson ?? null,
        },
      },
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-app-border bg-app-surface p-3 text-text shadow-soft sm:space-y-5 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border pb-3">
        <div>
          <span className="technical-label uppercase tracking-widest">
            Consistência esportiva
          </span>
          <h2 className="text-lg font-semibold text-text">{monthLabel}</h2>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            aria-label="Mês anterior"
            className="min-h-11 rounded-xl border border-app-border bg-app-surface px-3 text-xs font-semibold text-text transition-colors hover:border-brand-strong hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30"
          >
            Anterior
          </button>

          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            aria-label="Próximo mês"
            className="min-h-11 rounded-xl border border-app-border bg-app-surface px-3 text-xs font-semibold text-text transition-colors hover:border-brand-strong hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30"
          >
            Próximo
          </button>
        </div>
      </header>

      <div className="grid grid-cols-7 gap-1 text-center sm:gap-2" role="row">
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday}
            role="columnheader"
            className="py-2 font-mono text-[9px] font-bold tracking-wider text-text-muted sm:text-[10px]"
          >
            {weekday}
          </div>
        ))}
      </div>

      <div
        className="grid grid-cols-7 gap-1 sm:gap-2"
        role="grid"
        aria-label={`Calendário de ${monthLabel}`}
      >
        {calendarCells.map((day, index) => {
          if (day === null) {
            return (
              <div
                key={`empty-${index}`}
                role="gridcell"
                aria-hidden="true"
                className="min-h-16 rounded-xl sm:min-h-24"
              />
            );
          }

          const items = trainingsByDay.get(day) ?? [];
          const hasItems = items.length > 0;
          const totalKm = items.reduce((acc, item) => acc + extractDistanceKm(item), 0);
          const workoutLabel = hasItems ? resolveWorkoutLabel(items[0]) : '';
          const isToday = new Date().getFullYear() === year && new Date().getMonth() === month && new Date().getDate() === day;

          return (
            <div key={day} role="gridcell">
              <button
                type="button"
                onClick={() => openModalForDay(day)}
                aria-label={`${day} de ${monthLabel}${hasItems ? `, ${totalKm.toFixed(2)} quilômetros` : ', sem registro'}`}
                aria-current={isToday ? 'date' : undefined}
                className={`flex min-h-16 w-full flex-col justify-between rounded-xl border p-1.5 text-left transition-all duration-200 hover:border-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 sm:min-h-24 sm:p-2.5 ${
                  hasItems ? 'border-app-border bg-app-surface-soft' : 'border-app-border bg-app-surface hover:bg-app-surface-soft'
                } ${isToday ? 'ring-1 ring-brand-strong/40' : ''}`}
              >
                <span className={`font-mono text-[10px] font-semibold sm:text-xs ${hasItems || isToday ? 'text-brand-strong' : 'text-text-muted'}`}>
                  {day}
                </span>

                {hasItems ? (
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[9px] font-bold text-text sm:text-xs">
                      {totalKm.toFixed(2)} km
                    </div>
                    <div className="hidden truncate font-mono text-[10px] text-text-muted sm:block">
                      {workoutLabel}
                    </div>
                  </div>
                ) : (
                  <span className="hidden font-mono text-[9px] text-text-muted sm:block">
                    Sem registro
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {modalOpen && editingTraining && createPortal(
        <div className="modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-[#17131B]/65 p-3 sm:p-4">
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label={editingTraining.id ? 'Editar treino' : 'Novo treino'}
            tabIndex={-1}
            className="modal-content relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-app-border bg-app-surface shadow-2xl outline-none"
          >
            <TrainingForm
              hideDate
              defaultDate={editingTraining.date.slice(0, 10)}
              initialData={initialFormData}
              heartRateProfile={heartRateProfile}
              onSubmit={handleFormSubmit}
              onCancel={closeModal}
              isLoading={saving}
            />

            {editingTraining.id && (
              <div className="px-4 pb-4 sm:px-6 sm:pb-6">
                <button
                  type="button"
                  onClick={startRun}
                  className="min-h-11 w-full rounded-pill bg-gradient-cta px-4 py-3 font-semibold text-white shadow-soft transition-transform duration-200 hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/40"
                >
                  Iniciar corrida
                </button>
              </div>
            )}

            {feedback && (
              <p role="alert" className="px-4 pb-4 text-xs font-mono text-status-danger sm:px-6">
                {feedback}
              </p>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};