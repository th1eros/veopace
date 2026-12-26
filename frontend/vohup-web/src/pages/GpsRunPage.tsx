import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { workoutService, type GpsCoordinate } from '../services/workoutService';

interface RouteState {
  workout: {
    id: string;
    name: string;
    plannedDistanceKm: number;
    prescriptionStructureJson?: string | null;
  };
}

type Status = 'idle' | 'running' | 'paused' | 'saving' | 'saved';
type DistanceCountingMode = 'all' | 'runStepsOnly';
type StepAdvanceMode = 'any' | 'all';

interface ExecutionStep {
  id: string;
  kind: 'run' | 'recovery';
  distanceKm: number | null;
  durationSeconds: number | null;
}

const MAX_POINTS = 5000;
const MAX_ACCURACY = 50;
const MAX_SPEED = 12;
const MIN_SPEED = 0.8;
const MIN_DISTANCE = 3;
const MAX_DISTANCE_THRESHOLD = 8;
const MAX_PRESCRIPTION_LENGTH = 100000;
const MAX_EXPANDED_STEPS = 500;
const MAX_REPEAT_COUNT = 100;
const MAX_GROUP_DEPTH = 10;

const distanceBetween = (a: GpsCoordinate, b: GpsCoordinate) => {
  const rad = (value: number) => value * Math.PI / 180;
  const lat = rad(b.latitude - a.latitude);
  const lon = rad(b.longitude - a.longitude);
  const x = Math.sin(lat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
    Math.sin(lon / 2) ** 2;
  return 12742000 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};

const formatTime = (seconds: number) =>
  [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');

const formatPace = (km: number, seconds: number) => {
  if (km <= 0 || seconds <= 0) return '--:--';
  const pace = Math.round(seconds / km);
  return `${String(Math.floor(pace / 60)).padStart(2, '0')}:${String(pace % 60).padStart(2, '0')}`;
};

const positiveRepeatCount = (value: unknown): number => {
  if (value === undefined || value === null) return 1;
  if (!Number.isInteger(value) || Number(value) < 1 || Number(value) > MAX_REPEAT_COUNT) {
    throw new Error('Repetição inválida na prescrição.');
  }
  return Number(value);
};

const parseStepDistance = (node: Record<string, unknown>): number | null => {
  const value = node.distanceValue;

  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error('Distância inválida na prescrição.');
  }

  const unit = node.distanceUnit ?? 'km';

  if (unit === 'm') return value / 1000;
  if (unit === 'km') return value;

  throw new Error('Unidade de distância inválida na prescrição.');
};

const parseStepDuration = (node: Record<string, unknown>): number | null => {
  const value = node.durationValue;

  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error('Duração inválida na prescrição.');
  }

  const unit = node.durationUnit ?? 'min';

  if (unit === 's') return value;
  if (unit === 'min') return value * 60;

  throw new Error('Unidade de duração inválida na prescrição.');
};

const expandPrescription = (json: string | null | undefined): ExecutionStep[] => {
  if (!json) return [];
  if (json.length > MAX_PRESCRIPTION_LENGTH) {
    throw new Error('A prescrição excede o limite permitido.');
  }

  const parsed: unknown = JSON.parse(json);

  if (!Array.isArray(parsed)) {
    throw new Error('Formato de prescrição inválido.');
  }

  const result: ExecutionStep[] = [];

  const expandNodes = (nodes: unknown[], depth: number): void => {
    if (depth > MAX_GROUP_DEPTH) {
      throw new Error('Profundidade máxima de grupos excedida.');
    }

    for (const rawNode of nodes) {
      if (!rawNode || typeof rawNode !== 'object' || Array.isArray(rawNode)) {
        throw new Error('Etapa inválida na prescrição.');
      }

      const node = rawNode as Record<string, unknown>;
      const repetitions = positiveRepeatCount(node.repeatCount);

      if (node.nodeType === 'group') {
        if (!Array.isArray(node.children)) {
          throw new Error('Grupo sem etapas válidas.');
        }

        for (let repetition = 0; repetition < repetitions; repetition++) {
          expandNodes(node.children, depth + 1);
        }

        continue;
      }

      if (node.kind !== 'run' && node.kind !== 'recovery') {
        throw new Error('Tipo de etapa inválido na prescrição.');
      }

      const distanceKm = parseStepDistance(node);
      const durationSeconds = parseStepDuration(node);

      for (let repetition = 0; repetition < repetitions; repetition++) {
        if (result.length >= MAX_EXPANDED_STEPS) {
          throw new Error('A prescrição excede o limite de etapas.');
        }

        result.push({
          id: `${String(node.id ?? result.length)}-${repetition}`,
          kind: node.kind,
          distanceKm,
          durationSeconds
        });
      }
    }
  };

  expandNodes(parsed, 0);
  return result;
};

export const GpsRunPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const workout = (location.state as RouteState | null)?.workout;

  const mapElement = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const line = useRef<L.Polyline | null>(null);
  const watch = useRef<number | null>(null);
  const points = useRef<GpsCoordinate[]>([]);
  const startedAt = useRef<number | null>(null);
  const elapsedBeforePause = useRef(0);
  const lastTimestamp = useRef(0);
  const stageIndexRef = useRef(0);
  const stageDistanceRef = useRef(0);
  const stageElapsedBeforePause = useRef(0);
  const stageStartedAt = useRef<number | null>(null);

  const [status, setStatus] = useState<Status>('idle');
  const [coordinates, setCoordinates] = useState<GpsCoordinate[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [stageElapsed, setStageElapsed] = useState(0);
  const [stageDistance, setStageDistance] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [prescriptionError, setPrescriptionError] = useState('');
  const [distanceCountingMode, setDistanceCountingMode] = useState<DistanceCountingMode>('all');
  const [stepAdvanceMode, setStepAdvanceMode] = useState<StepAdvanceMode>('any');

  const prescription = useMemo(() => {
    try {
      return expandPrescription(workout?.prescriptionStructureJson);
    } catch (exception) {
      setPrescriptionError(
        exception instanceof Error ? exception.message : 'Não foi possível interpretar a prescrição.'
      );
      return [];
    }
  }, [workout?.prescriptionStructureJson]);

  const activeStep = prescription[stageIndex] ?? null;
  const hasPrescription = prescription.length > 0;
  const prescriptionFinished = hasPrescription && stageIndex >= prescription.length;

  const stopGps = useCallback(() => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
  }, []);

  const advanceStage = useCallback(() => {
    if (!hasPrescription || stageIndexRef.current >= prescription.length) return;

    const nextIndex = stageIndexRef.current + 1;

    stageIndexRef.current = nextIndex;
    stageDistanceRef.current = 0;
    stageElapsedBeforePause.current = 0;
    stageStartedAt.current = startedAt.current !== null ? Date.now() : null;

    setStageIndex(nextIndex);
    setStageDistance(0);
    setStageElapsed(0);
  }, [hasPrescription, prescription.length]);

  const evaluateStageProgress = useCallback(() => {
    if (!hasPrescription) return;

    const step = prescription[stageIndexRef.current];
    if (!step) return;

    const hasDistance = step.distanceKm !== null;
    const hasDuration = step.durationSeconds !== null;

    if (!hasDistance && !hasDuration) return;

    const distanceReached = hasDistance &&
      stageDistanceRef.current >= (step.distanceKm ?? Infinity);

    const currentStageElapsed = stageElapsedBeforePause.current +
      (stageStartedAt.current !== null ? Date.now() - stageStartedAt.current : 0);

    const durationReached = hasDuration &&
      currentStageElapsed / 1000 >= (step.durationSeconds ?? Infinity);

    let shouldAdvance = false;

    if (hasDistance && hasDuration) {
      shouldAdvance = stepAdvanceMode === 'any'
        ? Boolean(distanceReached || durationReached)
        : Boolean(distanceReached && durationReached);
    } else {
      shouldAdvance = Boolean(distanceReached || durationReached);
    }

    if (shouldAdvance) advanceStage();
  }, [advanceStage, hasPrescription, prescription, stepAdvanceMode]);

  const pause = useCallback(() => {
    stopGps();

    if (startedAt.current !== null) {
      elapsedBeforePause.current += Date.now() - startedAt.current;
      startedAt.current = null;
    }

    if (stageStartedAt.current !== null) {
      stageElapsedBeforePause.current += Date.now() - stageStartedAt.current;
      stageStartedAt.current = null;
    }

    setStatus('paused');
  }, [stopGps]);

  const onPosition = useCallback((position: GeolocationPosition) => {
    const { latitude, longitude, accuracy: gpsAccuracy } = position.coords;

    setAccuracy(gpsAccuracy);

    if (
      !Number.isFinite(gpsAccuracy) ||
      gpsAccuracy <= 0 ||
      gpsAccuracy > MAX_ACCURACY ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) return;

    const timestamp = Math.max(position.timestamp, lastTimestamp.current + 1);
    const currentStep = prescription[stageIndexRef.current] ?? null;
    let countsTowardDistance = currentStep?.kind === 'run';

    const point: GpsCoordinate = {
      latitude,
      longitude,
      accuracyMeters: gpsAccuracy,
      recordedAtUtc: new Date(timestamp).toISOString(),
      countsTowardDistance: false
    };

    const previous = points.current;

    if (previous.length >= MAX_POINTS) {
      pause();
      setError('Limite de pontos GPS atingido. Finalize a corrida.');
      return;
    }

    if (previous.length) {
      const last = previous[previous.length - 1];
      const segment = distanceBetween(last, point);
      const time = timestamp - new Date(last.recordedAtUtc).getTime();

      if (time <= 0) return;

      const elapsedSeconds = time / 1000;
      const speed = segment / elapsedSeconds;

      const accuracyThreshold = Math.min(
        MAX_DISTANCE_THRESHOLD,
        Math.max(
          MIN_DISTANCE,
          ((last.accuracyMeters ?? MAX_ACCURACY) + gpsAccuracy) * 0.35
        )
      );

      if (
        segment < accuracyThreshold ||
        speed < MIN_SPEED ||
        speed > MAX_SPEED
      ) return;

      countsTowardDistance = currentStep?.kind === 'run' || !hasPrescription;

      stageDistanceRef.current += segment / 1000;
      setStageDistance(stageDistanceRef.current);

      if (distanceCountingMode === 'all' || countsTowardDistance) {
        setDistanceKm(value => value + segment / 1000);
      }

      point.countsTowardDistance = countsTowardDistance;
      evaluateStageProgress();
    }

    lastTimestamp.current = timestamp;
    points.current = [...previous, point];
    setCoordinates(points.current);
  }, [
    distanceCountingMode,
    evaluateStageProgress,
    hasPrescription,
    pause,
    prescription
  ]);

  const start = useCallback(() => {
    if (!navigator.geolocation) {
      setError('GPS não disponível neste navegador.');
      return;
    }

    setError('');
    startedAt.current = Date.now();

    if (hasPrescription && stageStartedAt.current === null &&
      stageIndexRef.current < prescription.length) {
      stageStartedAt.current = Date.now();
    }

    stopGps();

    watch.current = navigator.geolocation.watchPosition(
      onPosition,
      gpsError => {
        pause();
        setError(gpsError.code === 1
          ? 'Permissão de localização negada.'
          : 'Falha ao obter localização GPS. Tente novamente.');
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000
      }
    );

    setStatus('running');
  }, [hasPrescription, onPosition, pause, prescription.length, stopGps]);

  const finish = async () => {
    if (!workout || status === 'saving') return;

    pause();

    const seconds = Math.floor(elapsedBeforePause.current / 1000);
    const km = distanceKm;

    if (points.current.length < 2 || km <= 0 || seconds <= 0) {
      setError('São necessários dois pontos GPS válidos, distância contabilizada maior que zero e tempo de corrida maior que zero.');
      return;
    }

    setStatus('saving');
    setError('');

    try {
      await workoutService.createExecution(workout.id, {
        executedDistanceKm: Number(km.toFixed(3)),
        executedDuration: formatTime(seconds),
        executedPace: formatPace(km, seconds),
        avgHeartRate: null,
        executionNotes: 'Execução registrada por GPS.',
        isCooperTest: false,
        gpsCoordinates: points.current,
        distanceCountingMode,
        stepAdvanceMode
      });

      setStatus('saved');
    } catch {
      setStatus('paused');
      setError('Falha ao salvar. Os pontos permanecem nesta tela. Tente novamente.');
    }
  };

  useEffect(() => {
    if (!mapElement.current || map.current) return;

    const instance = L.map(mapElement.current, { zoomControl: false })
      .setView([-14.235, -51.9253], 4);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(instance);

    L.control.zoom({ position: 'bottomright' }).addTo(instance);

    line.current = L.polyline([], {
      color: '#b65c83',
      weight: 5
    }).addTo(instance);

    map.current = instance;

    return () => {
      instance.remove();
      map.current = null;
      line.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || !line.current || !coordinates.length) return;

    const route = coordinates.map(
      point => [point.latitude, point.longitude] as L.LatLngTuple
    );

    line.current.setLatLngs(route);
    map.current.setView(route[route.length - 1], 17);
  }, [coordinates]);

  useEffect(() => {
    if (status !== 'running') return;

    const timer = window.setInterval(() => {
      const totalElapsed = elapsedBeforePause.current +
        (startedAt.current ? Date.now() - startedAt.current : 0);

      const currentStageElapsed = stageElapsedBeforePause.current +
        (stageStartedAt.current ? Date.now() - stageStartedAt.current : 0);

      setElapsed(Math.floor(totalElapsed / 1000));
      setStageElapsed(Math.floor(currentStageElapsed / 1000));
      evaluateStageProgress();
    }, 1000);

    return () => window.clearInterval(timer);
  }, [evaluateStageProgress, status]);

  useEffect(() => () => {
    stopGps();
    startedAt.current = null;
    stageStartedAt.current = null;
  }, [stopGps]);

  if (!workout) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border bg-white p-6 text-center space-y-4">
        <h1 className="text-xl font-semibold">Nenhum treino selecionado</h1>
        <button onClick={() => navigate('/workouts')} className="btn-primary w-full">
          Voltar aos treinos
        </button>
      </section>
    );
  }

  return (
    <main className="mx-auto max-w-xl space-y-4 pb-6">
      <header className="flex justify-between items-center">
        <button
          onClick={() => navigate('/workouts')}
          disabled={status === 'running' || status === 'saving'}
          className="btn-secondary"
        >
          Voltar
        </button>
        <span className="technical-label">CORRIDA GPS</span>
      </header>

      <section className="surface p-5 space-y-1">
        <p className="technical-label">TREINO SELECIONADO</p>
        <h1 className="text-xl font-semibold">{workout.name}</h1>
        <p className="text-sm">Meta: {workout.plannedDistanceKm.toFixed(2)} km</p>
      </section>

      {status === 'idle' && (
        <section className="surface p-4 space-y-4">
          <div>
            <label htmlFor="distance-counting-mode" className="mb-2 block text-sm font-semibold">
              Contagem da distância
            </label>
            <select
              id="distance-counting-mode"
              value={distanceCountingMode}
              onChange={event => setDistanceCountingMode(event.target.value as DistanceCountingMode)}
              className="min-h-11 w-full rounded-xl border border-app-border bg-app-surface px-3 text-sm"
            >
              <option value="all">Contar todo o percurso, inclusive recuperação</option>
              <option value="runStepsOnly">Contar somente etapas de corrida</option>
            </select>
          </div>

          <div>
            <label htmlFor="step-advance-mode" className="mb-2 block text-sm font-semibold">
              Avanço das etapas com distância e duração
            </label>
            <select
              id="step-advance-mode"
              value={stepAdvanceMode}
              onChange={event => setStepAdvanceMode(event.target.value as StepAdvanceMode)}
              className="min-h-11 w-full rounded-xl border border-app-border bg-app-surface px-3 text-sm"
            >
              <option value="any">Avançar quando qualquer meta for atingida (OU)</option>
              <option value="all">Avançar somente quando ambas forem atingidas (E)</option>
            </select>
          </div>
        </section>
      )}

      {prescriptionError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {prescriptionError} A corrida poderá ser registrada sem execução automática da prescrição.
        </p>
      )}

      {hasPrescription && (
        <section className="surface space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Execução da prescrição</h2>
            <span className="text-xs text-text-muted">
              {prescriptionFinished
                ? 'Prescrição concluída'
                : `Etapa ${stageIndex + 1} de ${prescription.length}`}
            </span>
          </div>

          {activeStep ? (
            <>
              <div className="rounded-xl bg-app-surface-soft p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {activeStep.kind === 'run' ? 'Corrida' : 'Recuperação'}
                </p>
                <p className="mt-2 text-lg font-semibold">
                  {activeStep.distanceKm !== null
                    ? `${activeStep.distanceKm} km`
                    : ''}
                  {activeStep.distanceKm !== null && activeStep.durationSeconds !== null
                    ? ' ou '
                    : ''}
                  {activeStep.durationSeconds !== null
                    ? formatTime(Math.round(activeStep.durationSeconds))
                    : ''}
                  {activeStep.distanceKm === null && activeStep.durationSeconds === null
                    ? 'Avanço manual'
                    : ''}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-text-muted">Distância da etapa</p>
                    <p className="font-mono font-semibold">{stageDistance.toFixed(3)} km</p>
                  </div>
                  <div>
                    <p className="text-xs text-text-muted">Tempo da etapa</p>
                    <p className="font-mono font-semibold">{formatTime(stageElapsed)}</p>
                  </div>
                </div>
              </div>

              {activeStep.distanceKm === null && activeStep.durationSeconds === null && (
                <button
                  type="button"
                  onClick={advanceStage}
                  disabled={status === 'saving' || status === 'saved'}
                  className="btn-secondary min-h-12 w-full"
                >
                  Avançar etapa
                </button>
              )}
            </>
          ) : (
            <p className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
              Todas as etapas da prescrição foram concluídas. O GPS continua registrando o percurso.
            </p>
          )}
        </section>
      )}

      <section className="grid grid-cols-2 gap-3">
        <div className="col-span-2 rounded-2xl bg-stone-900 p-6 text-center text-white">
          <p className="text-xs text-stone-400">TEMPO DECORRIDO</p>
          <p className="mt-2 font-mono text-5xl tabular-nums">
            {formatTime(elapsed)}
          </p>
        </div>

        <div className="surface p-4">
          <p className="text-xs">DISTÂNCIA CONTABILIZADA</p>
          <p className="text-3xl font-semibold tabular-nums">
            {distanceKm.toFixed(2)}
          </p>
          <p className="text-xs">quilômetros</p>
        </div>

        <div className="surface p-4">
          <p className="text-xs">RITMO MÉDIO</p>
          <p className="text-3xl font-semibold tabular-nums">
            {formatPace(distanceKm, elapsed)}
          </p>
          <p className="text-xs">min/km</p>
        </div>
      </section>

      <section className="surface overflow-hidden">
        <div className="flex justify-between p-4">
          <h2 className="text-sm font-semibold">Percurso GPS completo</h2>
          <span className="text-xs">
            {accuracy === null
              ? 'Aguardando GPS'
              : `Precisão: ${Math.round(accuracy)} m`}
          </span>
        </div>
        <div ref={mapElement} className="h-72 w-full bg-stone-100" />
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      {status === 'saved' ? (
        <section className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-3">
          <h2 className="font-semibold text-emerald-900">Corrida salva</h2>
          <button
            onClick={() => navigate('/workouts')}
            className="btn-primary w-full"
          >
            Voltar aos treinos
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-2 gap-3">
          {status === 'idle' ? (
            <button
              onClick={start}
              className="btn-primary col-span-2 min-h-14"
            >
              Iniciar corrida
            </button>
          ) : status === 'running' ? (
            <>
              <button onClick={pause} className="btn-secondary min-h-14">
                Pausar
              </button>
              <button
                onClick={() => void finish()}
                className="btn-primary min-h-14"
              >
                Finalizar
              </button>
            </>
          ) : status === 'paused' ? (
            <>
              <button onClick={start} className="btn-secondary min-h-14">
                Retomar
              </button>
              <button
                onClick={() => void finish()}
                className="btn-primary min-h-14"
              >
                Finalizar
              </button>
            </>
          ) : (
            <p className="col-span-2 text-center p-4">
              Salvando execução...
            </p>
          )}
        </section>
      )}

      <p className="text-center text-xs text-stone-400">
        Mantenha esta tela aberta durante a corrida. O GPS depende da permissão de localização do dispositivo.
      </p>
    </main>
  );
};