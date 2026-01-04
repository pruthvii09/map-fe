"use client";

import { useState, useEffect, useCallback } from "react";

export interface GeolocationState {
  coordinates: {
    latitude: number;
    longitude: number;
  } | null;
  accuracy: number | null;
  error: GeolocationPositionError | null;
  isLoading: boolean;
  isSupported: boolean;
}

interface UseGeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

const defaultOptions: UseGeolocationOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 0,
};

export const useGeolocation = (options: UseGeolocationOptions = {}) => {
  const mergedOptions = { ...defaultOptions, ...options };

  const [state, setState] = useState<GeolocationState>({
    coordinates: null,
    accuracy: null,
    error: null,
    isLoading: true,
    isSupported: typeof navigator !== "undefined" && "geolocation" in navigator,
  });

  const getCurrentPosition = useCallback(() => {
    if (!state.isSupported) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: {
          code: 2,
          message: "Geolocation is not supported by this browser",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError,
      }));
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          coordinates: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
          accuracy: position.coords.accuracy,
          error: null,
          isLoading: false,
          isSupported: true,
        });
      },
      (error) => {
        setState((prev) => ({
          ...prev,
          error,
          isLoading: false,
        }));
      },
      {
        enableHighAccuracy: mergedOptions.enableHighAccuracy,
        timeout: mergedOptions.timeout,
        maximumAge: mergedOptions.maximumAge,
      }
    );
  }, [
    state.isSupported,
    mergedOptions.enableHighAccuracy,
    mergedOptions.timeout,
    mergedOptions.maximumAge,
  ]);

  useEffect(() => {
    if (state.isSupported) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      getCurrentPosition();
    }
  }, []);

  return {
    ...state,
    refresh: getCurrentPosition,
  };
};
