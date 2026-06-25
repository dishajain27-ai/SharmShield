'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Worker, SafeZone } from '../lib/mockData';

interface MapProps {
  workers?: Worker[];
  safeZones?: SafeZone[];
  centerLat: number;
  centerLng: number;
  zoom?: number;
  focusWorkerId?: string | null;
  onWorkerClick?: (workerId: string) => void;
  showRoutingToNearest?: boolean;
  selectedWorkerId?: string | null;
}

export default function Map({
  workers = [],
  safeZones = [],
  centerLat,
  centerLng,
  zoom = 15,
  focusWorkerId = null,
  onWorkerClick,
  showRoutingToNearest = false,
  selectedWorkerId = null
}: MapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);
  const routeLayer = useRef<L.LayerGroup | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    // Create Leaflet map instance
    const map = L.map(mapRef.current, {
      zoomControl: true,
      attributionControl: true
    }).setView([centerLat, centerLng], zoom);

    // CartoDB Dark Matter tile layer for a premium dark interface
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 20
    }).addTo(map);

    mapInstance.current = map;
    markersLayer.current = L.layerGroup().addTo(map);
    routeLayer.current = L.layerGroup().addTo(map);

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // Sync center and zoom
  useEffect(() => {
    if (!mapInstance.current) return;
    mapInstance.current.setView([centerLat, centerLng], zoom);
  }, [centerLat, centerLng, zoom]);

  // Handle markers and routing updates
  useEffect(() => {
    if (!mapInstance.current || !markersLayer.current || !routeLayer.current) return;

    // Clear previous elements
    markersLayer.current.clearLayers();
    routeLayer.current.clearLayers();

    // 1. Plot Safe Zones
    safeZones.forEach((zone) => {
      let iconHtml = '';
      let colorClass = '';

      switch (zone.type) {
        case 'water':
          iconHtml = '🥤';
          colorClass = 'bg-blue-500/20 border-blue-500 text-blue-400';
          break;
        case 'shade':
          iconHtml = '🌳';
          colorClass = 'bg-emerald-500/20 border-emerald-500 text-emerald-400';
          break;
        case 'clinic':
          iconHtml = '🏥';
          colorClass = 'bg-red-500/20 border-red-500 text-red-400';
          break;
      }

      const zoneIcon = L.divIcon({
        className: 'custom-zone-icon',
        html: `
          <div class="h-8 w-8 rounded-full border-2 ${colorClass} flex items-center justify-center text-sm font-semibold shadow-lg shadow-black/50 backdrop-blur-sm transform hover:scale-110 transition-transform">
            ${iconHtml}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const popupContent = `
        <div class="p-1">
          <h4 class="font-bold text-sm text-zinc-100 flex items-center gap-1.5">
            ${zone.type === 'water' ? '🥤' : zone.type === 'shade' ? '🌳' : '🏥'} ${zone.name}
          </h4>
          <p class="text-xs text-zinc-400 mt-1 leading-relaxed">${zone.description}</p>
          <span class="text-[10px] text-orange-400 mt-2 block font-medium">Safe Rest Zone</span>
        </div>
      `;

      L.marker([zone.lat, zone.lng], { icon: zoneIcon })
        .bindPopup(popupContent)
        .addTo(markersLayer.current!);
    });

    // 2. Plot Workers
    workers.forEach((worker) => {
      let pingColor = 'bg-green-500';
      let ringColor = 'border-green-500';
      let bgColor = 'bg-green-500';
      let pulseClass = '';

      if (worker.status === 'sos') {
        pingColor = 'bg-red-500';
        ringColor = 'border-red-500 border-2 scale-125';
        bgColor = 'bg-red-600';
        pulseClass = 'animate-ping';
      } else if (worker.status === 'high-risk' || worker.risk_score >= 75) {
        pingColor = 'bg-amber-500';
        ringColor = 'border-amber-500';
        bgColor = 'bg-amber-500';
        pulseClass = 'animate-pulse';
      }

      const isSelected = selectedWorkerId === worker.id || focusWorkerId === worker.id;

      const workerIcon = L.divIcon({
        className: 'custom-worker-icon',
        html: `
          <div class="relative flex items-center justify-center">
            <span class="absolute inline-flex h-8 w-8 rounded-full ${pingColor} opacity-25 ${pulseClass}"></span>
            <div class="h-6 w-6 rounded-full border border-white ${bgColor} flex items-center justify-center text-[10px] font-bold text-white shadow-lg ${isSelected ? 'ring-4 ring-orange-500 ring-offset-2 ring-offset-zinc-950 scale-125 z-50' : ''}">
              ${worker.name.split(' ').map((n) => n[0]).join('')}
            </div>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const popupContent = `
        <div class="p-1">
          <h4 class="font-bold text-sm text-zinc-100 flex items-center gap-1.5">
            👷 ${worker.name} 
            <span class="text-[10px] font-normal px-1.5 py-0.5 rounded-full ${
              worker.status === 'sos' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
              worker.status === 'high-risk' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
              'bg-green-500/20 text-green-400 border border-green-500/30'
            }">${worker.status.toUpperCase()}</span>
          </h4>
          <p class="text-xs text-zinc-400 mt-1">Role: <strong class="text-zinc-200">${worker.job_type}</strong></p>
          <p class="text-xs text-zinc-400 mt-0.5">Risk Score: <strong class="text-orange-400">${worker.risk_score}/100</strong></p>
          <p class="text-xs text-zinc-400 mt-0.5">Temp/Hum: <strong class="text-zinc-300">${worker.temperature}°C / ${worker.humidity}%</strong></p>
          <p class="text-xs text-zinc-500 mt-1.5 font-mono text-[9px]">Last Update: ${new Date(worker.last_updated).toLocaleTimeString()}</p>
        </div>
      `;

      const marker = L.marker([worker.current_lat, worker.current_lng], { icon: workerIcon })
        .bindPopup(popupContent);

      if (onWorkerClick) {
        marker.on('click', () => {
          onWorkerClick(worker.id);
        });
      }

      marker.addTo(markersLayer.current!);

      // 3. Routing calculation for selected worker/focus worker
      if (showRoutingToNearest && isSelected && safeZones.length > 0) {
        // Find nearest safe zone
        let nearestZone = safeZones[0];
        let minDistance = Infinity;

        safeZones.forEach((zone) => {
          const dx = zone.lat - worker.current_lat;
          const dy = zone.lng - worker.current_lng;
          const dist = Math.sqrt(dx * dx + dy * dy); // Euclidean approximation for small distance
          if (dist < minDistance) {
            minDistance = dist;
            nearestZone = zone;
          }
        });

        // Draw dotted routing line
        const polylinePoints: [number, number][] = [
          [worker.current_lat, worker.current_lng],
          [nearestZone.lat, nearestZone.lng]
        ];

        L.polyline(polylinePoints, {
          color: worker.status === 'sos' ? '#ef4444' : '#f97316',
          weight: 3,
          opacity: 0.8,
          dashArray: '5, 8',
          lineJoin: 'round'
        }).addTo(routeLayer.current!);
      }
    });

  }, [workers, safeZones, selectedWorkerId, focusWorkerId, showRoutingToNearest]);

  return <div ref={mapRef} className="h-full w-full rounded-2xl" />;
}
