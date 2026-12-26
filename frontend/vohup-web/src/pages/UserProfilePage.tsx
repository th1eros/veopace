import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import axios from 'axios';
import type { UserProfile } from '../types/user';
import { calculateHeartRateZones } from '../utils/zonesUtils';
import { userService } from '../services/userService';
import { DatePicker } from '../components/DatePicker';

const emptyProfile: UserProfile = {
  name: '',
  birthDate: null,
  weight: 0,
  height: 0,
  vo2Max: null,
  maxHr: 0,
  anaerobicThresholdHr: null,
  zoneMethod: 'maxHr',
  vo2History: [],
};

const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ||
      'Não foi possível comunicar com o servidor.';
  }

  return 'Ocorreu um erro inesperado.';
};

const cardClass = 'rounded-xl border border-app-border bg-app-surface p-4 shadow-soft sm:p-6';
const labelClass = 'mb-1 block font-mono text-[10px] uppercase tracking-wider text-text-muted';
const inputClass = 'input-field';
const sectionTitleClass = 'border-b border-app-border pb-3 font-mono text-xs font-bold uppercase tracking-wider text-text';

export function UserProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState<UserProfile>(emptyProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadProfile = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const result = await userService.getProfile();
      setProfile(result);
      setFormData(result);
      setIsEditing(false);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        setProfile(null);
        setFormData(emptyProfile);
        setIsEditing(true);
      } else {
        setErrorMessage(getErrorMessage(error));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const calculateAge = (birth: string | null) => {
    if (!birth) return null;

    const birthDate = new Date(`${birth}T00:00:00`);
    if (Number.isNaN(birthDate.getTime())) return null;

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age >= 0 ? age : null;
  };

  const calculateIMC = (weight: number, height: number) => {
    if (weight <= 0 || height <= 0) return null;
    return (weight / (height * height)).toFixed(1);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');

    if (
      !Number.isFinite(formData.weight) ||
      formData.weight <= 0 ||
      !Number.isFinite(formData.height) ||
      formData.height <= 0 ||
      !Number.isInteger(formData.maxHr) ||
      formData.maxHr <= 0 ||
      formData.maxHr > 300
    ) {
      setErrorMessage('Informe peso, altura e frequência cardíaca máxima válidos.');
      return;
    }

    if (
      formData.zoneMethod === 'threshold' &&
      (
        !formData.anaerobicThresholdHr ||
        !Number.isInteger(formData.anaerobicThresholdHr) ||
        formData.anaerobicThresholdHr <= 0 ||
        formData.anaerobicThresholdHr >= formData.maxHr
      )
    ) {
      setErrorMessage('O limiar anaeróbico deve ser um valor inteiro positivo e inferior à FC máxima.');
      return;
    }

    setIsSaving(true);

    try {
      if (profile) {
        await userService.saveProfile(formData);
      } else {
        await userService.createProfile(formData);
      }

      await loadProfile();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (!profile) return;

    setFormData(profile);
    setIsEditing(false);
    setErrorMessage('');
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 py-8" aria-label="Carregando perfil">
        <div className="h-8 w-2/3 animate-pulse rounded-lg bg-app-border" />
        <div className="h-40 animate-pulse rounded-xl bg-app-surface" />
        <div className="h-56 animate-pulse rounded-xl bg-app-surface" />
      </div>
    );
  }

  if (errorMessage && !profile && !isEditing) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div role="alert" className="rounded-xl border border-status-danger/30 bg-app-surface p-4 text-sm text-status-danger">
          {errorMessage}
        </div>
        <button type="button" onClick={() => void loadProfile()} className="btn-primary w-full">
          Tentar novamente
        </button>
      </div>
    );
  }

  const currentProfile = profile;
  const imc = currentProfile
    ? calculateIMC(currentProfile.weight, currentProfile.height)
    : null;
  const age = currentProfile
    ? calculateAge(currentProfile.birthDate)
    : null;
  const method = currentProfile?.zoneMethod || 'maxHr';

  const zoneResult = (() => {
    if (!currentProfile) return null;

    try {
      return calculateHeartRateZones(currentProfile);
    } catch {
      return null;
    }
  })();

  const zones = zoneResult?.zones ?? null;
  const history = currentProfile?.vo2History || [];
  const vo2Values = history.map((item) => item.vo2Max);
  const maxVo2 = Math.max(...vo2Values, currentProfile?.vo2Max ?? 0, 55);
  const minVo2 = Math.min(...vo2Values, currentProfile?.vo2Max ?? 0, 35);

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-8">
      <header className="space-y-2">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h1 className="text-lg font-semibold tracking-tight text-brand-strong italic">
            Perfil & Biometria
          </h1>

          <img
            src="/brand/VPsimbolo.png"
            alt="Símbolo VOHUP"
            className="h-8 w-8 object-contain"
          />
        </div>

        <p className="text-sm text-text-muted">
          Seus dados pessoais e indicadores fisiológicos.
        </p>
      </header>

      {errorMessage && (
        <div role="alert" className="rounded-xl border border-status-danger/30 bg-app-surface p-3 text-sm text-status-danger">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <section className={`${cardClass} space-y-4 md:col-span-1`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className={sectionTitleClass}>Dados pessoais</h2>
            {profile && !isEditing && (
              <button
                type="button"
                onClick={() => {
                  setFormData(profile);
                  setErrorMessage('');
                  setIsEditing(true);
                }}
                className="min-h-11 rounded-pill px-3 font-mono text-[10px] font-bold uppercase text-brand-strong transition-colors hover:bg-app-surface-soft focus-visible:outline"
              >
                Editar
              </button>
            )}
          </div>

          {!isEditing && currentProfile ? (
            <div className="space-y-4">
              <div>
                <span className={labelClass}>Nome completo</span>
                <p className="font-semibold text-text">{currentProfile.name || 'Não informado'}</p>
              </div>

              <div>
                <span className={labelClass}>Data de nascimento</span>
                <p className="text-sm text-text">
                  {currentProfile.birthDate
                    ? `${new Date(`${currentProfile.birthDate}T00:00:00`).toLocaleDateString('pt-BR')}${age !== null ? ` (${age} anos)` : ''}`
                    : 'Não informada'}
                </p>
              </div>

              <div>
                <span className={labelClass}>Peso atual</span>
                <p className="font-semibold text-text">{currentProfile.weight} kg</p>
              </div>

              <div>
                <span className={labelClass}>Altura</span>
                <p className="font-semibold text-text">{currentProfile.height} m</p>
              </div>

              <div>
                <span className={labelClass}>VO₂ máx</span>
                <p className="font-semibold text-brand-strong">
                  {currentProfile.vo2Max !== null
                    ? `${currentProfile.vo2Max} mL/kg/min`
                    : 'Ainda não calculado'}
                </p>
              </div>

              <div>
                <span className={labelClass}>Método de zonas</span>
                <p className="font-semibold uppercase text-text">
                  {method === 'threshold' ? 'Limiar anaeróbico' : 'FC máxima'}
                </p>
              </div>

              <div>
                <span className={labelClass}>
                  {method === 'threshold' ? 'Limiar anaeróbico' : 'FC máxima'}
                </span>
                <p className="font-semibold text-text">
                  {method === 'threshold'
                    ? `${currentProfile.anaerobicThresholdHr ?? 'Não definido'} bpm`
                    : `${currentProfile.maxHr || 'Não definido'} bpm`}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="birthDate" className={labelClass}>Data de nascimento</label>
                <DatePicker
                  id="birthDate"
                  value={formData.birthDate || ''}
                  onChange={(value) => setFormData({
                    ...formData,
                    birthDate: value || null,
                  })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="weight" className={labelClass}>Peso (kg)</label>
                <input
                  id="weight"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={formData.weight || ''}
                  onChange={(event) => setFormData({
                    ...formData,
                    weight: Number(event.target.value),
                  })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="height" className={labelClass}>Altura (m)</label>
                <input
                  id="height"
                  type="number"
                  min="0.1"
                  step="0.01"
                  value={formData.height || ''}
                  onChange={(event) => setFormData({
                    ...formData,
                    height: Number(event.target.value),
                  })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="maxHr" className={labelClass}>FC máxima (bpm)</label>
                <input
                  id="maxHr"
                  type="number"
                  min="1"
                  max="300"
                  step="1"
                  value={formData.maxHr || ''}
                  onChange={(event) => setFormData({
                    ...formData,
                    maxHr: Number(event.target.value),
                  })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="zoneMethod" className={labelClass}>Método de zonas cardíacas</label>
                <select
                  id="zoneMethod"
                  value={formData.zoneMethod}
                  onChange={(event) => setFormData({
                    ...formData,
                    zoneMethod: event.target.value as 'maxHr' | 'threshold',
                  })}
                  className={inputClass}
                >
                  <option value="maxHr">Frequência cardíaca máxima</option>
                  <option value="threshold">Limiar anaeróbico (LTP)</option>
                </select>
              </div>

              {formData.zoneMethod === 'threshold' && (
                <div>
                  <label htmlFor="thresholdHr" className={labelClass}>Limiar anaeróbico (bpm)</label>
                  <input
                    id="thresholdHr"
                    type="number"
                    min="1"
                    max={formData.maxHr > 1 ? formData.maxHr - 1 : undefined}
                    step="1"
                    placeholder="Ex.: 165"
                    value={formData.anaerobicThresholdHr ?? ''}
                    onChange={(event) => {
                      const value = event.target.value;
                      setFormData({
                        ...formData,
                        anaerobicThresholdHr: value === '' ? null : Number(value),
                      });
                    }}
                    className={inputClass}
                    required
                  />
                </div>
              )}

              <div className="flex flex-col gap-2 pt-2">
                {profile && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSaving}
                    className="btn-secondary w-full"
                  >
                    Cancelar
                  </button>
                )}

                <button type="submit" disabled={isSaving} className="btn-primary w-full">
                  {isSaving ? 'Salvando...' : profile ? 'Salvar perfil' : 'Criar perfil'}
                </button>
              </div>
            </form>
          )}
        </section>

        <div className="space-y-4 md:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <section className={`${cardClass} space-y-2`}>
              <span className={labelClass}>Índice de massa corporal (IMC)</span>
              <strong className="block font-mono text-3xl text-text">{imc ?? '--'}</strong>
              <span className="text-xs text-text-muted">
                {imc === null
                  ? 'Dados insuficientes'
                  : Number(imc) < 18.5
                    ? 'Abaixo do peso'
                    : Number(imc) < 25
                      ? 'Peso normal'
                      : Number(imc) < 30
                        ? 'Sobrepeso'
                        : 'Obesidade'}
              </span>
            </section>

            <section className={`${cardClass} space-y-2`}>
              <span className={labelClass}>VO₂ máx atual</span>
              <strong className="block font-mono text-3xl text-brand-strong">
                {currentProfile?.vo2Max ?? '--'}
              </strong>
              <span className="text-xs text-text-muted">mL/kg/min</span>
            </section>
          </div>

          <section className={`${cardClass} space-y-4`}>
            <h2 className={sectionTitleClass}>Evolução histórica do VO₂ máx</h2>

            {history.length > 0 ? (
              <div className="space-y-4">
                {history.map((item) => {
                  const percentage = Math.max(
                    10,
                    Math.min(100, ((item.vo2Max - minVo2) / (maxVo2 - minVo2 || 1)) * 100)
                  );

                  return (
                    <div key={item.id} className="space-y-2">
                      <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px]">
                        <span className="text-text-muted">
                          {new Date(item.date).toLocaleDateString('pt-BR')}
                        </span>
                        <span className="font-bold text-brand-strong">
                          {item.vo2Max} mL/kg/min
                        </span>
                      </div>
                      <div
                        className="h-2 overflow-hidden rounded-pill bg-app-surface-soft"
                        role="progressbar"
                        aria-label={`VO₂ máximo ${item.vo2Max}`}
                        aria-valuenow={percentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-pill bg-gradient-cta transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg bg-app-surface-soft p-4 text-center">
                <p className="text-sm">Nenhum registro de VO₂ máximo disponível.</p>
              </div>
            )}
          </section>

          {zones && (
            <section className={`${cardClass} space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={sectionTitleClass}>Zonas de treinamento</h2>
                  <p className="mt-2 text-xs">Modelo fisiológico de cinco zonas</p>
                </div>
                <span className="rounded-pill bg-app-surface-soft px-3 py-2 font-mono text-[10px] font-bold uppercase text-brand-strong">
                  {method === 'threshold' ? 'Base: LTP' : 'Base: FC máxima'}
                </span>
              </div>

              <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-app-surface-soft p-3 font-mono text-[10px] uppercase">
                <span className="text-text-muted">Referência cardíaca</span>
                <strong className="text-text">{zoneResult?.referenceHeartRate} bpm</strong>
              </div>

              <div className="space-y-3">
                {Object.values(zones).map((zone) => (
                  <div key={zone.id} className="rounded-lg border border-app-border p-3 transition-colors hover:bg-app-surface-soft">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="block font-mono text-[10px] font-bold uppercase text-brand-strong">
                          {zone.label}
                        </span>
                        <span className="font-semibold text-text">{zone.name}</span>
                      </div>
                      <div className="sm:text-right">
                        <span className="block font-mono text-[10px] uppercase text-text-muted">
                          {zone.intensity}
                        </span>
                        <strong className="font-mono text-sm text-text">
                          {zone.min}–{zone.max} bpm
                        </strong>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed">{zone.description}</p>
                  </div>
                ))}
              </div>

              <p className="border-t border-app-border pt-3 text-[10px] leading-relaxed text-text-muted">
                As zonas são estimativas calculadas pelo método selecionado e pelos dados biométricos cadastrados. Não substituem avaliação fisiológica individual.
              </p>
            </section>
          )}

          {currentProfile && !zones && (
            <section className={`${cardClass} space-y-2`}>
              <h2 className="font-mono text-xs font-bold uppercase text-status-warning">
                Zonas cardíacas indisponíveis
              </h2>
              <p className="text-xs">
                Verifique a FC máxima e, quando utilizado, o limiar anaeróbico no cadastro do perfil.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}