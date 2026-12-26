import React, { useEffect, useMemo, useState } from 'react';
import {
  calculateSummaryFromNodes, flattenSteps, formatDurationCompact, formatNodesToLanguage, formatStepToken,
  type DistanceUnit, type DurationUnit, type RecoveryMode, type StepKind, type WorkoutGroup, type WorkoutNode, type WorkoutStep, type Zone,
} from '../types/workoutPrescription';
import type { HeartRateProfile, HeartRateZoneId } from '../utils/zonesUtils';
import { calculateHeartRateZones } from '../utils/zonesUtils';
import { parsePrescriptionLanguage } from '../utils/prescriptionParser';

interface WorkoutEditorProps {
  steps: WorkoutStep[];
  initialNodes?: WorkoutNode[];
  initialLanguageText?: string | null;
  heartRateProfile?: HeartRateProfile | null;
  onChange: (steps: WorkoutStep[], text: string, nodes: WorkoutNode[]) => void;
  onValidationChange?: (hasErrors: boolean) => void;
}

const ZONES: Zone[] = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];
const RECOVERY_MODES: Array<{ value: RecoveryMode; label: string }> = [
  { value: 'stand', label: 'Parado' }, { value: 'walk', label: 'Caminhando' }, { value: 'jog', label: 'Trotando' },
];

const fieldClass = 'min-w-0 rounded-lg border border-[#F7CAD6] bg-white px-2.5 py-1.5 text-xs text-[#1F1B24] outline-none transition-all duration-200 focus:border-[#F0447C] focus:ring-2 focus:ring-[#F0447C]/15';
const labelClass = 'mb-1 block text-[10px] text-[#6B6475]';

function createDefaultStep(parentGroupId: string | null = null): WorkoutStep {
  return {
    id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, nodeType: 'step',
    kind: 'run', repeatCount: 1, durationValue: 10, durationUnit: 'min', zone: 'Z2', parentGroupId,
  };
}

function createDefaultGroup(parentGroupId: string | null = null): WorkoutGroup {
  const groupId = `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: groupId, nodeType: 'group', repeatCount: 2, parentGroupId,
    children: [
      { id: `step-${Date.now()}-a`, nodeType: 'step', kind: 'run', repeatCount: 1, durationValue: 10, durationUnit: 'min', zone: 'Z2', parentGroupId: groupId },
      { id: `step-${Date.now()}-b`, nodeType: 'step', kind: 'recovery', repeatCount: 1, durationValue: 30, durationUnit: 's', recoveryMode: 'stand', parentGroupId: groupId },
    ],
  };
}

export const WorkoutEditor: React.FC<WorkoutEditorProps> = ({
  steps, initialNodes, initialLanguageText, heartRateProfile = null, onChange, onValidationChange,
}) => {
  const detailsContentId = React.useId();
  const [mode, setMode] = useState<'structured' | 'language'>('structured');
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);
  const [nodes, setNodes] = useState<WorkoutNode[]>(() => initialNodes ?? steps.map(s => ({ ...s, nodeType: 'step' })));
  const [languageText, setLanguageText] = useState(() => initialLanguageText ?? formatNodesToLanguage(initialNodes ?? steps));
  const [expandedStepIds, setExpandedStepIds] = useState<Record<string, boolean>>({});
  const [languageErrors, setLanguageErrors] = useState<Array<{ segment: string; reason: string }>>([]);

  const heartRateZones = useMemo(() => {
    if (!heartRateProfile) return null;

    try {
      return calculateHeartRateZones(heartRateProfile).zones;
    } catch {
      return null;
    }
  }, [heartRateProfile?.maxHr, heartRateProfile?.anaerobicThresholdHr, heartRateProfile?.zoneMethod]);

  const getZoneLabel = (zone: Zone): string => {
    const zoneId = zone.toLowerCase() as HeartRateZoneId;
    const range = heartRateZones?.[zoneId];

    if (!range) return zone;
    return `${zone} — ${Math.round(range.min)}–${Math.round(range.max)} bpm`;
  };

  useEffect(() => {
    const next = initialNodes ?? steps.map(s => ({ ...s, nodeType: 'step' as const }));
    setNodes(next);
    setLanguageText(initialLanguageText ?? formatNodesToLanguage(next));
    setLanguageErrors([]);
  }, [initialNodes, initialLanguageText]);

  useEffect(() => {
    const current = flattenSteps(nodes).map(s => `${s.id}:${formatStepToken(s)}`).join('|');
    const incoming = steps.map(s => `${s.id}:${formatStepToken(s)}`).join('|');
    if (current !== incoming) {
      const next = steps.map(s => ({ ...s, nodeType: 'step' as const }));
      setNodes(next);
      setLanguageText(formatNodesToLanguage(next));
    }
  }, [steps]);

  const summary = useMemo(() => calculateSummaryFromNodes(nodes), [nodes]);

  useEffect(() => {
    onValidationChange?.(languageErrors.length > 0);
  }, [languageErrors, onValidationChange]);

  const commitNodes = (next: WorkoutNode[], syncText = true) => {
    const text = syncText ? formatNodesToLanguage(next) : languageText;
    setNodes(next);
    if (syncText) setLanguageText(text);
    setLanguageErrors(parsePrescriptionLanguage(text).errors);
    onChange(flattenSteps(next), text, next);
  };

  const updateStepInTree = (list: WorkoutNode[], id: string, updater: (s: WorkoutStep) => WorkoutStep): WorkoutNode[] =>
    list.map(n => n.nodeType === 'group'
      ? { ...n, children: updateStepInTree(n.children, id, updater) }
      : n.id === id ? updater(n) : n);

  const removeNodeInTree = (list: WorkoutNode[], id: string): WorkoutNode[] =>
    list.filter(n => n.id !== id).map(n =>
      n.nodeType === 'group' ? { ...n, children: removeNodeInTree(n.children, id) } : n);

  const updateGroupRepeat = (list: WorkoutNode[], id: string, reps: number): WorkoutNode[] =>
    list.map(n => n.nodeType === 'group'
      ? { ...n, repeatCount: n.id === id ? Math.max(1, reps) : n.repeatCount, children: updateGroupRepeat(n.children, id, reps) }
      : n);

  const handleKindChange = (id: string, kind: StepKind) => {
    commitNodes(updateStepInTree(nodes, id, s => kind === 'recovery'
      ? { ...s, kind, zone: undefined, targetPace: undefined, recoveryMode: s.recoveryMode ?? 'stand', recoveryZone: s.recoveryMode === 'stand' ? undefined : s.recoveryZone }
      : { ...s, kind: 'run', recoveryMode: undefined, recoveryZone: undefined, zone: s.zone ?? 'Z2' }));
  };

  const handleLanguageChange = (value: string) => {
    setLanguageText(value);
    const parsed = parsePrescriptionLanguage(value);
    setLanguageErrors(parsed.errors);

    if (!value.trim()) {
      setNodes([]);
      onChange([], value, []);
    } else if (parsed.errors.length === 0) {
      setNodes(parsed.nodes);
      onChange(parsed.steps, value, parsed.nodes);
    } else {
      onChange(flattenSteps(nodes), value, nodes);
    }
  };

  const renderStepCard = (step: WorkoutStep, index: number, nested = false) => {
    const expanded = Boolean(expandedStepIds[step.id]);
    const recovery = step.kind === 'recovery';

    return (
      <div key={step.id} className={`space-y-2.5 rounded-xl border p-3 transition-all duration-200 ${recovery ? 'border-amber-200 bg-[#FFFBF2]' : 'border-[#F7CAD6] bg-white'} ${nested ? 'ml-2 border-l-2 border-l-[#F0447C]' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-semibold text-[#D4245F]">#{index + 1}</span>
            <select value={step.kind} onChange={e => handleKindChange(step.id, e.target.value as StepKind)} className={fieldClass}>
              <option value="run">Esforço</option><option value="recovery">Recuperação</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-[10px] text-[#6B6475]">
              Rep.
              <input type="number" min={1} max={99} value={step.repeatCount} onChange={e => commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, repeatCount: Math.max(1, Number(e.target.value) || 1) })))} className={`${fieldClass} w-12`} />
            </label>
            <button type="button" onClick={() => setExpandedStepIds(prev => ({ ...prev, [step.id]: !prev[step.id] }))} className="px-1 text-[10px] text-[#6B6475] transition-colors hover:text-[#D4245F]">{expanded ? 'Menos' : 'Mais'}</button>
            <button type="button" onClick={() => commitNodes(removeNodeInTree(nodes, step.id))} className="px-1 text-sm text-[#9A9098] transition-colors hover:text-[#D4245F]" title="Remover">×</button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Distância</label>
            <div className="flex overflow-hidden rounded-lg border border-[#F7CAD6] bg-white">
              <input type="number" min={0} step="any" value={step.distanceValue ?? ''} onChange={e => {
                const val = e.target.value === '' ? undefined : Number(e.target.value);
                commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, distanceValue: val, distanceUnit: s.distanceUnit ?? 'm' })));
              }} placeholder="—" className="w-full min-w-0 bg-transparent px-2.5 py-1.5 text-xs outline-none" />
              <select value={step.distanceUnit ?? 'm'} onChange={e => commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, distanceUnit: e.target.value as DistanceUnit })))} className="border-l border-[#F7CAD6] bg-[#FFF5F7] px-2 text-xs outline-none">
                <option value="m">m</option><option value="km">km</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Duração</label>
            <div className="flex overflow-hidden rounded-lg border border-[#F7CAD6] bg-white">
              <input type="number" min={0} step="any" value={step.durationValue ?? ''} onChange={e => {
                const val = e.target.value === '' ? undefined : Number(e.target.value);
                commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, durationValue: val, durationUnit: s.durationUnit ?? 'min' })));
              }} placeholder="—" className="w-full min-w-0 bg-transparent px-2.5 py-1.5 text-xs outline-none" />
              <select value={step.durationUnit ?? 'min'} onChange={e => commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, durationUnit: e.target.value as DurationUnit })))} className="border-l border-[#F7CAD6] bg-[#FFF5F7] px-2 text-xs outline-none">
                <option value="min">min</option><option value="s">seg</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>{recovery ? 'Modo' : 'Zona'}</label>
            {recovery ? (
              <select value={step.recoveryMode ?? 'stand'} onChange={e => {
                const modeVal = e.target.value as RecoveryMode;
                commitNodes(updateStepInTree(nodes, step.id, s => ({
                  ...s, kind: 'recovery', zone: undefined, recoveryMode: modeVal,
                  recoveryZone: modeVal === 'stand' ? undefined : s.recoveryZone,
                })));
              }} className={`${fieldClass} w-full`}>
                {RECOVERY_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            ) : (
              <select value={step.zone ?? ''} onChange={e => commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, zone: (e.target.value || undefined) as Zone | undefined })))} className={`${fieldClass} w-full`}>
                <option value="">Sem zona</option>
                {ZONES.map(z => <option key={z} value={z}>{getZoneLabel(z)}</option>)}
              </select>
            )}
          </div>
        </div>

        {expanded && (
          <div className="grid grid-cols-1 gap-2 border-t border-[#F7CAD6] pt-2.5 transition-all duration-200 sm:grid-cols-2">
            {recovery && step.recoveryMode !== 'stand' ? (
              <div>
                <label className={labelClass}>Zona da recuperação</label>
                <select value={step.recoveryZone ?? ''} onChange={e => commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, recoveryZone: (e.target.value || undefined) as Zone | undefined })))} className={`${fieldClass} w-full`}>
                  <option value="">Sem zona</option>
                  {ZONES.map(z => <option key={z} value={z}>{getZoneLabel(z)}</option>)}
                </select>
              </div>
            ) : !recovery ? (
              <div>
                <label className={labelClass}>Ritmo-alvo</label>
                <input type="text" value={step.targetPace ?? ''} onChange={e => commitNodes(updateStepInTree(nodes, step.id, s => ({ ...s, targetPace: e.target.value })))} placeholder="4:30/km" className={`${fieldClass} w-full`} />
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  };

  const renderNode = (node: WorkoutNode, index: number) => {
    if (node.nodeType !== 'group') return renderStepCard(node, index);

    return (
      <div key={node.id} className="space-y-2 rounded-xl border border-[#F7CAD6] bg-[#FFF5F7] p-3">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs font-medium text-[#1F1B24]">
            Bloco
            <input type="number" min={1} max={99} value={node.repeatCount} onChange={e => commitNodes(updateGroupRepeat(nodes, node.id, Number(e.target.value) || 1))} className={`${fieldClass} w-12`} />
            x
          </label>
          <button type="button" onClick={() => commitNodes(removeNodeInTree(nodes, node.id))} className="text-[10px] text-[#9A9098] transition-colors hover:text-[#D4245F]">Remover</button>
        </div>
        <div className="space-y-2">
          {node.children.map((child, i) => renderNode(child, i))}
        </div>
        <button type="button" onClick={() => commitNodes(nodes.map(n => n.id === node.id && n.nodeType === 'group' ? { ...n, children: [...n.children, createDefaultStep(node.id)] } : n))} className="w-full rounded-lg border border-dashed border-[#E8A6B9] bg-white py-1.5 text-[10px] text-[#D4245F] transition-colors hover:bg-[#FDE4EA]">
          + Etapa no bloco
        </button>
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-[#F7CAD6] bg-white p-3 shadow-sm transition-all duration-200 sm:p-4">
      <button type="button" onClick={() => setIsDetailsExpanded(v => !v)} aria-expanded={isDetailsExpanded} aria-controls={detailsContentId} className="flex w-full items-center justify-between gap-2 text-left">
        <span className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#1F1B24]">Detalhes</span>
          <span className="text-[9px] uppercase tracking-wider text-[#6B6475]">Opcional</span>
        </span>
        <span className="flex items-center gap-2 text-[10px] text-[#6B6475]">
          {isDetailsExpanded ? 'Recolher' : 'Adicionar detalhes'}
          <span className={`transition-transform duration-200 ${isDetailsExpanded ? 'rotate-180' : ''}`}>⌄</span>
        </span>
      </button>

      {isDetailsExpanded && (
        <div id={detailsContentId} className="mt-3 space-y-3 border-t border-[#F7CAD6] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#1F1B24]">Formato da prescrição</span>
            <div className="inline-flex rounded-lg bg-[#FDE4EA] p-0.5 text-[10px]">
              <button type="button" onClick={() => { setLanguageText(formatNodesToLanguage(nodes)); setMode('structured'); }} className={`rounded-md px-2.5 py-1 transition-all duration-200 ${mode === 'structured' ? 'bg-white font-semibold text-[#D4245F] shadow-sm' : 'text-[#6B6475]'}`}>Estruturado</button>
              <button type="button" onClick={() => { setLanguageText(formatNodesToLanguage(nodes)); setMode('language'); }} className={`rounded-md px-2.5 py-1 transition-all duration-200 ${mode === 'language' ? 'bg-white font-semibold text-[#D4245F] shadow-sm' : 'text-[#6B6475]'}`}>Linguagem</button>
            </div>
          </div>

          {mode === 'structured' ? (
            <div className="space-y-2">
              {!nodes.length && <p className="rounded-lg border border-dashed border-[#F7CAD6] bg-[#FFF5F7] px-3 py-4 text-center text-[11px] text-[#6B6475]">Nenhuma prescrição adicionada. Você pode deixar esta seção vazia ou adicionar etapas e blocos.</p>}
              {nodes.map(renderNode)}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button type="button" onClick={() => commitNodes([...nodes, createDefaultStep(null)])} className="rounded-lg border border-dashed border-[#E8A6B9] bg-white py-2 text-[10px] text-[#D4245F] transition-colors hover:bg-[#FFF5F7]">+ Etapa</button>
                <button type="button" onClick={() => commitNodes([...nodes, createDefaultGroup(null)])} className="rounded-lg border border-dashed border-[#E8A6B9] bg-white py-2 text-[10px] text-[#D4245F] transition-colors hover:bg-[#FFF5F7]">+ Bloco</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea rows={3} value={languageText} onChange={e => handleLanguageChange(e.target.value)} placeholder={`2 x (10' Z2 + 30" Z5 + 30" REC parado) + 10' Z2`} className="w-full rounded-lg border border-[#F7CAD6] bg-white p-2.5 font-mono text-xs text-[#1F1B24] outline-none transition-all duration-200 focus:border-[#F0447C] focus:ring-2 focus:ring-[#F0447C]/15" />
              {languageErrors.length > 0 && (
                <div className="space-y-1 rounded-lg border border-[#F3B8B8] bg-[#FFF1F1] p-2 text-[10px] text-[#D93B3B]">
                  {languageErrors.map((err, i) => <div key={i}><span className="font-mono font-semibold">[{err.segment || 'erro'}]</span> {err.reason}</div>)}
                </div>
              )}
            </div>
          )}

          {nodes.length > 0 && (
            <div className="space-y-2 border-t border-[#F7CAD6] pt-3 text-[10px]">
              <div className="font-mono text-[#1F1B24]">{formatNodesToLanguage(nodes) || '—'}</div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[#6B6475]">
                <span>Blocos: {summary.blockCount}</span><span>Etapas: {summary.stepCount}</span>
                <span>Distância: {summary.totalDistanceKm !== null ? `${summary.totalDistanceKm} km` : '—'}</span>
                <span>Total: {formatDurationCompact(summary.totalDurationSeconds)}</span>
                <span>Esforço: {formatDurationCompact(summary.effortDurationSeconds)}</span>
                <span>Recuperação: {formatDurationCompact(summary.recoveryDurationSeconds)}</span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] text-[#6B6475]">
                <span>Z1 {formatDurationCompact(summary.z1DurationSeconds)}</span><span>Z2 {formatDurationCompact(summary.z2DurationSeconds)}</span>
                <span>Z3 {formatDurationCompact(summary.z3DurationSeconds)}</span><span>Z4 {formatDurationCompact(summary.z4DurationSeconds)}</span>
                <span>Z5 {formatDurationCompact(summary.z5DurationSeconds)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};