"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export interface TrackPoint {
  latitude: number;
  longitude: number;
  timestamp: number;
  accuracy?: number;
}

export interface TrackingState {
  isTracking: boolean;
  track: TrackPoint[];
  currentPosition: TrackPoint | null;
  error: GeolocationPositionError | null;
  distance: number; // in meters
  duration: number; // in seconds
  unsyncedCount: number; // Number of points not yet synced to backend
}

interface UseLocationTrackingOptions {
  enableHighAccuracy?: boolean;
  minDistanceMeters?: number; // Minimum distance to record a new point
}

const defaultOptions: UseLocationTrackingOptions = {
  enableHighAccuracy: true,
  minDistanceMeters: 5, // Only record if moved at least 5 meters
};

// Haversine formula to calculate distance between two points
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

// Calculate total distance of a track
const calculateTotalDistance = (track: TrackPoint[]): number => {
  if (track.length < 2) return 0;

  let total = 0;
  for (let i = 1; i < track.length; i++) {
    total += calculateDistance(
      track[i - 1].latitude,
      track[i - 1].longitude,
      track[i].latitude,
      track[i].longitude
    );
  }
  return total;
};

export const useLocationTracking = (
  options: UseLocationTrackingOptions = {}
) => {
  const mergedOptions = { ...defaultOptions, ...options };
  const watchId = useRef<number | null>(null);
  const startTime = useRef<number | null>(null);
  const lastSyncedIndex = useRef<number>(0);

  const [state, setState] = useState<TrackingState>({
    isTracking: false,
    track: [],
    currentPosition: null,
    error: null,
    distance: 0,
    duration: 0,
    unsyncedCount: 0,
  });

  // Duration timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (state.isTracking && startTime.current) {
      interval = setInterval(() => {
        setState((prev) => ({
          ...prev,
          duration: Math.floor((Date.now() - (startTime.current || 0)) / 1000),
        }));
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [state.isTracking]);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        error: {
          code: 2,
          message: "Geolocation not supported",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError,
      }));
      return;
    }

    startTime.current = Date.now();
    lastSyncedIndex.current = 0;
    setState((prev) => ({
      ...prev,
      isTracking: true,
      track: [],
      distance: 0,
      duration: 0,
      unsyncedCount: 0,
      error: null,
    }));

    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        const newPoint: TrackPoint = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          timestamp: position.timestamp,
          accuracy: position.coords.accuracy,
        };

        setState((prev) => {
          const lastPoint = prev.track[prev.track.length - 1];

          // Check if we've moved enough to record a new point
          if (lastPoint) {
            const dist = calculateDistance(
              lastPoint.latitude,
              lastPoint.longitude,
              newPoint.latitude,
              newPoint.longitude
            );

            if (dist < (mergedOptions.minDistanceMeters || 5)) {
              return { ...prev, currentPosition: newPoint };
            }
          }

          const newTrack = [...prev.track, newPoint];
          return {
            ...prev,
            track: newTrack,
            currentPosition: newPoint,
            distance: calculateTotalDistance(newTrack),
            unsyncedCount: newTrack.length - lastSyncedIndex.current,
          };
        });
      },
      (error) => {
        setState((prev) => ({ ...prev, error }));
      },
      {
        enableHighAccuracy: mergedOptions.enableHighAccuracy,
        maximumAge: 0,
        timeout: 10000,
      }
    );
  }, [mergedOptions.enableHighAccuracy, mergedOptions.minDistanceMeters]);

  const stopTracking = useCallback(() => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    startTime.current = null;
    setState((prev) => ({ ...prev, isTracking: false }));
  }, []);

  const clearTrack = useCallback(() => {
    lastSyncedIndex.current = 0;
    setState((prev) => ({
      ...prev,
      track: [],
      distance: 0,
      duration: 0,
      unsyncedCount: 0,
    }));
  }, []);

  // Get unsynced points for backend sync
  const getUnsyncedPoints = useCallback((): TrackPoint[] => {
    return state.track.slice(lastSyncedIndex.current);
  }, [state.track]);

  // Mark points as synced after successful backend call
  const markAsSynced = useCallback((count: number) => {
    lastSyncedIndex.current += count;
    setState((prev) => ({
      ...prev,
      unsyncedCount: prev.track.length - lastSyncedIndex.current,
    }));
  }, []);

  // Get all unsynced points (for final save)
  const getAllUnsyncedPoints = useCallback((): TrackPoint[] => {
    return state.track.slice(lastSyncedIndex.current);
  }, [state.track]);

  // Initialize track from backend data (for restoring after refresh)
  const initializeTrack = useCallback(
    (
      points: Array<{ latitude: number; longitude: number; timestamp?: string | number | Date; accuracy?: number | null }>,
      runStartTime: Date | string
    ) => {
      if (!navigator.geolocation) {
        setState((prev) => ({
          ...prev,
          error: {
            code: 2,
            message: "Geolocation not supported",
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError,
        }));
        return;
      }

      // Convert backend points to TrackPoint format
      const trackPoints: TrackPoint[] = points.map((p) => ({
        latitude: p.latitude,
        longitude: p.longitude,
        timestamp: p.timestamp ? new Date(p.timestamp).getTime() : Date.now(),
        accuracy: p.accuracy ?? undefined,
      }));

      // Calculate distance from existing points
      const distance = calculateTotalDistance(trackPoints);

      // Set start time for duration calculation
      const startTimeMs = new Date(runStartTime).getTime();
      startTime.current = startTimeMs;

      // All existing points are already synced to backend
      lastSyncedIndex.current = trackPoints.length;

      // Calculate current duration
      const currentDuration = Math.floor((Date.now() - startTimeMs) / 1000);

      // Set initial state with restored data
      setState({
        isTracking: true,
        track: trackPoints,
        currentPosition: trackPoints.length > 0 ? trackPoints[trackPoints.length - 1] : null,
        error: null,
        distance,
        duration: currentDuration,
        unsyncedCount: 0,
      });

      // Start watching for new positions
      watchId.current = navigator.geolocation.watchPosition(
        (position) => {
          const newPoint: TrackPoint = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            timestamp: position.timestamp,
            accuracy: position.coords.accuracy,
          };

          setState((prev) => {
            const lastPoint = prev.track[prev.track.length - 1];

            // Check if we've moved enough to record a new point
            if (lastPoint) {
              const dist = calculateDistance(
                lastPoint.latitude,
                lastPoint.longitude,
                newPoint.latitude,
                newPoint.longitude
              );

              if (dist < (mergedOptions.minDistanceMeters || 5)) {
                return { ...prev, currentPosition: newPoint };
              }
            }

            const newTrack = [...prev.track, newPoint];
            return {
              ...prev,
              track: newTrack,
              currentPosition: newPoint,
              distance: calculateTotalDistance(newTrack),
              unsyncedCount: newTrack.length - lastSyncedIndex.current,
            };
          });
        },
        (error) => {
          setState((prev) => ({ ...prev, error }));
        },
        {
          enableHighAccuracy: mergedOptions.enableHighAccuracy,
          maximumAge: 0,
          timeout: 10000,
        }
      );
    },
    [mergedOptions.enableHighAccuracy, mergedOptions.minDistanceMeters]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  return {
    ...state,
    startTracking,
    stopTracking,
    clearTrack,
    getUnsyncedPoints,
    markAsSynced,
    getAllUnsyncedPoints,
    initializeTrack,
  };
};
