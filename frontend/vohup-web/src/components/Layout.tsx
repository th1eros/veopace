import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Sidebar } from './Sidebar';
import { TrainingForm, type TrainingFormSubmitData } from './TrainingForm';
import { trainingService } from '../services/trainingService';
import { useAuth } from '../context/AuthContext';

export const Layout: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout } = useAuth();

  const handleOpenNewWorkout = () => {
    setFeedback('');
    setIsModalOpen(true);
  };

  const handleCreateWorkout = async (data: TrainingFormSubmitData) => {
    setSaving(true);
    setFeedback('');

    try {
      await trainingService.create({
        date: data.date,
        distanceKm: data.distance,
        durationMinutes: data.durationMinutes,
        notes: data.name,
      });

      await queryClient.invalidateQueries({ queryKey: ['trainings'] });
      setIsModalOpen(false);
    } catch {
      setFeedback('Não foi possível salvar o treino. Verifique sua conexão e tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]">
      <Sidebar
        onOpenNewWorkout={handleOpenNewWorkout}
        onLogout={handleLogout}
      />

      <main className="min-w-0 flex-1 overflow-y-auto px-3 pt-20 pb-28 sm:px-6 md:p-6 lg:p-8">
        <div key={window.location.pathname} className="page-transition mx-auto w-full max-w-5xl">
          <Outlet />
        </div>
      </main>

      {isModalOpen && (
        <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-stone-900/35 p-3 backdrop-blur-sm sm:p-4">
          <div className="modal-content relative max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
            <TrainingForm
              onSubmit={handleCreateWorkout}
              onCancel={() => setIsModalOpen(false)}
              isLoading={saving}
            />
            {feedback && (
              <p className="px-6 pb-4 text-xs font-mono text-[var(--danger)]">
                {feedback}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};