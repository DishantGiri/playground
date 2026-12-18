"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GeoJSON, MapContainer, Polyline, useMap } from "react-leaflet";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { LatLngBoundsExpression, Map as LeafletMap, PathOptions } from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  AlertTriangle,
  Compass,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  ISO_ALPHA2_TO_NUMERIC,
  NATURAL_EARTH_ATTRIBUTION,
  computePrimaryCountryBounds,
  findCountryFeatureByIso,
  loadWorldCountriesGeoJson,
} from "@/lib/games/countryGeo";
import { useGameReducedMotion } from "@/components/game/GameMotion";

interface CountryGeoMapProps {
  targetCode: string;
  targetName: string;
  targetFlag: string;
  isAnswered: boolean;
  isCorrect: boolean;
}

const GRATICULE_LAT = [-60, -30, 0, 30, 60];
const GRATICULE_LON = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];

function MapViewportController({
  bounds,
  reducedMotion,
  onMapReady,
}: {
  bounds: LatLngBoundsExpression;
  reducedMotion: boolean;
  onMapReady: (map: LeafletMap) => void;
}) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);

  useEffect(() => {
    map.fitBounds(bounds, {
      padding: [24, 24],
      animate: !reducedMotion,
      duration: reducedMotion ? 0 : 0.45,
      maxZoom: 7,
    });
  }, [bounds, map, reducedMotion]);

  // Keep Leaflet crisp across responsive layout or orientation shifts
  useEffect(() => {
    const container = map.getContainer();
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  return null;
}

export function CountryGeoMap({
  targetCode,
  targetName,
  targetFlag,
  isAnswered,
  isCorrect,
}: CountryGeoMapProps) {
  const [geoCollection, setGeoCollection] = useState<FeatureCollection<Geometry> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [reloadNonce, setReloadNonce] = useState(0);
  const mapRef = useRef<LeafletMap | null>(null);
  const reducedMotion = useGameReducedMotion();

  useEffect(() => {
    let cancelled = false;
    void loadWorldCountriesGeoJson()
      .then((collection) => {
        if (cancelled) return;
        setGeoCollection(collection);
        setLoadError(null);
        setIsLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError("Unable to load geographic boundary dataset.");
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  const targetNumericId = ISO_ALPHA2_TO_NUMERIC[targetCode.toUpperCase()] ?? "";

  const targetFeature = useMemo(() => {
    if (!geoCollection) return null;
    return findCountryFeatureByIso(geoCollection.features, targetCode);
  }, [geoCollection, targetCode]);

  const targetBounds = useMemo(() => {
    if (!targetFeature) return null;
    return computePrimaryCountryBounds(targetFeature.geometry);
  }, [targetFeature]);

  const handleMapReady = useCallback((map: LeafletMap) => {
    mapRef.current = map;
  }, []);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn(1, { animate: !reducedMotion });
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut(1, { animate: !reducedMotion });
  };

  const handleResetView = () => {
    if (!mapRef.current || !targetBounds) return;
    mapRef.current.fitBounds(targetBounds, {
      padding: [24, 24],
      animate: !reducedMotion,
      duration: reducedMotion ? 0 : 0.4,
      maxZoom: 7,
    });
  };

  const styleFeature = useCallback(
    (feat?: Feature<Geometry>): PathOptions => {
      const fid = String(feat?.id ?? "");
      const isTarget = Boolean(targetNumericId && fid === targetNumericId);

      if (isTarget) {
        if (isAnswered) {
          return isCorrect
            ? {
                color: "#6ee7b7",
                weight: 2.5,
                fillColor: "#10b981",
                fillOpacity: 0.62,
              }
            : {
                color: "#fbbf24",
                weight: 2.5,
                fillColor: "#10b981",
                fillOpacity: 0.56,
              };
        }
        return {
          color: "#34d399",
          weight: 2.2,
          fillColor: "#10b981",
          fillOpacity: 0.42,
        };
      }

      return {
        color: "#2b4560",
        weight: 0.9,
        fillColor: "#122133",
        fillOpacity: 0.92,
      };
    },
    [isAnswered, isCorrect, targetNumericId]
  );

  // Loading state
  if (isLoading) {
    return (
      <div
        role="status"
        className="relative aspect-video rounded-3xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center gap-3 p-6 text-slate-300"
      >
        <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" aria-hidden="true" />
        <span className="text-xs font-semibold">Loading geographic map boundaries...</span>
      </div>
    );
  }

  // Error or missing/invalid country geometry fallback (never renders a wrong silhouette)
  if (loadError || !geoCollection || !targetFeature || !targetBounds) {
    return (
      <div
        role="alert"
        className="relative aspect-video rounded-3xl bg-slate-950 border border-rose-500/35 flex flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <AlertTriangle className="w-7 h-7 text-amber-400" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-bold text-white">
            {loadError ?? `Boundary geometry unavailable for code "${targetCode}".`}
          </p>
          <p className="text-xs text-slate-400 max-w-sm">
            Use the clues on screen or retry loading the geographic boundary layer.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError(null);
            setReloadNonce((n) => n + 1);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Retry Map
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[clamp(220px,calc(var(--play-height,calc(100dvh-100px))-270px),520px)] lg:h-full lg:min-h-[220px] rounded-2xl bg-[#07111e] border border-slate-800 overflow-hidden shadow-xl">
      <MapContainer
        center={[20, 0]}
        zoom={3}
        minZoom={2}
        maxZoom={8}
        zoomControl={false}
        attributionControl={false}
        keyboard={true}
        scrollWheelZoom={true}
        touchZoom={true}
        dragging={true}
        worldCopyJump={false}
        maxBounds={[
          [-85, -180],
          [85, 180],
        ]}
        maxBoundsViscosity={0.85}
        style={{ width: "100%", height: "100%", background: "#07111e" }}
        aria-label="Interactive world region map highlighting the mystery country"
      >
        {/* Subtle oceanic graticule grid */}
        {GRATICULE_LAT.map((lat) => (
          <Polyline
            key={`lat-${lat}`}
            positions={[
              [lat, -180],
              [lat, 180],
            ]}
            pathOptions={{
              color: "#152942",
              weight: lat === 0 ? 1.1 : 0.7,
              dashArray: lat === 0 ? undefined : "4 5",
              interactive: false,
            }}
          />
        ))}
        {GRATICULE_LON.map((lon) => (
          <Polyline
            key={`lon-${lon}`}
            positions={[
              [-82, lon],
              [84, lon],
            ]}
            pathOptions={{
              color: "#152942",
              weight: lon === 0 ? 1.1 : 0.7,
              dashArray: lon === 0 ? undefined : "4 5",
              interactive: false,
            }}
          />
        ))}

        {/* Surrounding countries & highlighted mystery country (labels intentionally hidden until answer) */}
        <GeoJSON
          key={`${targetNumericId}-${isAnswered ? "revealed" : "hidden"}`}
          data={geoCollection}
          style={styleFeature}
          interactive={false}
        />

        <MapViewportController
          bounds={targetBounds}
          reducedMotion={reducedMotion}
          onMapReady={handleMapReady}
        />
      </MapContainer>

      {/* Top-left Territory Tag */}
      <div className="pointer-events-none absolute top-3 left-3 z-[400] flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/85 border border-slate-700/70 backdrop-blur-md">
        <Compass className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
        <span className="text-xs font-semibold text-slate-200">
          {isAnswered ? "Confirmed Borders" : "Mystery Territory"}
        </span>
      </div>

      {/* Top-right Accessible Zoom / Pan Reset Controls */}
      <div
        role="group"
        aria-label="Map zoom and reset controls"
        className="absolute top-3 right-3 z-[400] flex items-center gap-1 p-1 rounded-xl bg-slate-900/85 border border-slate-700/70 backdrop-blur-md"
      >
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in map"
          title="Zoom in"
          className="w-8 h-8 rounded-lg grid place-items-center text-slate-200 hover:bg-slate-800 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out map"
          title="Zoom out"
          className="w-8 h-8 rounded-lg grid place-items-center text-slate-200 hover:bg-slate-800 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Recenter map on mystery country"
          title="Recenter view"
          className="w-8 h-8 rounded-lg grid place-items-center text-slate-200 hover:bg-slate-800 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-left Subtle Attribution */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 z-[400] px-2 py-0.5 rounded-md bg-slate-950/75 text-[10px] text-slate-400">
        {NATURAL_EARTH_ATTRIBUTION}
      </div>

      {/* Bottom-right Country Name Reveal (ONLY shown after submission) */}
      {isAnswered && (
        <div className="pointer-events-none absolute bottom-3 right-3 z-[400] flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/95 border border-emerald-500/45 backdrop-blur-md shadow-lg animate-game-pop">
          <span className="text-xl" aria-hidden="true">
            {targetFlag}
          </span>
          <span className="text-xs font-bold text-white">{targetName}</span>
        </div>
      )}
    </div>
  );
}
