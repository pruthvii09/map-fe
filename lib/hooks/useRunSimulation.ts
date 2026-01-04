"use client";

import { useState, useCallback, useRef } from "react";

export interface SimulatedPoint {
  latitude: number;
  longitude: number;
}

interface UseRunSimulationOptions {
  /** Interval between points in ms */
  intervalMs?: number;
  /** Total points to generate */
  totalPoints?: number;
}

const defaultOptions: UseRunSimulationOptions = {
  intervalMs: 300,
  totalPoints: 60,
};

/**
 * Generates a realistic running route around a starting point
 */
const generateRunningRoute = (
  startLat: number,
  startLng: number,
  totalPoints: number
): SimulatedPoint[] => {
  const points: SimulatedPoint[] = [];
  
  // Create a loop route (out and back with slight variation)
  // Each point is roughly 10-15 meters apart
  const metersPerPoint = 12;
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((startLat * Math.PI) / 180);
  
  const deltaLat = metersPerPoint / metersPerDegLat;
  const deltaLng = metersPerPoint / metersPerDegLng;

  let currentLat = startLat;
  let currentLng = startLng;
  
  // Random starting direction
  let direction = Math.random() * Math.PI * 2;
  const turnRate = 0.15; // How much direction changes each step
  
  // Go out for half the points
  const outPoints = Math.floor(totalPoints / 2);
  
  for (let i = 0; i < outPoints; i++) {
    points.push({ latitude: currentLat, longitude: currentLng });
    
    // Add some randomness to direction (simulating turns in a path)
    direction += (Math.random() - 0.5) * turnRate;
    
    currentLat += Math.sin(direction) * deltaLat;
    currentLng += Math.cos(direction) * deltaLng;
  }
  
  // Turn around and head back (with slightly different path)
  direction += Math.PI + (Math.random() - 0.5) * 0.5; // Turn around with variation
  
  for (let i = outPoints; i < totalPoints - 1; i++) {
    points.push({ latitude: currentLat, longitude: currentLng });
    
    // Gradually steer back towards start
    const toStartLat = startLat - currentLat;
    const toStartLng = startLng - currentLng;
    const toStartDir = Math.atan2(toStartLat, toStartLng);
    
    // Blend current direction with direction to start
    const remainingPoints = totalPoints - i;
    const blendFactor = Math.min(0.3, 1 / remainingPoints);
    direction = direction * (1 - blendFactor) + toStartDir * blendFactor;
    
    // Add slight randomness
    direction += (Math.random() - 0.5) * turnRate * 0.5;
    
    currentLat += Math.sin(direction) * deltaLat;
    currentLng += Math.cos(direction) * deltaLng;
  }
  
  // End at start point (completing the loop)
  points.push({ latitude: startLat, longitude: startLng });
  
  return points;
};

export const useRunSimulation = (options: UseRunSimulationOptions = {}) => {
  const mergedOptions = { ...defaultOptions, ...options };
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulatedTrack, setSimulatedTrack] = useState<SimulatedPoint[]>([]);
  const [simulatedDistance, setSimulatedDistance] = useState(0);
  const [simulatedDuration, setSimulatedDuration] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const routeRef = useRef<SimulatedPoint[]>([]);
  const currentIndexRef = useRef(0);

  // Haversine distance calculation
  const calculateDistance = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    const R = 6371e3;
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

  const startSimulation = useCallback(
    (startLat: number, startLng: number) => {
      // Generate the full route
      routeRef.current = generateRunningRoute(
        startLat,
        startLng,
        mergedOptions.totalPoints || 60
      );
      currentIndexRef.current = 0;
      setSimulatedTrack([]);
      setSimulatedDistance(0);
      setSimulatedDuration(0);
      setIsSimulating(true);

      // Animate adding points one by one
      intervalRef.current = setInterval(() => {
        if (currentIndexRef.current >= routeRef.current.length) {
          // Simulation complete
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          setIsSimulating(false);
          return;
        }

        const newPoint = routeRef.current[currentIndexRef.current];
        
        setSimulatedTrack((prev) => {
          const newTrack = [...prev, newPoint];
          
          // Calculate total distance
          if (newTrack.length >= 2) {
            let total = 0;
            for (let i = 1; i < newTrack.length; i++) {
              total += calculateDistance(
                newTrack[i - 1].latitude,
                newTrack[i - 1].longitude,
                newTrack[i].latitude,
                newTrack[i].longitude
              );
            }
            setSimulatedDistance(total);
          }
          
          return newTrack;
        });

        // Update duration (simulated time per point ~3 seconds of running)
        setSimulatedDuration((prev) => prev + 3);
        currentIndexRef.current++;
      }, mergedOptions.intervalMs);
    },
    [mergedOptions.intervalMs, mergedOptions.totalPoints]
  );

  const stopSimulation = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsSimulating(false);
  }, []);

  const clearSimulation = useCallback(() => {
    stopSimulation();
    setSimulatedTrack([]);
    setSimulatedDistance(0);
    setSimulatedDuration(0);
    routeRef.current = [];
    currentIndexRef.current = 0;
  }, [stopSimulation]);

  return {
    isSimulating,
    simulatedTrack,
    simulatedDistance,
    simulatedDuration,
    startSimulation,
    stopSimulation,
    clearSimulation,
  };
};

