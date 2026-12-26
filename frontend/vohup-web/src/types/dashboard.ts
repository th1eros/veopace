export interface DashboardStats {
  totalPlannedKm: number;
  totalExecutedKm: number;
  totalPlannedMin: number;
  totalExecutedMin: number;
  completedCount: number;
  totalCount: number;
  adherencePercent: number | null;
}