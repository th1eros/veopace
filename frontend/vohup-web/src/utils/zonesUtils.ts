
export type HeartRateZoneId = 'z1' | 'z2' | 'z3' | 'z4' | 'z5';

export type HeartRateZone = {
  id: HeartRateZoneId;
  label: string;
  name: string;
  description: string;
  intensity: string;
  min: number;
  max: number;
};

export type HeartRateZones = Record<HeartRateZoneId, HeartRateZone>;

export type HeartRateMethod = 'maxHr' | 'threshold';

export type HeartRateProfile = {
  maxHr?: number | null;
  anaerobicThresholdHr?: number | null;
  zoneMethod?: HeartRateMethod;
};

export type HeartRateZoneResult = {
  method: HeartRateMethod;
  referenceHeartRate: number;
  zones: HeartRateZones;
};

const ZONE_METADATA: Record<
  HeartRateZoneId,
  Omit<HeartRateZone, 'min' | 'max'>
> = {
  z1: {
    id: 'z1',
    label: 'Z1 // Recuperação',
    name: 'Recuperação',
    description: 'Esforço leve, recuperação ativa e adaptação aeróbica.',
    intensity: 'Muito baixa',
  },
  z2: {
    id: 'z2',
    label: 'Z2 // Base Aeróbica',
    name: 'Base aeróbica',
    description: 'Desenvolvimento da resistência e eficiência aeróbica.',
    intensity: 'Baixa',
  },
  z3: {
    id: 'z3',
    label: 'Z3 // Tempo',
    name: 'Tempo',
    description: 'Desenvolvimento da capacidade aeróbica em esforço moderado.',
    intensity: 'Moderada',
  },
  z4: {
    id: 'z4',
    label: 'Z4 // Limiar',
    name: 'Limiar',
    description: 'Esforço elevado próximo ao limiar fisiológico de referência.',
    intensity: 'Alta',
  },
  z5: {
    id: 'z5',
    label: 'Z5 // VO₂ Máximo',
    name: 'VO₂ máximo',
    description: 'Esforço muito elevado, utilizado em estímulos intervalados.',
    intensity: 'Muito alta',
  },
};

const createZone = (
  id: HeartRateZoneId,
  min: number,
  max: number
): HeartRateZone => ({
  ...ZONE_METADATA[id],
  min,
  max,
});

const validateHeartRate = (
  value: number | null | undefined,
  fieldName: string
): number => {
  if (
    value === null ||
    value === undefined ||
    !Number.isInteger(value) ||
    value <= 0 ||
    value > 300
  ) {
    throw new RangeError(`${fieldName} deve ser um valor inteiro válido.`);
  }

  return value;
};

const createZones = (
  ranges: Record<HeartRateZoneId, [number, number]>
): HeartRateZones => ({
  z1: createZone('z1', ...ranges.z1),
  z2: createZone('z2', ...ranges.z2),
  z3: createZone('z3', ...ranges.z3),
  z4: createZone('z4', ...ranges.z4),
  z5: createZone('z5', ...ranges.z5),
});

const calculateMaxHrZones = (maxHr: number): HeartRateZones => {
  const boundaries = [
    Math.round(maxHr * 0.60),
    Math.round(maxHr * 0.70),
    Math.round(maxHr * 0.80),
    Math.round(maxHr * 0.90),
  ];

  return createZones({
    z1: [Math.round(maxHr * 0.50), boundaries[0]],
    z2: [boundaries[0] + 1, boundaries[1]],
    z3: [boundaries[1] + 1, boundaries[2]],
    z4: [boundaries[2] + 1, boundaries[3]],
    z5: [boundaries[3] + 1, maxHr],
  });
};

const calculateThresholdZones = (threshold: number): HeartRateZones => {
  const boundaries = [
    Math.round(threshold * 0.80),
    Math.round(threshold * 0.89),
    threshold - 1,
    Math.round(threshold * 1.05),
  ];

  return createZones({
    z1: [Math.round(threshold * 0.65), boundaries[0]],
    z2: [boundaries[0] + 1, boundaries[1]],
    z3: [boundaries[1] + 1, boundaries[2]],
    z4: [threshold, boundaries[3]],
    z5: [boundaries[3] + 1, Math.round(threshold * 1.15)],
  });
};

export function calculateHeartRateZones(
  profile: HeartRateProfile
): HeartRateZoneResult {
  const method = profile.zoneMethod || 'maxHr';

  if (method === 'threshold') {
    const threshold = validateHeartRate(
      profile.anaerobicThresholdHr,
      'Limiar anaeróbico'
    );

    const maxHr = validateHeartRate(
      profile.maxHr,
      'Frequência cardíaca máxima'
    );

    if (threshold >= maxHr) {
      throw new RangeError(
        'O limiar anaeróbico deve ser inferior à frequência cardíaca máxima.'
      );
    }

    return {
      method,
      referenceHeartRate: threshold,
      zones: calculateThresholdZones(threshold),
    };
  }

  const maxHr = validateHeartRate(
    profile.maxHr,
    'Frequência cardíaca máxima'
  );

  return {
    method,
    referenceHeartRate: maxHr,
    zones: calculateMaxHrZones(maxHr),
  };
}
