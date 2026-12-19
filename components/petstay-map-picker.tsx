"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import "leaflet/dist/leaflet.css";

export type Coordinates = { lat: number; lng: number };

const thailandCenter: Coordinates = { lat: 13.7563, lng: 100.5018 };

type PetStayMapPickerProps = {
  initialCoordinates: Coordinates | null;
  onPick: (coordinates: Coordinates) => void;
  onInvalidPick: () => void;
};

export function PetStayMapPicker({ initialCoordinates, onPick, onInvalidPick }: PetStayMapPickerProps) {
  const mapElement = useRef<HTMLDivElement>(null);
  const onPickRef = useRef(onPick);
  const onInvalidPickRef = useRef(onInvalidPick);
  const initialCoordinatesRef = useRef(initialCoordinates);

  useEffect(() => { onPickRef.current = onPick; }, [onPick]);
  useEffect(() => { onInvalidPickRef.current = onInvalidPick; }, [onInvalidPick]);

  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | undefined;
    let marker: LeafletMarker | undefined;
    let resizeFrame = 0;

    void import("leaflet").then((L) => {
      if (disposed || !mapElement.current) return;

      const start = initialCoordinatesRef.current ?? thailandCenter;
      map = L.map(mapElement.current, { scrollWheelZoom: true }).setView(
        [start.lat, start.lng],
        initialCoordinatesRef.current ? 13 : 6,
      );

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: "petstay-map-marker",
        html: '<span aria-hidden="true"></span>',
        iconSize: [28, 36],
        iconAnchor: [14, 34],
      });

      const pick = (coordinates: Coordinates) => {
        onPickRef.current(coordinates);
        if (marker) marker.setLatLng([coordinates.lat, coordinates.lng]);
        else marker = L.marker([coordinates.lat, coordinates.lng], { icon: pinIcon }).addTo(map!);
      };

      if (initialCoordinatesRef.current) pick(initialCoordinatesRef.current);
      map.on("click", (event) => {
        const coordinates = { lat: event.latlng.lat, lng: event.latlng.lng };
        if (coordinates.lat < 5.5 || coordinates.lat > 20.7 || coordinates.lng < 97.2 || coordinates.lng > 105.8) {
          onInvalidPickRef.current();
          return;
        }
        pick(coordinates);
      });
      resizeFrame = requestAnimationFrame(() => map?.invalidateSize());
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(resizeFrame);
      map?.remove();
    };
  }, []);

  return <div ref={mapElement} className="petstay-map-picker h-[min(55vh,440px)] min-h-[300px] w-full rounded-2xl" aria-label="Click the map to choose a hotel search location" />;
}
