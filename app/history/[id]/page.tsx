"use client";

import { useParams, useRouter } from "next/navigation";
import { useRun, useDeleteRun } from "@/lib/hooks/useRuns";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";

// Dynamically import MapView
const MapView = dynamic(() => import("@/components/map/MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-xl">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

const formatDuration = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const formatDistance = (meters: number): string => {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${Math.round(meters)} m`;
};

const formatPace = (pace: number): string => {
  if (!pace || pace === 0) return "--";
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  return `${mins}:${secs.toString().padStart(2, "0")} /km`;
};

const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const RunDetailPage = () => {
  const params = useParams();
  const router = useRouter();
  const runId = params.id as string;

  const { data: run, isLoading, error } = useRun(runId);
  const { mutate: deleteRun, isPending: isDeleting } = useDeleteRun();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = () => {
    deleteRun(runId, {
      onSuccess: () => {
        router.push("/history");
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">😕</div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-800 mb-1.5 sm:mb-2">Run not found</h2>
          <p className="text-sm sm:text-base text-muted-foreground mb-3 sm:mb-4">
            This run may have been deleted or doesn&apos;t exist.
          </p>
          <Link
            href="/history"
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm sm:text-base"
          >
            ← Back to History
          </Link>
        </div>
      </div>
    );
  }

  // Get center point for map (start location)
  const centerLocation = run.startLocation
    ? { latitude: run.startLocation.latitude, longitude: run.startLocation.longitude }
    : run.trackPoints?.[0] || null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-5 sm:py-8 px-3 sm:px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <Link
            href="/history"
            className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base text-muted-foreground hover:text-slate-800 transition-colors"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="hidden sm:inline">Back to History</span>
            <span className="sm:hidden">Back</span>
          </Link>
          <div className="flex gap-2">
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Run Title */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 mb-1 sm:mb-2 truncate">{run.name}</h1>
              <p className="text-sm sm:text-base text-muted-foreground">{formatDateTime(run.startedAt)}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm rounded-full ${
                  run.status === "completed"
                    ? "bg-green-100 text-green-700"
                    : run.status === "active"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {run.status.charAt(0).toUpperCase() + run.status.slice(1)}
              </span>
              {run.isPublic && (
                <span className="px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm bg-purple-100 text-purple-700 rounded-full">
                  Public
                </span>
              )}
            </div>
          </div>

          {run.tags && run.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-3 sm:mt-4">
              {run.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm bg-slate-100 text-slate-600 rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 mb-4 sm:mb-6">
          <StatCard label="Distance" value={formatDistance(run.stats.distance)} icon="📍" />
          <StatCard label="Duration" value={formatDuration(run.stats.duration)} icon="⏱️" />
          <StatCard label="Avg Pace" value={formatPace(run.stats.avgPace)} icon="⚡" />
          <StatCard label="Avg Speed" value={`${run.stats.avgSpeed.toFixed(1)} km/h`} icon="🚀" />
          <StatCard label="Calories" value={`${run.stats.calories}`} icon="🔥" />
          <StatCard label="Elevation" value={`${run.stats.elevationGain} m`} icon="⛰️" />
          <StatCard label="Points" value={run.trackPoints?.length?.toString() || "0"} icon="📊" />
          <StatCard
            label="Track"
            value={run.trackPoints && run.trackPoints.length > 0 ? "Recorded" : "No data"}
            icon="🗺️"
          />
        </div>

        {/* Map */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-4 sm:mb-6">
          <div className="p-3 sm:p-4 border-b border-slate-200">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800">Route Map</h2>
          </div>
          <div className="h-[280px] sm:h-[400px] relative">
            {run.trackPoints && run.trackPoints.length > 0 ? (
              <MapView
                apiKey={process.env.NEXT_PUBLIC_MAPTILER_API_KEY!}
                userLocation={centerLocation}
                track={run.trackPoints}
                userLocationZoom={15}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-100">
                <div className="text-center text-muted-foreground px-4">
                  <div className="text-3xl sm:text-4xl mb-2">🗺️</div>
                  <p className="text-sm sm:text-base">No track data available for this run</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        {run.notes && (
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-2 sm:mb-3">Notes</h2>
            <p className="text-sm sm:text-base text-slate-600 whitespace-pre-wrap">{run.notes}</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full sm:max-w-sm">
            <h3 className="text-base sm:text-lg font-semibold text-slate-800 mb-1.5 sm:mb-2">Delete Run?</h3>
            <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6">
              This action cannot be undone. This run will be permanently deleted.
            </p>
            <div className="flex gap-2 sm:gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 sm:px-4 py-2 text-sm sm:text-base text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-3 sm:px-4 py-2 text-sm sm:text-base bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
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
  <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-slate-200 p-2.5 sm:p-4 text-center">
    <div className="text-base sm:text-xl mb-0.5 sm:mb-1">{icon}</div>
    <div className="text-sm sm:text-xl font-bold text-slate-800 truncate">{value}</div>
    <div className="text-[10px] sm:text-xs text-muted-foreground">{label}</div>
  </div>
);

export default RunDetailPage;

