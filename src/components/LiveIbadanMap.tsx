"use client";

import { useEffect, useRef } from "react";
import type L from "leaflet";
import { Coordinates } from "@/lib/types";
import { IBADAN_CENTER } from "@/lib/ibadan-zones";

export interface FleetPin {
  id: string;
  label: string;
  status: string;
  coords: Coordinates;
}

interface LiveIbadanMapProps {
  pickup?: Coordinates;
  pickupLabel?: string;
  dropoff?: Coordinates;
  dropoffLabel?: string;
  riderLocation?: Coordinates | null;
  riderLabel?: string;
  fleetPins?: FleetPin[];
  heightClass?: string;
  onSelectPoint?: (coords: Coordinates) => void;
}

export function LiveIbadanMap({
  pickup,
  pickupLabel = "Pickup Point",
  dropoff,
  dropoffLabel = "Drop-off Point",
  riderLocation,
  riderLabel = "FIM Rider",
  fleetPins,
  heightClass = "h-[360px]",
  onSelectPoint,
}: LiveIbadanMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectPoint);
  onSelectRef.current = onSelectPoint;

  // Initialize Leaflet map once on client
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = leaflet.map(containerRef.current, {
        center: [IBADAN_CENTER.lat, IBADAN_CENTER.lng],
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
      if (mapboxToken) {
        leaflet
          .tileLayer(
            `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`,
            {
              tileSize: 512,
              zoomOffset: -1,
              attribution: "© Mapbox © OpenStreetMap",
            }
          )
          .addTo(map);
      } else {
        leaflet
          .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "© OpenStreetMap contributors",
            maxZoom: 19,
          })
          .addTo(map);
      }

      layerGroupRef.current = leaflet.layerGroup().addTo(map);
      mapRef.current = map;

      map.on("click", (e: L.LeafletMouseEvent) => {
        if (onSelectRef.current) {
          onSelectRef.current({
            lat: Number(e.latlng.lat.toFixed(5)),
            lng: Number(e.latlng.lng.toFixed(5)),
          });
        }
      });
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Update markers & route whenever coordinates change
  useEffect(() => {
    let cancelled = false;

    async function syncMarkers() {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !mapRef.current || !layerGroupRef.current) return;

      const group = layerGroupRef.current;
      group.clearLayers();

      const boundsPoints: [number, number][] = [];

      const makePinIcon = (bg: string, border: string, letter: string) =>
        leaflet.divIcon({
          className: "",
          iconSize: [30, 30],
          iconAnchor: [15, 30],
          html: `<div style="width:30px;height:30px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${bg};border:2.5px solid ${border};box-shadow:0 4px 10px rgba(0,0,0,0.22);display:flex;align-items:center;justify-content:center;">
            <span style="transform:rotate(45deg);color:#fff;font-weight:800;font-size:12px;">${letter}</span>
          </div>`,
        });

      const bikeIcon = leaflet.divIcon({
        className: "",
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        html: `<div class="fim-rider-pulse">
          <div class="fim-rider-core" title="${riderLabel}">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="5.5" cy="17.5" r="3.5"/>
              <circle cx="18.5" cy="17.5" r="3.5"/>
              <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2"/>
            </svg>
          </div>
        </div>`,
      });

      if (pickup) {
        leaflet
          .marker([pickup.lat, pickup.lng], {
            icon: makePinIcon("#10513D", "#FDFEF8", "P"),
          })
          .bindPopup(`<strong>Pickup</strong><br/>${pickupLabel}`)
          .addTo(group);
        boundsPoints.push([pickup.lat, pickup.lng]);
      }

      if (dropoff) {
        leaflet
          .marker([dropoff.lat, dropoff.lng], {
            icon: makePinIcon("#A98C47", "#FDFEF8", "D"),
          })
          .bindPopup(`<strong>Drop-off</strong><br/>${dropoffLabel}`)
          .addTo(group);
        boundsPoints.push([dropoff.lat, dropoff.lng]);
      }

      if (pickup && dropoff) {
        leaflet
          .polyline(
            [
              [pickup.lat, pickup.lng],
              [dropoff.lat, dropoff.lng],
            ],
            {
              color: "#10513D",
              weight: 3.5,
              opacity: 0.75,
              dashArray: "8 8",
            }
          )
          .addTo(group);
      }

      if (riderLocation) {
        leaflet
          .marker([riderLocation.lat, riderLocation.lng], { icon: bikeIcon })
          .bindPopup(`<strong>${riderLabel}</strong><br/>Live GPS Signal`)
          .addTo(group);
        boundsPoints.push([riderLocation.lat, riderLocation.lng]);
      }

      if (fleetPins && fleetPins.length > 0) {
        for (const pin of fleetPins) {
          leaflet
            .marker([pin.coords.lat, pin.coords.lng], { icon: bikeIcon })
            .bindPopup(`<strong>${pin.label}</strong><br/>Status: ${pin.status}`)
            .addTo(group);
          boundsPoints.push([pin.coords.lat, pin.coords.lng]);
        }
      }

      if (boundsPoints.length >= 2) {
        mapRef.current.fitBounds(boundsPoints, { padding: [44, 44], maxZoom: 15 });
      } else if (boundsPoints.length === 1) {
        mapRef.current.setView(boundsPoints[0], 14);
      }
    }

    syncMarkers();
    return () => {
      cancelled = true;
    };
  }, [pickup, pickupLabel, dropoff, dropoffLabel, riderLocation, riderLabel, fleetPins]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-fim-border bg-fim-cream-alt ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2">
        {pickup && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-fim-forest shadow-sm border border-fim-border">
            <span className="h-2.5 w-2.5 rounded-full bg-fim-forest" /> Pickup
          </span>
        )}
        {dropoff && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-fim-ink shadow-sm border border-fim-border">
            <span className="h-2.5 w-2.5 rounded-full bg-fim-gold-deep" /> Drop-off
          </span>
        )}
        {riderLocation && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-fim-forest px-2.5 py-1 text-[11px] font-semibold text-fim-cream shadow-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-fim-gold" /> Live Rider GPS
          </span>
        )}
      </div>
    </div>
  );
}
