import React, { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { WorkoutEditor } from './WorkoutEditor';
import { DatePicker } from './DatePicker';
import { calculateSummary, flattenSteps, formatNodesToLanguage, type WorkoutNode, type WorkoutStep } from '../types/workoutPrescription';
import type { UserProfile } from '../types/user';
import { parsePrescriptionLanguage } from '../utils/prescriptionParser';

const trainingTypes = [
  { id: 'easy', name: 'Leve', description: 'Construção da base aeróbica', pace: 'Ritmo suave e conversacional', load: 'Baixa / Aeróbica' },
  { id: 'recovery', name: 'Regenerativo', description: 'Recuperação ativa', pace: 'Solto e sem exigência cardíaca', load: 'Mínima / Regeneração' },
  { id: 'long', name: 'Longo', description: 'Resistência e duração', pace: 'Ritmo constante e controlado', load: 'Alta / Volume' },
  { id: 'interval', name: 'Intervalado (tiros)', description: 'Velocidade e intensidade', pace: 'Tiros curtos em alta rotação', load: 'Máxima / Anaeróbica' },
  { id: 'fartlek', name: 'Fartlek', description: 'Variação de ritmo', pace: 'Alternância livre de velocidade', load: 'Variável / Fartlek' },
  { id: 'tempo', name: 'Ritmo / Tempo Run', description: 'Resistência em ritmo forte', pace: 'Limiar anaeróbico constante', load: 'Alta / Limiar' },
  { id: 'progressive', name: 'Progressivo', description: 'Aceleração gradual', pace: 'Início leve, final forte', load: 'Média-Alta / Progressiva' },
  { id: 'hill', name: 'Subida', description: 'Força e potência', pace: 'Foco em elevação e força', load: 'Alta / Força' },
  { id: 'race_pace', name: 'Ritmo de prova', description: 'Preparação para competição', pace: 'Alvo específico de competição', load: 'Específica / Race' },
] as const;

type TrainingTypeId = (typeof trainingTypes)[number]['id'];

export interface InitialTrainingData {
  type?: string;
  name?: string;
  distance?: number;
  durationMinutes?: number;
  date?: string;
  prescriptionText?: string | null;
  prescriptionStructureJson?: string | null;
}

export interface TrainingFormSubmitData {
  date: string;
  type: TrainingTypeId;
  name: string;
  distance: number;
  durationMinutes: number;
  prescriptionText: string | null;
  prescriptionStructureJson: string | null;
}

const trainingSchema = z.object({
  date: z.string().min(1, 'Data obrigatória'),
  type: z.enum(
    ['easy', 'recovery', 'long', 'interval', 'fartlek', 'tempo', 'progressive', 'hill', 'race_pace'] as const,
    { error: 'Selecione a modalidade' },
  ),
  distance: z.coerce.number().positive('Distância deve ser maior que zero'),
  durationHours: z.coerce.number().min(0).max(24, 'Horas inválidas'),
  durationMinutes: z.coerce.number().min(0).max(59, 'Minutos inválidos'),
  durationSeconds: z.coerce.number().min(0).max(59, 'Segundos inválidos'),
}).refine(
  values => values.durationHours < 24 || (values.durationMinutes === 0 && values.durationSeconds === 0),
  { message: 'A duração máxima é de 24 horas', path: ['durationHours'] },
);

type TrainingFormInput = z.input<typeof trainingSchema>;
type TrainingFormValues = z.output<typeof trainingSchema>;

interface TrainingFormProps {
  onSubmit: (data: TrainingFormSubmitData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  hideDate?: boolean;
  defaultDate?: string;
  initialData?: InitialTrainingData;
  heartRateProfile?: UserProfile | null;
}

const DEFAULT_STEPS: WorkoutStep[] = [
  { id: 'step-default-1', kind: 'run', repeatCount: 1, durationValue: 10, durationUnit: 'min', zone: 'Z2' },
];

const inputClass = 'w-full rounded-xl border border-[var(--border)] bg-app-surface px-3 py-2 text-sm text-[var(--text)] outline-none transition-all duration-200 focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15';
const labelClass = 'block text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]';

function getLocalDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function resolveInitialTypeId(initial?: InitialTrainingData): TrainingTypeId | '' {
  const raw = String(initial?.type ?? initial?.name ?? '').trim().toLowerCase();
  if (!raw) return '';
  const direct = trainingTypes.find(training => training.id === raw || training.name.toLowerCase() === raw);
  if (direct) return direct.id;
  if (raw === 'tiro' || raw === 'tiros') return 'interval';
  if (raw.includes('regener')) return 'recovery';
  if (raw.includes('longo')) return 'long';
  if (raw.includes('interval')) return 'interval';
  if (raw.includes('fartlek')) return 'fartlek';
  if (raw.includes('tempo') || raw.includes('ritmo')) return 'tempo';
  if (raw.includes('progress')) return 'progressive';
  if (raw.includes('subida')) return 'hill';
  if (raw.includes('prova')) return 'race_pace';
  return 'easy';
}

function restoreWorkoutNodes(structureJson?: string | null, text?: string | null): WorkoutNode[] {
  if (structureJson) {
    try {
      const parsed: unknown = JSON.parse(structureJson);
      if (Array.isArray(parsed)) return parsed as WorkoutNode[];
    } catch {
      // Recupera a prescrição pelo texto quando o JSON estiver inválido.
    }
  }
  if (text?.trim()) {
    const parsed = parsePrescriptionLanguage(text);
    if (parsed.errors.length === 0) return parsed.nodes;
  }
  return [];
}

export const TrainingForm: React.FC<TrainingFormProps> = ({
  onSubmit, onCancel, isLoading = false, hideDate = false, defaultDate, initialData, heartRateProfile = null,
}) => {
  const todayIso = getLocalDate();
  const resolvedType = resolveInitialTypeId(initialData);
  const totalSecondsInitial = Math.max(0, Math.round(Number(initialData?.durationMinutes ?? 0) * 60));
  const initialNodes = useMemo(
    () => restoreWorkoutNodes(initialData?.prescriptionStructureJson, initialData?.prescriptionText),
    [initialData?.prescriptionStructureJson, initialData?.prescriptionText],
  );
  const initialLanguageText = initialData?.prescriptionText ?? formatNodesToLanguage(initialNodes);

  const [selectedType, setSelectedType] = useState<string>(resolvedType);
  const [steps, setSteps] = useState<WorkoutStep[]>(initialNodes.length ? flattenSteps(initialNodes) : DEFAULT_STEPS);
  const [prescriptionText, setPrescriptionText] = useState(initialLanguageText);
  const [prescriptionStructureJson, setPrescriptionStructureJson] = useState<string | null>(
    initialNodes.length ? JSON.stringify(initialNodes) : null,
  );
  const [hasSyntaxError, setHasSyntaxError] = useState(false);

  const {
    register, handleSubmit, reset, setValue, watch, control, formState: { errors },
  } = useForm<TrainingFormInput, unknown, TrainingFormValues>({
    resolver: zodResolver(trainingSchema),
    defaultValues: {
      date: initialData?.date?.slice(0, 10) || defaultDate || todayIso,
      type: resolvedType || undefined,
      distance: Number(initialData?.distance ?? 0) || 0,
      durationHours: Math.min(24, Math.floor(totalSecondsInitial / 3600)),
      durationMinutes: Math.floor((totalSecondsInitial % 3600) / 60),
      durationSeconds: totalSecondsInitial % 60,
    },
  });

  useEffect(() => {
    const nextType = resolveInitialTypeId(initialData);
    const totalSeconds = Math.max(0, Math.round(Number(initialData?.durationMinutes ?? 0) * 60));
    const nextText = initialData?.prescriptionText ?? formatNodesToLanguage(initialNodes);

    setSelectedType(nextType);
    setSteps(initialNodes.length ? flattenSteps(initialNodes) : DEFAULT_STEPS);
    setPrescriptionText(nextText);
    setPrescriptionStructureJson(initialNodes.length ? JSON.stringify(initialNodes) : null);
    setHasSyntaxError(false);

    reset({
      date: initialData?.date?.slice(0, 10) || defaultDate || todayIso,
      type: nextType || undefined,
      distance: Number(initialData?.distance ?? 0) || 0,
      durationHours: Math.min(24, Math.floor(totalSeconds / 3600)),
      durationMinutes: Math.floor((totalSeconds % 3600) / 60),
      durationSeconds: totalSeconds % 60,
    });
  }, [initialData, initialNodes, defaultDate, todayIso, reset]);

  const currentType = watch('type');
  const selectedTypeObj = trainingTypes.find(training => training.id === (currentType || selectedType));

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    max: number,
    fieldName: 'distance' | 'durationHours' | 'durationMinutes' | 'durationSeconds',
  ) => {
    const value = event.target.value.replace(/\D/g, '');
    const parsedValue = value === '' ? 0 : Math.min(max, Number.parseInt(value, 10));
    setValue(fieldName, parsedValue, { shouldValidate: true, shouldDirty: true });
  };

  const handleStepsChange = (nextSteps: WorkoutStep[], text: string, nodes: WorkoutNode[]) => {
    setSteps(nextSteps);
    setPrescriptionText(text);
    setPrescriptionStructureJson(nodes.length ? JSON.stringify(nodes) : null);

    const summary = calculateSummary(nextSteps);
    if (summary.totalDistanceKm !== null && summary.totalDistanceKm > 0) {
      setValue('distance', summary.totalDistanceKm, { shouldValidate: true, shouldDirty: true });
    }
    if (summary.totalDurationSeconds !== null && summary.totalDurationSeconds > 0) {
      const totalSeconds = Math.min(86400, Math.floor(summary.totalDurationSeconds));
      setValue('durationHours', Math.floor(totalSeconds / 3600), { shouldValidate: true, shouldDirty: true });
      setValue('durationMinutes', Math.floor((totalSeconds % 3600) / 60), { shouldValidate: true, shouldDirty: true });
      setValue('durationSeconds', totalSeconds % 60, { shouldValidate: true, shouldDirty: true });
    }
  };

  const handleFormSubmit = async (values: TrainingFormValues) => {
    if (hasSyntaxError) return;
    const totalMinutes = Number(values.durationHours || 0) * 60 + Number(values.durationMinutes || 0) + Number(values.durationSeconds || 0) / 60;
    const selected = trainingTypes.find(item => item.id === values.type);
    if (!selected) return;

    await onSubmit({
      date: hideDate ? defaultDate || todayIso : values.date,
      type: values.type,
      name: selected.name,
      distance: Number(values.distance),
      durationMinutes: totalMinutes,
      prescriptionText: prescriptionText.trim() ? prescriptionText : null,
      prescriptionStructureJson,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} aria-busy={isLoading} className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-[var(--border)] bg-app-surface p-4 text-[var(--text)] shadow-[0_12px_35px_rgba(212,36,95,0.10)] sm:p-5">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
        <div><h2 className="text-base font-semibold tracking-tight text-brand-strong">Registrar treino</h2></div>
        <img src="/brand/VPsimbolo.png" alt="Símbolo VOHUP" className="h-8 w-8 object-contain" />
      </div>

      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          {selectedTypeObj && (
            <button type="button" onClick={() => {
              setSelectedType('');
              setValue('type', '' as TrainingTypeId, { shouldValidate: true, shouldDirty: true });
            }} className="rounded-lg bg-app-surface-soft px-2 py-1 font-mono text-xs font-semibold text-brand-strong transition-colors hover:border-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/20" title="Trocar modalidade" aria-label="Trocar modalidade do treino">←</button>
          )}
          <span className={labelClass}>Modalidade do treino</span>
        </div>

        {selectedTypeObj ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] border-l-4 border-l-brand-strong bg-app-surface p-3 shadow-sm">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-brand-strong">{trainingTypes.findIndex(training => training.id === selectedTypeObj.id) + 1}</span>
                <span className="text-sm font-semibold">{selectedTypeObj.name}</span>
                <span className="rounded-full bg-app-surface-soft px-2 py-0.5 font-mono text-[9px] text-[var(--muted)]">{selectedTypeObj.load}</span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--muted)]">{selectedTypeObj.description} — <span className="font-mono text-[10px] text-brand-strong">{selectedTypeObj.pace}</span></p>
            </div>
          </div>
        ) : (
          <div className="grid max-h-[300px] grid-cols-1 gap-2 overflow-y-auto pr-1">
            {trainingTypes.map((item, index) => (
              <button key={item.id} type="button" onClick={() => {
                setSelectedType(item.id);
                setValue('type', item.id, { shouldValidate: true, shouldDirty: true });
              }} aria-pressed={currentType === item.id} className="group flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-app-surface p-3 text-left transition-all duration-200 hover:border-brand-strong hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/20">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-4 shrink-0 font-mono text-xs font-semibold text-[var(--muted)] group-hover:text-brand-strong">{index + 1}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold group-hover:text-brand-strong">{item.name}</span>
                      <span className="rounded-full bg-app-surface-soft px-2 py-0.5 font-mono text-[9px] text-[var(--muted)]">{item.load}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--muted)]">{item.description} • <span className="font-mono text-[10px]">{item.pace}</span></p>
                  </div>
                </div>
                <span className="font-mono text-xs text-brand-strong transition-transform duration-200 group-hover:translate-x-1">›</span>
              </button>
            ))}
          </div>
        )}
        {errors.type && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{errors.type.message}</p>}
      </section>

      {selectedType && (
        <section className="space-y-4 border-t border-[var(--border)] pt-4">
          <WorkoutEditor
            steps={steps}
            initialNodes={initialNodes}
            initialLanguageText={initialLanguageText}
            heartRateProfile={heartRateProfile}
            onChange={handleStepsChange}
            onValidationChange={setHasSyntaxError}
          />

          <div className="space-y-1.5">
            <label htmlFor="distance" className={labelClass}>Distância planejada (km)</label>
            <input id="distance" type="number" min="0" max="999" step="0.01" placeholder="0,00" aria-invalid={Boolean(errors.distance)} aria-describedby={errors.distance ? 'distance-error' : undefined} {...register('distance')} onChange={event => handleInputChange(event, 999, 'distance')} className={`${inputClass} font-mono`} />
            {errors.distance && <p id="distance-error" className="font-mono text-xs text-[var(--danger)]" role="alert">{errors.distance.message}</p>}
          </div>

          <div className="space-y-2">
            <span className={labelClass}>Tempo planejado</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['durationHours', 'Horas', 24], ['durationMinutes', 'Minutos', 59], ['durationSeconds', 'Segundos', 59],
              ] as const).map(([field, label, max]) => (
                <div key={field}>
                  <label htmlFor={field} className="mb-1 block font-mono text-[9px] uppercase text-[var(--muted)]">{label}</label>
                  <input id={field} type="number" min="0" max={max} step="1" aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? `${field}-error` : undefined} {...register(field)} onChange={event => handleInputChange(event, max, field)} className={`${inputClass} font-mono`} />
                  {errors[field] && <p id={`${field}-error`} className="font-mono text-[10px] text-[var(--danger)]" role="alert">{errors[field]?.message}</p>}
                </div>
              ))}
            </div>
          </div>

          {!hideDate && (
            <div className="space-y-1.5">
              <label htmlFor="date" className={labelClass}>Data do treino</label>
              <Controller name="date" control={control} render={({ field }) => (
                <DatePicker id="date" value={field.value || ''} onChange={field.onChange} max="2100-12-31" required className="w-full" />
              )} />
              {errors.date && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{errors.date.message}</p>}
            </div>
          )}
        </section>
      )}

      <div className="flex gap-2 border-t border-[var(--border)] pt-3">
        {onCancel && <button type="button" onClick={onCancel} disabled={isLoading} className="flex-1 rounded-xl border border-[var(--border)] bg-app-surface px-3 py-2.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] transition-all duration-200 hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/20 disabled:opacity-50">Cancelar</button>}
        <button type="submit" disabled={isLoading || !selectedType || hasSyntaxError} className="flex-1 rounded-xl bg-gradient-to-r from-brand to-brand-strong px-3 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white shadow-[0_5px_15px_rgba(212,36,95,0.20)] transition-all duration-200 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 disabled:cursor-not-allowed disabled:opacity-50">
          {isLoading ? 'Salvando...' : 'Salvar registro'}
        </button>
      </div>
    </form>
  );
};