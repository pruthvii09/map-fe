"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRun,
  getUserRuns,
  getRunById,
  addTrackPoints,
  completeRun,
  pauseRun,
  resumeRun,
  discardRun,
  updateRun,
  deleteRun,
  getUserStats,
  getPublicRuns,
  getActiveRun,
  getLiveRunners,
  CreateRunData,
  CompleteRunData,
  UpdateRunData,
  GetRunsOptions,
  TrackPoint,
} from "../api/runs";

// Query keys
export const runKeys = {
  all: ["runs"] as const,
  lists: () => [...runKeys.all, "list"] as const,
  list: (options: GetRunsOptions) => [...runKeys.lists(), options] as const,
  details: () => [...runKeys.all, "detail"] as const,
  detail: (id: string) => [...runKeys.details(), id] as const,
  stats: (period: string) => [...runKeys.all, "stats", period] as const,
  feed: (page: number) => [...runKeys.all, "feed", page] as const,
  active: () => [...runKeys.all, "active"] as const,
  live: () => [...runKeys.all, "live"] as const,
};

/**
 * Hook to fetch user's runs with pagination
 */
export const useUserRuns = (options: GetRunsOptions = {}) => {
  return useQuery({
    queryKey: runKeys.list(options),
    queryFn: () => getUserRuns(options),
  });
};

/**
 * Hook to fetch a single run by ID
 */
export const useRun = (runId: string | null) => {
  return useQuery({
    queryKey: runKeys.detail(runId || ""),
    queryFn: () => getRunById(runId!),
    enabled: !!runId,
  });
};

/**
 * Hook to fetch user's running statistics
 */
export const useUserStats = (period: "all" | "week" | "month" | "year" = "all") => {
  return useQuery({
    queryKey: runKeys.stats(period),
    queryFn: () => getUserStats(period),
  });
};

/**
 * Hook to fetch public runs feed
 */
export const usePublicRuns = (page = 1, limit = 20) => {
  return useQuery({
    queryKey: runKeys.feed(page),
    queryFn: () => getPublicRuns(page, limit),
  });
};

/**
 * Hook to create a new run
 */
export const useCreateRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRunData) => createRun(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: runKeys.lists() });
    },
  });
};

/**
 * Hook to add track points to a run
 */
export const useAddTrackPoints = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ runId, points }: { runId: string; points: TrackPoint[] }) =>
      addTrackPoints(runId, points),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: runKeys.detail(variables.runId) });
    },
  });
};

/**
 * Hook to complete a run
 */
export const useCompleteRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ runId, data }: { runId: string; data?: CompleteRunData }) =>
      completeRun(runId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: runKeys.lists() });
      queryClient.invalidateQueries({ queryKey: runKeys.detail(variables.runId) });
      queryClient.invalidateQueries({ queryKey: runKeys.stats("all") });
    },
  });
};

/**
 * Hook to pause a run
 */
export const usePauseRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (runId: string) => pauseRun(runId),
    onSuccess: (_, runId) => {
      queryClient.invalidateQueries({ queryKey: runKeys.detail(runId) });
    },
  });
};

/**
 * Hook to resume a run
 */
export const useResumeRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (runId: string) => resumeRun(runId),
    onSuccess: (_, runId) => {
      queryClient.invalidateQueries({ queryKey: runKeys.detail(runId) });
    },
  });
};

/**
 * Hook to discard a run
 */
export const useDiscardRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (runId: string) => discardRun(runId),
    onSuccess: (_, runId) => {
      queryClient.invalidateQueries({ queryKey: runKeys.lists() });
      queryClient.invalidateQueries({ queryKey: runKeys.detail(runId) });
    },
  });
};

/**
 * Hook to update a run
 */
export const useUpdateRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ runId, data }: { runId: string; data: UpdateRunData }) =>
      updateRun(runId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: runKeys.lists() });
      queryClient.invalidateQueries({ queryKey: runKeys.detail(variables.runId) });
    },
  });
};

/**
 * Hook to delete a run
 */
export const useDeleteRun = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (runId: string) => deleteRun(runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: runKeys.lists() });
      queryClient.invalidateQueries({ queryKey: runKeys.stats("all") });
    },
  });
};

/**
 * Hook to fetch user's currently active run
 */
export const useActiveRun = () => {
  return useQuery({
    queryKey: runKeys.active(),
    queryFn: () => getActiveRun(),
  });
};

/**
 * Hook to fetch all currently active runners (excluding current user)
 */
export const useLiveRunners = (options?: { refetchInterval?: number }) => {
  return useQuery({
    queryKey: runKeys.live(),
    queryFn: () => getLiveRunners(),
    refetchInterval: options?.refetchInterval, // Optional auto-refresh
  });
};

