import { useState, useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import type { TrainingItem } from '../types/training';
import { DatePicker } from '../components/DatePicker';

export function CalendarPage() {
  const [trainings, setTrainings] = useState<TrainingItem[]>([]);
  const [selectedTraining, setSelectedTraining] = useState<TrainingItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const createButtonRef = useRef<HTMLButtonElement>(null);

  const createFormData = (): TrainingItem => {
    const now = new Date();
    const localDate = new Date(
      now.getTime() - now.getTimezoneOffset() * 60000,
    ).toISOString().split('T')[0];

    return {
      date: localDate,
      title: '',
      type: 'Corrida',
      expectedDistance: 5,
      expectedDuration: 30,
      description: '',
      executedDistance: 0,
      executedDuration: 0,
      avgHeartRate: 0,
      notes: '',
      isCompleted: false,
    };
  };

  const [formData, setFormData] = useState<TrainingItem>(createFormData);

  useEffect(() => {
    const saved = localStorage.getItem('VOHUP_trainings');

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setTrainings(parsed);
          setSelectedTraining(parsed[0] ?? null);
          return;
        }
      } catch {
        localStorage.removeItem('VOHUP_trainings');
      }
    }

    const defaults: TrainingItem[] = [{
      id: '1',
      date: '2026-11-01',
      title: 'Base Aeróbica Z2',
      type: 'Corrida',
      expectedDistance: 8.5,
      expectedDuration: 45,
      description: 'Manter frequência cardíaca em Z2 constante.',
      executedDistance: 8.4,
      executedDuration: 44,
      avgHeartRate: 135,
      isCompleted: true,
    }];

    setTrainings(defaults);
    setSelectedTraining(defaults[0]);
    localStorage.setItem('VOHUP_trainings', JSON.stringify(defaults));
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const modal = modalRef.current;

    const focusableElements = modal?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );

    focusableElements?.[0]?.focus();

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsModalOpen(false);
        return;
      }

      if (event.key !== 'Tab' || !focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      } else {
        createButtonRef.current?.focus();
      }
    };
  }, [isModalOpen]);

  const persist = (updated: TrainingItem[]) => {
    setTrainings(updated);
    localStorage.setItem('VOHUP_trainings', JSON.stringify(updated));
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(createFormData());
    setIsModalOpen(true);
  };

  const handleOpenEdit = (training: TrainingItem) => {
    setEditingId(training.id || training._id || null);
    setFormData({
      date: training.date,
      title: training.title,
      type: training.type,
      expectedDistance: training.expectedDistance ?? training.distance ?? 5,
      expectedDuration: training.expectedDuration ?? training.duration ?? 30,
      description: training.description || training.notes || '',
      executedDistance: training.executedDistance ?? training.distance ?? 0,
      executedDuration: training.executedDuration ?? training.duration ?? 0,
      avgHeartRate: training.avgHeartRate ?? training.heartRate ?? 0,
      notes: training.notes || '',
      isCompleted: training.isCompleted ?? false,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (training: TrainingItem) => {
    const id = training.id || training._id;
    const updated = trainings.filter(item => (item.id || item._id) !== id);

    persist(updated);

    if (selectedTraining === training) {
      setSelectedTraining(updated[0] ?? null);
    }
  };

  const handleSaveTraining = (event: FormEvent) => {
    event.preventDefault();

    const payload = {
      ...formData,
      distance: formData.isCompleted
        ? formData.executedDistance
        : formData.expectedDistance,
      duration: formData.isCompleted
        ? formData.executedDuration
        : formData.expectedDuration,
      heartRate: formData.avgHeartRate,
    };

    const updated = editingId
      ? trainings.map(training =>
          (training.id || training._id) === editingId
            ? { ...training, ...payload }
            : training,
        )
      : [{ id: Date.now().toString(), ...payload }, ...trainings];

    persist(updated);

    const target = updated.find(training =>
      (training.id || training._id) === (editingId || updated[0]?.id),
    );

    if (target) setSelectedTraining(target);

    setIsModalOpen(false);
    setEditingId(null);
  };

  const updateForm = (
    field: keyof TrainingItem,
    value: string | number | boolean,
  ) => {
    setFormData(previous => ({ ...previous, [field]: value }));
  };

  const handleCardKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    training: TrainingItem,
  ) => {
    if (event.target !== event.currentTarget) return;

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedTraining(training);
    }
  };

  const fieldClass = 'w-full px-3 py-2 border border-app-border rounded-xl bg-app-surface text-text outline-none transition-colors focus-visible:border-brand-strong focus-visible:ring-2 focus-visible:ring-brand-strong/20';
  const labelClass = 'text-[10px] uppercase tracking-wide text-text/70 block mb-1';

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <header className="flex flex-wrap justify-between items-center gap-3 border-b border-app-border pb-4">
        <div>
          <span className="text-[10px] tracking-widest text-text/60 uppercase block">
            VOHUP / Calendário e Planejamento
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight uppercase text-text">
            Agenda de Treinos
          </h1>
        </div>

        <button
          ref={createButtonRef}
          type="button"
          onClick={handleOpenCreate}
          className="text-xs uppercase px-4 py-2 rounded-xl bg-brand-strong text-white font-bold transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2"
        >
          + Agendar Treino
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="md:col-span-2 space-y-3">
          <h2 className="text-[10px] uppercase tracking-wider text-text/70 block">
            Sessões Programadas vs Executadas
          </h2>

          {trainings.length === 0 ? (
            <div className="p-8 rounded-2xl border border-app-border bg-app-surface text-center text-xs text-text/60">
              Nenhum treino cadastrado.
            </div>
          ) : (
            trainings.map((training, index) => {
              const key = training.id || training._id || index;
              const selected = selectedTraining === training;

              return (
                <div
                  key={key}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  aria-label={`Selecionar treino ${training.title || 'sem título'}, ${training.date}`}
                  onClick={() => setSelectedTraining(training)}
                  onKeyDown={event => handleCardKeyDown(event, training)}
                  className={`p-4 rounded-2xl border bg-app-surface cursor-pointer transition-colors flex flex-wrap justify-between items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2 ${
                    selected
                      ? 'border-brand-strong bg-app-surface-soft'
                      : 'border-app-border hover:border-brand-strong'
                  }`}
                >
                  <div>
                    <span className="text-[10px] text-text/60 block uppercase">
                      {training.date} / {training.type || 'Corrida'}
                      {training.isCompleted && (
                        <span className="text-brand-strong font-bold ml-1">
                          / EXECUTADO
                        </span>
                      )}
                    </span>

                    <h3 className="text-sm font-bold text-text uppercase">
                      {training.title || 'Sessão de Treino'}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs">
                      <span className="text-text/60 block text-[9px] uppercase">
                        Esperado:{' '}
                        <strong className="text-text">
                          {Number(
                            training.expectedDistance ?? training.distance ?? 0,
                          ).toFixed(1)} km
                        </strong>
                      </span>

                      {training.isCompleted && (
                        <span className="text-brand-strong block font-bold text-[10px]">
                          Real:{' '}
                          {Number(training.executedDistance ?? 0).toFixed(1)} km
                        </span>
                      )}
                    </div>

                    <div
                      className="flex gap-1"
                      onClick={event => event.stopPropagation()}
                      onKeyDown={event => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(training)}
                        aria-label={`Editar treino ${training.title || ''}`}
                        className="text-[10px] px-3 py-2 rounded-lg border border-app-border bg-app-surface-soft text-text transition-colors hover:border-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(training)}
                        aria-label={`Excluir treino ${training.title || ''}`}
                        className="text-[10px] px-3 py-2 rounded-lg border border-app-border bg-app-surface text-text transition-colors hover:border-brand-strong hover:text-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>

        <aside className="bg-app-surface p-5 rounded-2xl border border-app-border space-y-4">
          <div className="flex justify-between items-center border-b border-app-border pb-2">
            <h2 className="text-xs uppercase tracking-wider font-bold text-text">
              Detalhes do Treino
            </h2>

            {selectedTraining && (
              <button
                type="button"
                onClick={() => handleOpenEdit(selectedTraining)}
                className="text-[10px] text-brand-strong font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong rounded"
              >
                Editar
              </button>
            )}
          </div>

          {selectedTraining ? (
            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] text-text/60 uppercase block">
                  Título
                </span>
                <span className="font-bold text-text uppercase text-sm">
                  {selectedTraining.title || 'Sessão'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-text/60 uppercase block">
                    Data
                  </span>
                  <span className="text-text">{selectedTraining.date}</span>
                </div>

                <div>
                  <span className="text-[10px] text-text/60 uppercase block">
                    Tipo
                  </span>
                  <span className="text-text uppercase font-bold">
                    {selectedTraining.type || 'Geral'}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-app-border bg-app-surface-soft space-y-2">
                <span className="text-[10px] text-text/70 uppercase font-bold block">
                  Expectativa (Planejado)
                </span>

                <div className="flex justify-between gap-2">
                  <span className="text-text/70">
                    Distância:{' '}
                    <strong className="text-text">
                      {Number(
                        selectedTraining.expectedDistance ??
                        selectedTraining.distance ?? 0,
                      ).toFixed(1)} km
                    </strong>
                  </span>

                  <span className="text-text/70">
                    Duração:{' '}
                    <strong className="text-text">
                      {selectedTraining.expectedDuration ??
                        selectedTraining.duration ?? 0} min
                    </strong>
                  </span>
                </div>

                {selectedTraining.description && (
                  <p className="text-text/70 text-[11px] pt-1 border-t border-app-border">
                    {selectedTraining.description}
                  </p>
                )}
              </div>

              <div className="p-3 rounded-xl border border-app-border bg-app-surface space-y-2">
                <span className="text-[10px] text-brand-strong uppercase font-bold block">
                  Executado (Realizado)
                </span>

                {selectedTraining.isCompleted ? (
                  <>
                    <div className="flex justify-between gap-2">
                      <span className="text-text/70">
                        Distância:{' '}
                        <strong className="text-text">
                          {Number(
                            selectedTraining.executedDistance ?? 0,
                          ).toFixed(1)} km
                        </strong>
                      </span>

                      <span className="text-text/70">
                        Duração:{' '}
                        <strong className="text-text">
                          {selectedTraining.executedDuration ?? 0} min
                        </strong>
                      </span>
                    </div>

                    <div className="flex justify-between pt-1">
                      <span className="text-text/70">
                        FC Média:{' '}
                        <strong className="text-text">
                          {selectedTraining.avgHeartRate ??
                            selectedTraining.heartRate ?? 'N/D'} bpm
                        </strong>
                      </span>
                    </div>

                    {selectedTraining.notes && (
                      <p className="text-text/70 text-[11px] pt-1 border-t border-app-border">
                        {selectedTraining.notes}
                      </p>
                    )}
                  </>
                ) : (
                  <span className="text-text/60 text-[11px] uppercase block">
                    Treino ainda não executado.
                  </span>
                )}
              </div>
            </div>
          ) : (
            <span className="text-xs text-text/60 uppercase block text-center py-12">
              Selecione um treino na lista para visualizar os detalhes.
            </span>
          )}
        </aside>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-[#17131B]/65 flex items-center justify-center z-50 p-3 sm:p-4">
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-modal-title"
            className="bg-app-surface p-5 sm:p-6 rounded-2xl border border-app-border w-full max-w-lg space-y-4 max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="flex justify-between items-center border-b border-app-border pb-3">
              <h2
                id="calendar-modal-title"
                className="text-xs uppercase tracking-wider font-bold text-text"
              >
                {editingId
                  ? 'Editar Treino (Expectativa e Execução)'
                  : 'Agendar Novo Treino'}
              </h2>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fechar formulário"
                className="text-lg text-text/60 hover:text-brand-strong rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveTraining} className="space-y-4 text-xs">
              <section className="space-y-3">
                <h3 className="text-[10px] text-text/70 uppercase font-bold block border-b border-app-border pb-1">
                  Informações Básicas
                </h3>

                <div>
                  <label htmlFor="calendar-training-title" className={labelClass}>
                    Título do Treino
                  </label>
                  <input
                    id="calendar-training-title"
                    type="text"
                    placeholder="Ex: Base Aeróbica Z2"
                    value={formData.title}
                    onChange={event => updateForm('title', event.target.value)}
                    className={fieldClass}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className={labelClass}>Data</span>
                    <DatePicker
                      value={formData.date}
                      onChange={value => updateForm('date', value)}
                      required
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="calendar-training-type" className={labelClass}>
                      Tipo de Treino
                    </label>
                    <input
                      id="calendar-training-type"
                      type="text"
                      placeholder="Ex: Corrida, Intervalado"
                      value={formData.type}
                      onChange={event => updateForm('type', event.target.value)}
                      className={fieldClass}
                      required
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-3 pt-2">
                <h3 className="text-[10px] text-text/70 uppercase font-bold block border-b border-app-border pb-1">
                  Expectativa (Planejado)
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="calendar-expected-distance" className={labelClass}>
                      Distância Prevista (km)
                    </label>
                    <input
                      id="calendar-expected-distance"
                      type="number"
                      step="0.1"
                      value={formData.expectedDistance}
                      onChange={event =>
                        updateForm('expectedDistance', Number(event.target.value))
                      }
                      className={fieldClass}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="calendar-expected-duration" className={labelClass}>
                      Duração Prevista (min)
                    </label>
                    <input
                      id="calendar-expected-duration"
                      type="number"
                      value={formData.expectedDuration}
                      onChange={event =>
                        updateForm('expectedDuration', Number(event.target.value))
                      }
                      className={fieldClass}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="calendar-training-description" className={labelClass}>
                    Instruções / Planejamento
                  </label>
                  <textarea
                    id="calendar-training-description"
                    placeholder="Instruções para o treino..."
                    value={formData.description || ''}
                    onChange={event =>
                      updateForm('description', event.target.value)
                    }
                    className={`${fieldClass} h-16 resize-none`}
                  />
                </div>
              </section>

              <section className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-border pb-2">
                  <h3 className="text-[10px] text-brand-strong uppercase font-bold">
                    Executado (Realizado)
                  </h3>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isCompleted}
                      onChange={event =>
                        updateForm('isCompleted', event.target.checked)
                      }
                      className="accent-[#D4245F] focus-visible:ring-2 focus-visible:ring-brand-strong"
                    />
                    <span className="text-[10px] uppercase font-bold text-text">
                      Marcar como Executado
                    </span>
                  </label>
                </div>

                {formData.isCompleted && (
                  <div className="space-y-3 bg-app-surface-soft p-3 rounded-xl border border-app-border">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="calendar-executed-distance" className={labelClass}>
                          Distância (km)
                        </label>
                        <input
                          id="calendar-executed-distance"
                          type="number"
                          step="0.1"
                          value={formData.executedDistance}
                          onChange={event =>
                            updateForm('executedDistance', Number(event.target.value))
                          }
                          className={fieldClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="calendar-executed-duration" className={labelClass}>
                          Duração (min)
                        </label>
                        <input
                          id="calendar-executed-duration"
                          type="number"
                          value={formData.executedDuration}
                          onChange={event =>
                            updateForm('executedDuration', Number(event.target.value))
                          }
                          className={fieldClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="calendar-average-heart-rate" className={labelClass}>
                          FC Média (bpm)
                        </label>
                        <input
                          id="calendar-average-heart-rate"
                          type="number"
                          value={formData.avgHeartRate}
                          onChange={event =>
                            updateForm('avgHeartRate', Number(event.target.value))
                          }
                          className={fieldClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="calendar-execution-notes" className={labelClass}>
                        Notas da Execução
                      </label>
                      <textarea
                        id="calendar-execution-notes"
                        placeholder="Como foi a sensação, clima, etc..."
                        value={formData.notes || ''}
                        onChange={event =>
                          updateForm('notes', event.target.value)
                        }
                        className={`${fieldClass} h-16 resize-none`}
                      />
                    </div>
                  </div>
                )}
              </section>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-app-border text-text uppercase font-semibold transition-colors hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-brand-strong text-white uppercase font-bold transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2"
                >
                  {editingId ? 'Salvar Alterações' : 'Salvar Treino'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}