"use client";

import { useState } from "react";
import { useUserRuns, useUserStats } from "@/lib/hooks/useRuns";
import Link from "next/link";

type StatsPeriod = "all" | "week" | "month" | "year";

const formatDuration = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);

  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  return `${mins}m`;
};

const formatDistance = (meters: number): string => {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
};

const formatPace = (pace: number): string => {
  if (!pace || pace === 0) return "--";
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  return `${mins}:${secs.toString().padStart(2, "0")} /km`;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const HistoryPage = () => {
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>("all");
  const [page, setPage] = useState(1);

  const { data: statsData, isLoading: statsLoading } =
    useUserStats(statsPeriod);
  const { data: runsData, isLoading: runsLoading } = useUserRuns({
    page,
    limit: 10,
    status: "completed",
    sortBy: "startedAt",
    sortOrder: "desc",
  });

  const stats = statsData;
  const runs = runsData?.runs || [];
  const pagination = runsData?.pagination;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-5 sm:py-8 px-3 sm:px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 mb-5 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Run History</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-0.5 sm:mt-1">
              Track your progress over time
            </p>
          </div>
          <Link
            href="/dashboard"
            className="px-3 sm:px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm sm:text-base text-center"
          >
            Start New Run
          </Link>
        </div>

        {/* Stats Overview */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 mb-5 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 mb-4 sm:mb-6">
            <h2 className="text-lg sm:text-xl font-semibold text-slate-800">Statistics</h2>
            <div className="flex gap-0.5 sm:gap-1 bg-slate-100 p-0.5 sm:p-1 rounded-lg overflow-x-auto">
              {(["week", "month", "year", "all"] as StatsPeriod[]).map(
                (period) => (
                  <button
                    key={period}
                    onClick={() => setStatsPeriod(period)}
                    className={`px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      statsPeriod === period
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    {period === "all"
                      ? "All"
                      : period.charAt(0).toUpperCase() + period.slice(1)}
                  </button>
                )
              )}
            </div>
          </div>

          {statsLoading ? (
            <div className="flex justify-center py-6 sm:py-8">
              <div className="w-7 h-7 sm:w-8 sm:h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : stats ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
              <StatCard
                label="Total Runs"
                value={stats.totalRuns.toString()}
                icon="🏃"
              />
              <StatCard
                label="Total Distance"
                value={formatDistance(stats.totalDistance)}
                icon="📍"
              />
              <StatCard
                label="Total Time"
                value={formatDuration(stats.totalDuration)}
                icon="⏱️"
              />
              <StatCard
                label="Calories"
                value={`${stats.totalCalories.toLocaleString()}`}
                icon="🔥"
              />
              <StatCard
                label="Avg Distance"
                value={formatDistance(stats.avgDistance)}
                icon="📊"
              />
              <StatCard
                label="Avg Pace"
                value={formatPace(stats.avgPace)}
                icon="⚡"
              />
              <StatCard
                label="Longest Run"
                value={formatDistance(stats.longestRun)}
                icon="🏆"
              />
              <StatCard
                label="Best Pace"
                value={formatPace(stats.fastestPace)}
                icon="🥇"
              />
            </div>
          ) : (
            <div className="text-center py-6 sm:py-8 text-sm sm:text-base text-muted-foreground">
              No statistics available yet. Complete your first run!
            </div>
          )}
        </div>

        {/* Run History List */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6">
          <h2 className="text-lg sm:text-xl font-semibold text-slate-800 mb-4 sm:mb-6">
            Recent Runs
          </h2>

          {runsLoading ? (
            <div className="flex justify-center py-6 sm:py-8">
              <div className="w-7 h-7 sm:w-8 sm:h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : runs.length > 0 ? (
            <>
              <div className="space-y-3 sm:space-y-4">
                {runs.map((run) => (
                  <Link
                    key={run._id}
                    href={`/history/${run._id}`}
                    className="block p-3 sm:p-4 rounded-lg sm:rounded-xl border border-slate-200 hover:border-primary/50 hover:shadow-md transition-all group"
                  >
                    {/* Mobile layout */}
                    <div className="sm:hidden">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-slate-800 group-hover:text-primary transition-colors truncate">
                              {run.name}
                            </h3>
                            {run.isPublic && (
                              <span className="px-1.5 py-0.5 text-[10px] bg-green-100 text-green-700 rounded-full shrink-0">
                                Public
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {formatDate(run.startedAt)}
                          </p>
                        </div>
                        <svg
                          className="w-4 h-4 text-slate-400 group-hover:text-primary transition-colors shrink-0 mt-1"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                      <div className="flex gap-4 mt-2.5 pt-2.5 border-t border-slate-100">
                        <div>
                          <div className="text-sm font-semibold text-slate-800">
                            {formatDistance(run.stats.distance)}
                          </div>
                          <div className="text-[10px] text-muted-foreground">Distance</div>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-800">
                            {formatDuration(run.stats.duration)}
                          </div>
                          <div className="text-[10px] text-muted-foreground">Duration</div>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-800">
                            {formatPace(run.stats.avgPace)}
                          </div>
                          <div className="text-[10px] text-muted-foreground">Pace</div>
                        </div>
                      </div>
                    </div>

                    {/* Desktop layout */}
                    <div className="hidden sm:block">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold text-slate-800 group-hover:text-primary transition-colors">
                              {run.name}
                            </h3>
                            {run.isPublic && (
                              <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                                Public
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {formatDate(run.startedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-6 text-right">
                          <div>
                            <div className="font-semibold text-slate-800">
                              {formatDistance(run.stats.distance)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Distance
                            </div>
                          </div>
                          <div>
                            <div className="font-semibold text-slate-800">
                              {formatDuration(run.stats.duration)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Duration
                            </div>
                          </div>
                          <div>
                            <div className="font-semibold text-slate-800">
                              {formatPace(run.stats.avgPace)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Pace
                            </div>
                          </div>
                          <svg
                            className="w-5 h-5 text-slate-400 group-hover:text-primary transition-colors"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </div>
                      </div>
                    </div>

                    {run.tags && run.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-2.5 sm:mt-3">
                        {run.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs bg-slate-100 text-slate-600 rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {pagination && pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-slate-200">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={!pagination.hasPrev}
                    className="px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Prev
                  </button>
                  <span className="text-xs sm:text-sm text-muted-foreground px-2">
                    {pagination.page} / {pagination.pages}
                  </span>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!pagination.hasNext}
                    className="px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8 sm:py-12">
              <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">🏃</div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-800 mb-1.5 sm:mb-2">
                No runs yet
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground mb-3 sm:mb-4">
                Start your first run to see your history here
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm sm:text-base"
              >
                <svg
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Start Running
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Stat Card Component
const StatCard = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) => (
  <div className="text-center p-2.5 sm:p-4 bg-slate-50 rounded-lg sm:rounded-xl">
    <div className="text-lg sm:text-2xl mb-1 sm:mb-2">{icon}</div>
    <div className="text-base sm:text-2xl font-bold text-slate-800 truncate">{value}</div>
    <div className="text-[10px] sm:text-sm text-muted-foreground">{label}</div>
  </div>
);

export default HistoryPage;
