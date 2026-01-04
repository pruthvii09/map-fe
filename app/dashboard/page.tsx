"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useGeolocation } from "@/lib/hooks/useGeolocation";
import { useLocationTracking } from "@/lib/hooks/useLocationTracking";
import { useRunSimulation } from "@/lib/hooks/useRunSimulation";
import { useCreateRun, useCompleteRun, useAddTrackPoints, useActiveRun, useLiveRunners } from "@/lib/hooks/useRuns";
import { TrackPoint } from "@/lib/api/runs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Play, Square, Lightbulb, Trash2, Loader2, Check } from "lucide-react";

// Dynamically import MapView to avoid SSR issues with MapTiler SDK
const MapView = dynamic(() => import("@/components/map/MapView"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-muted-foreground text-sm">Loading map...</span>
      </div>
    </div>
  ),
});

const SYNC_INTERVAL_MS = 5000; // Sync every 5 seconds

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

const DashboardPage = () => {
  const router = useRouter();
  const { coordinates, isLoading: isLocationLoading, error: locationError } = useGeolocation();
  const {
    isTracking,
    track,
    distance,
    duration,
    unsyncedCount,
    startTracking,
    stopTracking,
    clearTrack,
    getUnsyncedPoints,
    markAsSynced,
    initializeTrack,
    error: trackingError,
  } = useLocationTracking();

  const {
    isSimulating,
    simulatedTrack,
    simulatedDistance,
    simulatedDuration,
    startSimulation,
    stopSimulation,
    clearSimulation,
  } = useRunSimulation();

  // Backend integration
  const { mutateAsync: createRun, isPending: isCreating } = useCreateRun();
  const { mutateAsync: completeRun, isPending: isCompleting } = useCompleteRun();
  const { mutateAsync: addTrackPoints } = useAddTrackPoints();
  
  // Fetch user's active run and live runners
  const { data: existingActiveRun } = useActiveRun();
  const { data: liveRunners = [], refetch: refetchLiveRunners } = useLiveRunners({
    refetchInterval: 15000, // Auto-refresh every 15 seconds
  });
  
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [runName, setRunName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [restoredRun, setRestoredRun] = useState(false);
  
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Restore active run on page load
  useEffect(() => {
    if (existingActiveRun && !restoredRun && !isTracking && !activeRunId) {
      // Found an active run in backend - restore it
      setActiveRunId(existingActiveRun._id);
      setRestoredRun(true);
      
      // Initialize tracking with existing data from backend
      const trackPoints = existingActiveRun.trackPoints || [];
      initializeTrack(trackPoints, existingActiveRun.startedAt);
      
      console.log("Restored active run:", existingActiveRun._id, "with", trackPoints.length, "points");
    }
  }, [existingActiveRun, restoredRun, isTracking, activeRunId, initializeTrack]);

  // Use simulated data if simulating, otherwise use real tracking data
  const displayTrack = isSimulating || simulatedTrack.length > 0 ? simulatedTrack : track;
  const displayDistance = isSimulating || simulatedTrack.length > 0 ? simulatedDistance : distance;
  const displayDuration = isSimulating || simulatedTrack.length > 0 ? simulatedDuration : duration;
  const isActive = isTracking || isSimulating;

  // Sync unsynced points to backend
  const syncToBackend = useCallback(async () => {
    if (!activeRunId || !isTracking) return;
    
    const unsyncedPoints = getUnsyncedPoints();
    if (unsyncedPoints.length === 0) return;

    setIsSyncing(true);
    try {
      const points: TrackPoint[] = unsyncedPoints.map((point) => ({
        latitude: point.latitude,
        longitude: point.longitude,
        timestamp: new Date(point.timestamp),
        accuracy: point.accuracy,
      }));

      await addTrackPoints({ runId: activeRunId, points });
      markAsSynced(unsyncedPoints.length);
      setLastSyncTime(new Date());
      console.log(`✓ Synced ${unsyncedPoints.length} points to backend`);
    } catch (error) {
      console.error("Failed to sync points:", error);
      // Don't mark as synced on error - will retry next interval
    } finally {
      setIsSyncing(false);
    }
  }, [activeRunId, isTracking, getUnsyncedPoints, markAsSynced, addTrackPoints]);

  // Set up periodic sync while tracking
  useEffect(() => {
    if (isTracking && activeRunId) {
      // Start sync interval
      syncIntervalRef.current = setInterval(() => {
        syncToBackend();
      }, SYNC_INTERVAL_MS);

      return () => {
        if (syncIntervalRef.current) {
          clearInterval(syncIntervalRef.current);
          syncIntervalRef.current = null;
        }
      };
    }
  }, [isTracking, activeRunId, syncToBackend]);

  // Start a new run (creates in backend + starts local tracking)
  const handleStartRun = async () => {
    try {
      // Create run in backend
      const run = await createRun({
        startedAt: new Date(),
      });
      setActiveRunId(run._id);
      setLastSyncTime(null);
      
      // Start local tracking
      startTracking();
    } catch (error) {
      console.error("Failed to create run:", error);
      // Still start local tracking even if backend fails
      startTracking();
    }
  };

  // Stop tracking and show save modal
  const handleStopRun = async () => {
    // Final sync before stopping
    if (activeRunId && unsyncedCount > 0) {
      await syncToBackend();
    }
    
    stopTracking();
    setShowSaveModal(true);
    
    // Generate default name
    const now = new Date();
    const timeOfDay = now.getHours() < 12 ? "Morning" : now.getHours() < 17 ? "Afternoon" : "Evening";
    setRunName(`${timeOfDay} Run`);
  };

  // Save the completed run to backend
  const handleSaveRun = async () => {
    setIsSaving(true);
    
    try {
      // Get any remaining unsynced points
      const unsyncedPoints = getUnsyncedPoints();
      const trackPoints: TrackPoint[] = unsyncedPoints.map((point) => ({
        latitude: point.latitude,
        longitude: point.longitude,
        timestamp: new Date(point.timestamp),
        accuracy: point.accuracy,
      }));

      if (activeRunId) {
        // Complete existing run with any remaining points
        await completeRun({
          runId: activeRunId,
          data: {
            trackPoints: trackPoints.length > 0 ? trackPoints : undefined,
            name: runName || undefined,
          },
        });
      } else {
        // Create and complete new run (fallback if create failed earlier)
        const allPoints: TrackPoint[] = track.map((point) => ({
          latitude: point.latitude,
          longitude: point.longitude,
          timestamp: new Date(point.timestamp),
          accuracy: point.accuracy,
        }));
        
        const run = await createRun({
          name: runName || undefined,
          trackPoints: allPoints,
          startedAt: track[0]?.timestamp ? new Date(track[0].timestamp) : new Date(),
        });
        await completeRun({ runId: run._id });
      }

      // Clear local state
      setShowSaveModal(false);
      setActiveRunId(null);
      setRunName("");
      setLastSyncTime(null);
      clearTrack();
      
      // Navigate to history
      router.push("/history");
    } catch (error) {
      console.error("Failed to save run:", error);
      alert("Failed to save run. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  // Discard the run without saving
  const handleDiscardRun = async () => {
    // Optionally delete the run from backend if it was created
    // For now, just clear local state (run will remain as "active" in backend)
    setShowSaveModal(false);
    setActiveRunId(null);
    setRunName("");
    setLastSyncTime(null);
    clearTrack();
  };

  // Simulation handlers
  const handleStartSimulation = () => {
    if (coordinates) {
      startSimulation(coordinates.latitude, coordinates.longitude);
    }
  };

  const handleStopSimulation = () => {
    stopSimulation();
    setShowSaveModal(true);
    setRunName("Simulated Run");
  };

  // Save simulated run
  const handleSaveSimulatedRun = async () => {
    setIsSaving(true);
    
    try {
      const trackPoints: TrackPoint[] = simulatedTrack.map((point, index) => ({
        latitude: point.latitude,
        longitude: point.longitude,
        timestamp: new Date(Date.now() - (simulatedTrack.length - index) * 3000),
      }));

      const run = await createRun({
        name: runName || "Simulated Run",
        trackPoints,
        startedAt: trackPoints[0]?.timestamp || new Date(),
      });
      
      await completeRun({ runId: run._id });

      setShowSaveModal(false);
      setRunName("");
      clearSimulation();
      
      router.push("/history");
    } catch (error) {
      console.error("Failed to save simulated run:", error);
      alert("Failed to save run. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = () => {
    clearTrack();
    clearSimulation();
    setActiveRunId(null);
    setLastSyncTime(null);
  };

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)]">
      <MapView
        apiKey={process.env.NEXT_PUBLIC_MAPTILER_API_KEY!}
        userLocation={coordinates}
        track={displayTrack}
        runners={liveRunners}
      />

      {/* Location status indicator */}
      {isLocationLoading && (
        <div className="absolute top-3 sm:top-4 left-3 sm:left-4 z-10 bg-white/90 backdrop-blur-sm px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg shadow-md flex items-center gap-2">
          <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs sm:text-sm text-muted-foreground">Getting location...</span>
        </div>
      )}

      {/* Active runners indicator */}
      {liveRunners.length > 0 && (
        <button
          onClick={() => refetchLiveRunners()}
          className="absolute top-3 sm:top-4 left-3 sm:left-4 z-10 bg-green-500 text-white px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg shadow-md flex items-center gap-1.5 sm:gap-2 hover:bg-green-600 transition-colors"
        >
          <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
          <span className="text-xs sm:text-sm font-medium">
            {liveRunners.length} {liveRunners.length === 1 ? "Runner" : "Runners"} Active
          </span>
        </button>
      )}

      {(locationError || trackingError) && (
        <div className="absolute top-3 sm:top-4 left-3 sm:left-4 z-10 bg-white/90 backdrop-blur-sm px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg shadow-md">
          <span className="text-xs sm:text-sm text-amber-600">
            {(locationError?.code || trackingError?.code) === 1
              ? "Location access denied"
              : "Unable to get location"}
          </span>
        </div>
      )}

      {/* Tracking Controls */}
      <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 w-[calc(100%-1.5rem)] sm:w-auto max-w-md">
        <div className="bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-lg px-4 sm:px-6 py-3 sm:py-4 flex flex-col items-center gap-2.5 sm:gap-3">
          {/* Stats */}
          {(isActive || displayTrack.length > 0) && (
            <div className="flex gap-4 sm:gap-8 text-center">
              <div>
                <div className="text-lg sm:text-2xl font-bold text-slate-800">{formatDistance(displayDistance)}</div>
                <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">Distance</div>
              </div>
              <div>
                <div className="text-lg sm:text-2xl font-bold text-slate-800">{formatDuration(displayDuration)}</div>
                <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">Duration</div>
              </div>
              {displayTrack.length > 0 && (
                <div>
                  <div className="text-lg sm:text-2xl font-bold text-slate-800">{displayTrack.length}</div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">Points</div>
                </div>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-2 sm:gap-3 flex-wrap justify-center w-full">
            {!isActive ? (
              <>
                <Button
                  onClick={handleStartRun}
                  disabled={!coordinates || isCreating}
                  variant="success"
                  className="flex-1 min-w-[120px]"
                  size="default"
                >
                  {isCreating ? (
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4 sm:w-5 sm:h-5" />
                  )}
                  <span className="text-sm sm:text-base">Start Run</span>
                </Button>
                {/* <Button
                  onClick={handleStartSimulation}
                  disabled={!coordinates}
                  className="flex-1 min-w-[120px]"
                  variant="secondary"
                  size="default"
                >
                  <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-sm sm:text-base">Simulate</span>
                </Button> */}
                {displayTrack.length > 0 && (
                  <Button
                    onClick={handleClear}
                    variant="ghost"
                    size="default"
                    className="px-3"
                  >
                    <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="hidden sm:inline">Clear</span>
                  </Button>
                )}
              </>
            ) : (
              <Button
                onClick={isSimulating ? handleStopSimulation : handleStopRun}
                variant="danger"
                size="default"
                className="min-w-[140px]"
              >
                <Square className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">Stop</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Recording indicator with sync status */}
      {isActive && (
        <div className={`absolute top-3 sm:top-4 right-3 sm:right-4 z-10 ${isSimulating ? 'bg-purple-500' : 'bg-red-500'} text-white px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg shadow-md`}>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
            <span className="text-xs sm:text-sm font-medium">{isSimulating ? 'Simulating' : 'Recording'}</span>
          </div>
          {!isSimulating && activeRunId && (
            <div className="flex items-center gap-1 mt-0.5 sm:mt-1 text-[10px] sm:text-xs opacity-90">
              {isSyncing ? (
                <>
                  <Loader2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 animate-spin" />
                  <span>Syncing...</span>
                </>
              ) : (
                <>
                  <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  <span>
                    {unsyncedCount > 0 
                      ? `${unsyncedCount} pending` 
                      : lastSyncTime 
                        ? 'Synced' 
                        : 'Ready'}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Save Run Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full sm:max-w-sm">
            <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-1.5 sm:mb-2">Run Complete! 🎉</h3>
            <p className="text-sm sm:text-base text-muted-foreground mb-3 sm:mb-4">
              Great job! Save your run to track your progress.
            </p>
            
            {/* Run Stats Summary */}
            <div className="bg-slate-50 rounded-xl p-3 sm:p-4 mb-3 sm:mb-4">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 text-center">
                <div>
                  <div className="text-lg sm:text-xl font-bold text-slate-800">{formatDistance(displayDistance)}</div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">Distance</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-bold text-slate-800">{formatDuration(displayDuration)}</div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">Duration</div>
                </div>
              </div>
            </div>

            {/* Run Name Input */}
            <div className="mb-4 sm:mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Run Name
              </label>
              <Input
                type="text"
                value={runName}
                onChange={(e) => setRunName(e.target.value)}
                placeholder="Morning Run"
                className="h-10 sm:h-11"
              />
            </div>

            <div className="flex gap-2 sm:gap-3">
              <Button
                onClick={handleDiscardRun}
                disabled={isSaving}
                variant="ghost"
                className="flex-1 rounded-md h-10 sm:h-11 text-sm"
              >
                <Trash2 className="w-4 h-4" />
                Discard
              </Button>
              <Button
                onClick={simulatedTrack.length > 0 ? handleSaveSimulatedRun : handleSaveRun}
                disabled={isSaving || isCompleting}
                className="flex-1 rounded-md h-10 sm:h-11 text-sm"
              >
                {(isSaving || isCompleting) ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Save Run
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
