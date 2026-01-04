import { apiClient } from "./axios";

// ============================================
// Types
// ============================================

export interface TrackPoint {
  latitude: number;
  longitude: number;
  altitude?: number | null;
  accuracy?: number | null;
  timestamp?: string | Date;
}

export interface RunStats {
  distance: number;
  duration: number;
  avgPace: number;
  avgSpeed: number;
  elevationGain: number;
  calories: number;
}

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface Run {
  _id: string;
  user: string | { _id: string; name: string; email: string };
  name: string;
  trackPoints: TrackPoint[];
  stats: RunStats;
  startLocation: Location;
  endLocation: Location;
  startedAt: string;
  endedAt: string | null;
  status: "active" | "paused" | "completed" | "discarded";
  weather?: {
    temperature?: number;
    humidity?: number;
    condition?: string;
  };
  tags: string[];
  notes: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  formattedDuration?: string;
  formattedDistance?: string;
}

export interface RunListItem extends Omit<Run, "trackPoints"> {
  trackPoints?: never;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext?: boolean;
  hasPrev?: boolean;
}

export interface CreateRunData {
  name?: string;
  trackPoints?: TrackPoint[];
  startedAt?: Date | string;
  tags?: string[];
  notes?: string;
  isPublic?: boolean;
}

export interface CompleteRunData {
  trackPoints?: TrackPoint[];
  name?: string;
  notes?: string;
  tags?: string[];
  isPublic?: boolean;
}

export interface UpdateRunData {
  name?: string;
  notes?: string;
  tags?: string[];
  isPublic?: boolean;
}

export interface GetRunsOptions {
  page?: number;
  limit?: number;
  status?: "active" | "paused" | "completed" | "discarded";
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  startDate?: string;
  endDate?: string;
}

export interface UserStats {
  totalRuns: number;
  totalDistance: number;
  totalDuration: number;
  totalCalories: number;
  totalElevationGain: number;
  avgDistance: number;
  avgDuration: number;
  avgPace: number;
  avgSpeed: number;
  longestRun: number;
  fastestPace: number;
}

export interface LiveRunner {
  runId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  currentLocation: {
    latitude: number;
    longitude: number;
  } | null;
  stats: {
    distance: number;
    duration: number;
    pointCount: number;
  };
  startedAt: string;
}

// ============================================
// API Functions
// ============================================

/**
 * Create a new run
 */
export const createRun = async (data: CreateRunData = {}): Promise<Run> => {
  const response = await apiClient.post<{ success: boolean; data: Run }>("/runs", data);
  return response.data.data;
};

/**
 * Get all runs for authenticated user
 */
export const getUserRuns = async (
  options: GetRunsOptions = {}
): Promise<{ runs: RunListItem[]; pagination: Pagination }> => {
  const params = new URLSearchParams();

  if (options.page) params.append("page", options.page.toString());
  if (options.limit) params.append("limit", options.limit.toString());
  if (options.status) params.append("status", options.status);
  if (options.sortBy) params.append("sortBy", options.sortBy);
  if (options.sortOrder) params.append("sortOrder", options.sortOrder);
  if (options.startDate) params.append("startDate", options.startDate);
  if (options.endDate) params.append("endDate", options.endDate);

  const response = await apiClient.get<{
    success: boolean;
    data: RunListItem[];
    pagination: Pagination;
  }>(`/runs?${params.toString()}`);

  return {
    runs: response.data.data,
    pagination: response.data.pagination,
  };
};

/**
 * Get a single run by ID
 */
export const getRunById = async (runId: string): Promise<Run> => {
  const response = await apiClient.get<{ success: boolean; data: Run }>(`/runs/${runId}`);
  return response.data.data;
};

/**
 * Add track points to an active run
 */
export const addTrackPoints = async (
  runId: string,
  points: TrackPoint[]
): Promise<{ id: string; pointsCount: number; stats: RunStats }> => {
  const response = await apiClient.post<{
    success: boolean;
    data: { id: string; pointsCount: number; stats: RunStats };
  }>(`/runs/${runId}/points`, { points });
  return response.data.data;
};

/**
 * Complete a run
 */
export const completeRun = async (runId: string, data: CompleteRunData = {}): Promise<Run> => {
  const response = await apiClient.post<{ success: boolean; data: Run }>(
    `/runs/${runId}/complete`,
    data
  );
  return response.data.data;
};

/**
 * Pause a run
 */
export const pauseRun = async (runId: string): Promise<Run> => {
  const response = await apiClient.post<{ success: boolean; data: Run }>(`/runs/${runId}/pause`);
  return response.data.data;
};

/**
 * Resume a paused run
 */
export const resumeRun = async (runId: string): Promise<Run> => {
  const response = await apiClient.post<{ success: boolean; data: Run }>(`/runs/${runId}/resume`);
  return response.data.data;
};

/**
 * Discard a run
 */
export const discardRun = async (runId: string): Promise<Run> => {
  const response = await apiClient.post<{ success: boolean; data: Run }>(`/runs/${runId}/discard`);
  return response.data.data;
};

/**
 * Update run details
 */
export const updateRun = async (runId: string, data: UpdateRunData): Promise<Run> => {
  const response = await apiClient.patch<{ success: boolean; data: Run }>(`/runs/${runId}`, data);
  return response.data.data;
};

/**
 * Delete a run permanently
 */
export const deleteRun = async (runId: string): Promise<void> => {
  await apiClient.delete(`/runs/${runId}`);
};

/**
 * Get user's running statistics
 */
export const getUserStats = async (period: "all" | "week" | "month" | "year" = "all"): Promise<UserStats> => {
  const response = await apiClient.get<{ success: boolean; data: UserStats }>(
    `/runs/stats?period=${period}`
  );
  return response.data.data;
};

/**
 * Get public runs feed
 */
export const getPublicRuns = async (
  page = 1,
  limit = 20
): Promise<{ runs: RunListItem[]; pagination: Pagination }> => {
  const response = await apiClient.get<{
    success: boolean;
    data: RunListItem[];
    pagination: Pagination;
  }>(`/runs/feed?page=${page}&limit=${limit}`);

  return {
    runs: response.data.data,
    pagination: response.data.pagination,
  };
};

/**
 * Get user's currently active run (if any)
 */
export const getActiveRun = async (): Promise<Run | null> => {
  const response = await apiClient.get<{ success: boolean; data: Run | null }>("/runs/active");
  return response.data.data;
};

/**
 * Get all currently active runners (excluding current user)
 */
export const getLiveRunners = async (): Promise<LiveRunner[]> => {
  const response = await apiClient.get<{
    success: boolean;
    data: LiveRunner[];
    total: number;
  }>("/runs/live");
  return response.data.data;
};

