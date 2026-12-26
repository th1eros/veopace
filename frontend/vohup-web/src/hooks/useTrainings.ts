import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { trainingService } from '../services/trainingService';
import type { CreateTrainingRequest } from '../types/training';

export function useTrainings() {
  return useQuery({
    queryKey: ['trainings'],
    queryFn: trainingService.getAll,
  });
}

export function useCreateTraining() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newTraining: CreateTrainingRequest) => trainingService.create(newTraining),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainings'] });
    },
  });
}