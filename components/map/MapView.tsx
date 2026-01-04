"use client";

import { useEffect, useRef, useCallback } from "react";
import * as maptilersdk from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface Runner {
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

interface MapViewProps {
  apiKey: string;
  userLocation?: Coordinate | null;
  track?: Coordinate[];
  runners?: Runner[];
  initialZoom?: number;
  userLocationZoom?: number;
  trackColor?: string;
  trackWidth?: number;
}

const ROUTE_SOURCE_ID = "route-source";
const ROUTE_LAYER_ID = "route-layer";

// Generate a consistent color from a string (name/id)
const stringToColor = (str: string): string => {
  const colors = [
    "#f97316", // orange
    "#eab308", // yellow
    "#22c55e", // green
    "#14b8a6", // teal
    "#06b6d4", // cyan
    "#3b82f6", // blue
    "#8b5cf6", // violet
    "#d946ef", // fuchsia
    "#ec4899", // pink
    "#ef4444", // red
  ];
  
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
};

// Get initials from name
const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (parts[0]?.substring(0, 2) || "??").toUpperCase();
};

// Format distance for tooltip
const formatDistanceShort = (meters: number): string => {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
};

// Format duration for tooltip
const formatDurationShort = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const MapView = ({
  apiKey,
  userLocation,
  track = [],
  runners = [],
  initialZoom = 2,
  userLocationZoom = 14,
  trackColor = "#ef4444",
  trackWidth = 4,
}: MapViewProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maptilersdk.Map | null>(null);
  const userMarker = useRef<maptilersdk.Marker | null>(null);
  const startMarker = useRef<maptilersdk.Marker | null>(null);
  const endMarker = useRef<maptilersdk.Marker | null>(null);
  const runnerMarkers = useRef<Map<string, maptilersdk.Marker>>(new Map());
  const hasFlownToUser = useRef(false);
  const isMapLoaded = useRef(false);

  // Create user location marker element
  const createUserMarkerElement = useCallback(() => {
    const el = document.createElement("div");
    el.className = "user-location-marker";
    el.innerHTML = `
      <div class="user-marker-pulse"></div>
      <div class="user-marker-dot"></div>
    `;
    return el;
  }, []);

  // Create start marker element
  const createStartMarkerElement = useCallback(() => {
    const el = document.createElement("div");
    el.className = "track-marker start-marker";
    el.innerHTML = `
      <div class="marker-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#22c55e" stroke="white" stroke-width="2"/>
          <path d="M8 12l3 3 5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
    `;
    return el;
  }, []);

  // Create end marker element
  const createEndMarkerElement = useCallback(() => {
    const el = document.createElement("div");
    el.className = "track-marker end-marker";
    el.innerHTML = `
      <div class="marker-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#ef4444" stroke="white" stroke-width="2"/>
          <rect x="8" y="8" width="8" height="8" rx="1" fill="white"/>
        </svg>
      </div>
    `;
    return el;
  }, []);

  // Create runner avatar marker element
  const createRunnerMarkerElement = useCallback((runner: Runner) => {
    const color = stringToColor(runner.user.id);
    const initials = getInitials(runner.user.name);
    const distance = formatDistanceShort(runner.stats.distance);
    const duration = formatDurationShort(runner.stats.duration);
    
    const el = document.createElement("div");
    el.className = "runner-marker";
    el.innerHTML = `
      <div class="runner-avatar" style="background-color: ${color};">
        <span class="runner-initials">${initials}</span>
        <div class="runner-pulse" style="background-color: ${color};"></div>
      </div>
      <div class="runner-tooltip">
        <div class="runner-name">${runner.user.name}</div>
        <div class="runner-stats">${distance} • ${duration}</div>
      </div>
    `;
    return el;
  }, []);

  // Initialize map
  useEffect(() => {
    if (map.current) return;

    maptilersdk.config.apiKey = apiKey;

    if (mapContainer.current) {
      map.current = new maptilersdk.Map({
        container: mapContainer.current,
        style: maptilersdk.MapStyle.STREETS,
        center: [0, 20],
        zoom: initialZoom,
      });

      map.current.on("load", () => {
        isMapLoaded.current = true;
      });
    }

    // Capture refs for cleanup
    const currentRunnerMarkers = runnerMarkers.current;
    
    return () => {
      if (userMarker.current) {
        userMarker.current.remove();
        userMarker.current = null;
      }
      if (startMarker.current) {
        startMarker.current.remove();
        startMarker.current = null;
      }
      if (endMarker.current) {
        endMarker.current.remove();
        endMarker.current = null;
      }
      // Clean up runner markers
      currentRunnerMarkers.forEach((marker) => marker.remove());
      currentRunnerMarkers.clear();
      
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
      hasFlownToUser.current = false;
      isMapLoaded.current = false;
    };
  }, [apiKey, initialZoom]);

  // Handle user location updates
  useEffect(() => {
    if (!map.current || !userLocation) return;

    const { longitude, latitude } = userLocation;

    // Update or create marker
    if (userMarker.current) {
      userMarker.current.setLngLat([longitude, latitude]);
    } else {
      userMarker.current = new maptilersdk.Marker({
        element: createUserMarkerElement(),
      })
        .setLngLat([longitude, latitude])
        .addTo(map.current);
    }

    // Fly to user location only once
    if (!hasFlownToUser.current) {
      map.current.flyTo({
        center: [longitude, latitude],
        zoom: userLocationZoom,
        duration: 2000,
        essential: true,
      });
      hasFlownToUser.current = true;
    }
  }, [userLocation, userLocationZoom, createUserMarkerElement]);

  // Handle track updates - draw route line only
  useEffect(() => {
    if (!map.current) return;

    const updateTrack = () => {
      if (!map.current) return;

      const coordinates = track.map((point) => [point.longitude, point.latitude]);

      // Update or add route line source
      const source = map.current.getSource(ROUTE_SOURCE_ID) as maptilersdk.GeoJSONSource | undefined;

      if (source) {
        source.setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: coordinates,
          },
        });
      } else if (coordinates.length >= 2) {
        // Add source and layer if they don't exist
        map.current.addSource(ROUTE_SOURCE_ID, {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: coordinates,
            },
          },
        });

        map.current.addLayer({
          id: ROUTE_LAYER_ID,
          type: "line",
          source: ROUTE_SOURCE_ID,
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": trackColor,
            "line-width": trackWidth,
            "line-opacity": 0.9,
          },
        });
      }

      // Update start marker
      if (track.length > 0) {
        const startPoint = track[0];
        if (startMarker.current) {
          startMarker.current.setLngLat([startPoint.longitude, startPoint.latitude]);
        } else {
          startMarker.current = new maptilersdk.Marker({
            element: createStartMarkerElement(),
          })
            .setLngLat([startPoint.longitude, startPoint.latitude])
            .addTo(map.current);
        }
      }

      // Update end marker (only if different from start)
      if (track.length > 1) {
        const endPoint = track[track.length - 1];
        if (endMarker.current) {
          endMarker.current.setLngLat([endPoint.longitude, endPoint.latitude]);
        } else {
          endMarker.current = new maptilersdk.Marker({
            element: createEndMarkerElement(),
          })
            .setLngLat([endPoint.longitude, endPoint.latitude])
            .addTo(map.current);
        }
      }
    };

    // Wait for map to load before adding layers
    if (isMapLoaded.current) {
      updateTrack();
    } else {
      map.current.on("load", updateTrack);
    }
  }, [track, trackColor, trackWidth, createStartMarkerElement, createEndMarkerElement]);

  // Clear track markers when track is cleared
  useEffect(() => {
    if (track.length === 0) {
      if (startMarker.current) {
        startMarker.current.remove();
        startMarker.current = null;
      }
      if (endMarker.current) {
        endMarker.current.remove();
        endMarker.current = null;
      }
      // Remove route layer and source
      if (map.current && isMapLoaded.current) {
        if (map.current.getLayer(ROUTE_LAYER_ID)) {
          map.current.removeLayer(ROUTE_LAYER_ID);
        }
        if (map.current.getSource(ROUTE_SOURCE_ID)) {
          map.current.removeSource(ROUTE_SOURCE_ID);
        }
      }
    }
  }, [track.length]);

  // Handle runner markers
  useEffect(() => {
    if (!map.current || !isMapLoaded.current) return;

    const currentRunnerIds = new Set(runners.map((r) => r.runId));
    
    // Remove markers for runners no longer in the list
    runnerMarkers.current.forEach((marker, runId) => {
      if (!currentRunnerIds.has(runId)) {
        marker.remove();
        runnerMarkers.current.delete(runId);
      }
    });

    // Add or update markers for current runners
    runners.forEach((runner) => {
      if (!runner.currentLocation) return;

      const existingMarker = runnerMarkers.current.get(runner.runId);
      
      if (existingMarker) {
        // Update position
        existingMarker.setLngLat([
          runner.currentLocation.longitude,
          runner.currentLocation.latitude,
        ]);
        
        // Update tooltip content
        const el = existingMarker.getElement();
        const tooltip = el.querySelector(".runner-tooltip");
        if (tooltip) {
          const statsEl = tooltip.querySelector(".runner-stats");
          if (statsEl) {
            statsEl.textContent = `${formatDistanceShort(runner.stats.distance)} • ${formatDurationShort(runner.stats.duration)}`;
          }
        }
      } else {
        // Create new marker
        const marker = new maptilersdk.Marker({
          element: createRunnerMarkerElement(runner),
        })
          .setLngLat([
            runner.currentLocation.longitude,
            runner.currentLocation.latitude,
          ])
          .addTo(map.current!);
        
        runnerMarkers.current.set(runner.runId, marker);
      }
    });
  }, [runners, createRunnerMarkerElement]);

  return (
    <>
      <style jsx global>{`
        .user-location-marker {
          position: relative;
          width: 24px;
          height: 24px;
        }

        .user-marker-dot {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 14px;
          height: 14px;
          background: #4285f4;
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
          z-index: 2;
        }

        .user-marker-pulse {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 40px;
          height: 40px;
          background: rgba(66, 133, 244, 0.2);
          border-radius: 50%;
          animation: pulse 2s ease-out infinite;
          z-index: 1;
        }

        @keyframes pulse {
          0% {
            transform: translate(-50%, -50%) scale(0.5);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.5);
            opacity: 0;
          }
        }

        .track-marker {
          cursor: pointer;
        }

        .track-marker .marker-icon {
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
        }

        /* Runner avatar markers */
        .runner-marker {
          position: relative;
          width: 32px;
          height: 32px;
          cursor: pointer;
        }

        .runner-avatar {
          position: absolute;
          top: 0;
          left: 0;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid white;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          z-index: 2;
        }

        .runner-initials {
          color: white;
          font-size: 12px;
          font-weight: 600;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
        }

        .runner-pulse {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 48px;
          height: 48px;
          border-radius: 50%;
          opacity: 0.3;
          animation: runner-pulse 2s ease-out infinite;
          z-index: 1;
        }

        @keyframes runner-pulse {
          0% {
            transform: translate(-50%, -50%) scale(0.8);
            opacity: 0.3;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.5);
            opacity: 0;
          }
        }

        .runner-tooltip {
          position: absolute;
          bottom: 40px;
          left: 50%;
          transform: translateX(-50%);
          background: white;
          padding: 8px 12px;
          border-radius: 8px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s ease;
          z-index: 100;
        }

        .runner-tooltip::after {
          content: "";
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          border: 6px solid transparent;
          border-top-color: white;
        }

        .runner-marker:hover .runner-tooltip {
          opacity: 1;
        }

        .runner-name {
          font-size: 13px;
          font-weight: 600;
          color: #1e293b;
        }

        .runner-stats {
          font-size: 11px;
          color: #64748b;
          margin-top: 2px;
        }
      `}</style>
      <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
    </>
  );
};

export default MapView;
