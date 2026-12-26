export type Zone = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5';

export type StepKind = 'run' | 'recovery';

export type DistanceUnit = 'm' | 'km';

export type DurationUnit = 's' | 'min';

export type RecoveryMode = 'stand' | 'walk' | 'jog';

export type WorkoutNodeType = 'step' | 'group';

export interface WorkoutStep {
  id: string;
  nodeType?: 'step';
  kind: StepKind;
  repeatCount: number;
  distanceValue?: number;
  distanceUnit?: DistanceUnit;
  durationValue?: number;
  durationUnit?: DurationUnit;
  zone?: Zone;
  targetPace?: string;
  recoveryMode?: RecoveryMode;
  recoveryZone?: Zone;
  parentGroupId?: string | null;
}

export interface WorkoutGroup {
  id: string;
  nodeType: 'group';
  repeatCount: number;
  children: WorkoutNode[];
  parentGroupId?: string | null;
}

export type WorkoutNode = WorkoutStep | WorkoutGroup;

export interface PrescriptionIssue {
  segment: string;
  reason: string;
  index?: number;
}

export interface PrescriptionSummary {
  stepCount: number;
  blockCount: number;
  totalRepetitions: number;
  totalDistanceKm: number | null;
  totalDurationSeconds: number | null;
  effortDurationSeconds: number | null;
  recoveryDurationSeconds: number | null;
  z1DurationSeconds: number;
  z2DurationSeconds: number;
  z3DurationSeconds: number;
  z4DurationSeconds: number;
  z5DurationSeconds: number;
  hasMissingMeasurements: boolean;
}

export interface ParsedPrescriptionResult {
  nodes: WorkoutNode[];
  steps: WorkoutStep[];
  summary: PrescriptionSummary;
  errors: PrescriptionIssue[];
}

const VALID_ZONES = new Set<string>(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']);

function isValidZone(z?: string): z is Zone {
  return Boolean(z && VALID_ZONES.has(z.toUpperCase()));
}

function stepDurationToSeconds(step: WorkoutStep): number | null {
  if (typeof step.durationValue !== 'number' || Number.isNaN(step.durationValue) || step.durationValue <= 0) {
    return null;
  }
  const unit = step.durationUnit ?? 'min';
  return unit === 's' ? step.durationValue : step.durationValue * 60;
}

function stepDistanceToKm(step: WorkoutStep): number | null {
  if (typeof step.distanceValue !== 'number' || Number.isNaN(step.distanceValue) || step.distanceValue <= 0) {
    return null;
  }
  const unit = step.distanceUnit ?? 'km';
  return unit === 'm' ? step.distanceValue / 1000 : step.distanceValue;
}

export function flattenSteps(nodes: WorkoutNode[]): WorkoutStep[] {
  // Achata apenas para leitura linear mantendo os nós originais intactos
  const result: WorkoutStep[] = [];
  for (const node of nodes) {
    if (node.nodeType === 'group') {
      result.push(...flattenSteps(node.children));
    } else {
      result.push(node);
    }
  }
  return result;
}

export function formatStepToken(step: WorkoutStep): string {
  const parts: string[] = [];
  const hasDist = typeof step.distanceValue === 'number' && step.distanceValue > 0;
  const hasDur = typeof step.durationValue === 'number' && step.durationValue > 0;

  if (hasDist) {
    parts.push(`${step.distanceValue}${step.distanceUnit ?? 'm'}`);
  }
  if (hasDur) {
    const unit = step.durationUnit ?? 'min';
    parts.push(unit === 's' ? `${step.durationValue}"` : `${step.durationValue}'`);
  }

  if (step.kind === 'recovery') {
    parts.push('REC');
    if (step.recoveryMode === 'stand') {
      parts.push('parado');
    } else if (step.recoveryMode === 'walk') {
      if (isValidZone(step.recoveryZone)) parts.push(step.recoveryZone);
      parts.push('caminhando');
    } else if (step.recoveryMode === 'jog') {
      if (isValidZone(step.recoveryZone)) parts.push(step.recoveryZone);
      parts.push('trotando');
    } else if (isValidZone(step.recoveryZone)) {
      parts.push(step.recoveryZone);
    }
  } else {
    if (isValidZone(step.zone)) {
      parts.push(step.zone);
    }
    if (step.targetPace && step.targetPace.trim()) {
      parts.push(step.targetPace.trim());
    }
  }

  const base = parts.join(' ').trim();
  const reps = Math.max(1, Number(step.repeatCount) || 1);
  return reps > 1 ? `${reps} x (${base})` : base;
}

export function formatNodesToLanguage(nodes: WorkoutNode[]): string {
  // Serializa a árvore hierárquica preservando grupos e repetições
  return nodes
    .map((node) => {
      if (node.nodeType === 'group') {
        const inner = formatNodesToLanguage(node.children);
        const reps = Math.max(1, Number(node.repeatCount) || 1);
        return reps > 1 ? `${reps} x (${inner})` : `(${inner})`;
      }
      return formatStepToken(node);
    })
    .filter(Boolean)
    .join(' + ');
}

export function formatPrescription(steps: WorkoutStep[]): string {
  return steps.map(formatStepToken).filter(Boolean).join(' + ');
}

export function calculateSummaryFromNodes(nodes: WorkoutNode[]): PrescriptionSummary {
  const zSeconds: Record<Zone, number> = { Z1: 0, Z2: 0, Z3: 0, Z4: 0, Z5: 0 };
  let stepCount = 0;
  let blockCount = 0;
  let totalRepetitions = 0;
  let totalDistanceKm = 0;
  let totalDurationSeconds = 0;
  let effortDurationSeconds = 0;
  let recoveryDurationSeconds = 0;
  let hasMissingMeasurements = false;

  const walk = (list: WorkoutNode[], multiplier: number) => {
    for (const node of list) {
      if (node.nodeType === 'group') {
        blockCount += 1;
        const reps = Math.max(1, Number(node.repeatCount) || 1);
        totalRepetitions += reps;
        walk(node.children, multiplier * reps);
      } else {
        stepCount += 1;
        const stepReps = Math.max(1, Number(node.repeatCount) || 1);
        const effMult = multiplier * stepReps;
        totalRepetitions += stepReps;

        const durSec = stepDurationToSeconds(node);
        const distKm = stepDistanceToKm(node);

        if (durSec === null && distKm === null) {
          hasMissingMeasurements = true;
        }

        if (durSec !== null) {
          const scaledDur = durSec * effMult;
          totalDurationSeconds += scaledDur;
          if (node.kind === 'recovery') {
            recoveryDurationSeconds += scaledDur;
            if (node.recoveryMode !== 'stand' && isValidZone(node.recoveryZone)) {
              zSeconds[node.recoveryZone] += scaledDur;
            }
          } else {
            effortDurationSeconds += scaledDur;
            if (isValidZone(node.zone)) {
              zSeconds[node.zone] += scaledDur;
            }
          }
        }

        if (distKm !== null) {
          totalDistanceKm += distKm * effMult;
        }
      }
    }
  };

  walk(nodes, 1);

  return {
    stepCount,
    blockCount,
    totalRepetitions,
    totalDistanceKm: totalDistanceKm > 0 ? Number(totalDistanceKm.toFixed(3)) : null,
    totalDurationSeconds,
    effortDurationSeconds,
    recoveryDurationSeconds,
    z1DurationSeconds: zSeconds.Z1,
    z2DurationSeconds: zSeconds.Z2,
    z3DurationSeconds: zSeconds.Z3,
    z4DurationSeconds: zSeconds.Z4,
    z5DurationSeconds: zSeconds.Z5,
    hasMissingMeasurements,
  };
}

export function calculateSummary(steps: WorkoutStep[]): PrescriptionSummary {
  return calculateSummaryFromNodes(steps);
}

export function formatDurationCompact(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds === 0) return "0'";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins > 0 && secs > 0) return `${mins}'${secs}"`;
  if (mins > 0) return `${mins}'`;
  return `${secs}"`;
}