'use client';

import { useEffect, useRef } from 'react';

interface Point {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  distance?: number;
}

interface BufferZone {
  center: { lat: number; lng: number };
  radius: number;
  name: string;
  fillColor?: string;
  strokeColor?: string;
}

interface MapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  points?: Point[];
  searchCenter?: { lat: number; lng: number };
  searchRadius?: number;
  noFlyZone?: Array<{ lat: number; lng: number }>;
  flightRoutes?: Array<{ name: string; path: Array<{ lat: number; lng: number }>; intersects?: boolean }>;
  bufferZones?: BufferZone[];
}

export default function MapView({
  center,
  zoom = 13,
  points = [],
  searchCenter,
  searchRadius,
  noFlyZone,
  flightRoutes = [],
  bufferZones = [],
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const circleRef = useRef<google.maps.Circle | null>(null);
  const polygonRef = useRef<google.maps.Polygon | null>(null);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const bufferCirclesRef = useRef<google.maps.Circle[]>([]);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      console.error('Google Maps API key is not set');
      return;
    }

    // Load Google Maps API
    if (!window.google) {
      // Check if script is already in the document
      const existingScript = document.querySelector(
        'script[src^="https://maps.googleapis.com/maps/api/js"]'
      );

      if (!existingScript) {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry`;
        script.async = true;
        script.defer = true;
        script.onload = initMap;
        document.head.appendChild(script);
      } else {
        // Script exists but not loaded yet, wait for it
        existingScript.addEventListener('load', initMap);
      }
    } else {
      initMap();
    }

    function initMap() {
      if (!mapRef.current) return;

      const map = new google.maps.Map(mapRef.current, {
        center,
        zoom,
        mapTypeId: 'roadmap',
      });

      googleMapRef.current = map;
      updateMapContent();
    }
  }, [center, zoom]);

  useEffect(() => {
    if (googleMapRef.current) {
      updateMapContent();
    }
  }, [points, searchCenter, searchRadius, noFlyZone, flightRoutes, bufferZones]);

  function updateMapContent() {
    if (!googleMapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Clear existing circle
    if (circleRef.current) {
      circleRef.current.setMap(null);
      circleRef.current = null;
    }

    // Clear existing polygon
    if (polygonRef.current) {
      polygonRef.current.setMap(null);
      polygonRef.current = null;
    }

    // Clear existing polylines
    polylinesRef.current.forEach(polyline => polyline.setMap(null));
    polylinesRef.current = [];

    // Clear existing buffer circles
    bufferCirclesRef.current.forEach(circle => circle.setMap(null));
    bufferCirclesRef.current = [];

    // Add takeoff point markers
    points.forEach(point => {
      const marker = new google.maps.Marker({
        position: { lat: point.latitude, lng: point.longitude },
        map: googleMapRef.current!,
        title: `${point.name}${point.distance !== undefined ? ` (${point.distance.toFixed(0)}m)` : ''}`,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#4285F4',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });

      const infoWindow = new google.maps.InfoWindow({
        content: `<div style="padding: 8px;">
          <strong>${point.name}</strong><br/>
          緯度: ${point.latitude.toFixed(6)}<br/>
          経度: ${point.longitude.toFixed(6)}
          ${point.distance !== undefined ? `<br/>距離: ${point.distance.toFixed(0)}m` : ''}
        </div>`,
      });

      marker.addListener('click', () => {
        infoWindow.open(googleMapRef.current!, marker);
      });

      markersRef.current.push(marker);
    });

    // Add search circle
    if (searchCenter && searchRadius) {
      const circle = new google.maps.Circle({
        center: searchCenter,
        radius: searchRadius,
        map: googleMapRef.current,
        fillColor: '#4285F4',
        fillOpacity: 0.1,
        strokeColor: '#4285F4',
        strokeOpacity: 0.5,
        strokeWeight: 2,
      });

      circleRef.current = circle;

      // Add center marker
      new google.maps.Marker({
        position: searchCenter,
        map: googleMapRef.current,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 5,
          fillColor: '#EA4335',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 1,
        },
      });
    }

    // Add no-fly zone polygon
    if (noFlyZone && noFlyZone.length > 0) {
      const polygon = new google.maps.Polygon({
        paths: noFlyZone,
        map: googleMapRef.current,
        fillColor: '#EA4335',
        fillOpacity: 0.2,
        strokeColor: '#EA4335',
        strokeOpacity: 0.8,
        strokeWeight: 2,
      });

      polygonRef.current = polygon;
    }

    // Add flight routes
    flightRoutes.forEach(route => {
      const polyline = new google.maps.Polyline({
        path: route.path,
        map: googleMapRef.current!,
        strokeColor: route.intersects ? '#EA4335' : '#34A853',
        strokeOpacity: route.intersects ? 1.0 : 0.8,
        strokeWeight: route.intersects ? 4 : 3,
      });

      polylinesRef.current.push(polyline);

      // Add route name label at the start
      if (route.path.length > 0) {
        const startMarker = new google.maps.Marker({
          position: route.path[0],
          map: googleMapRef.current!,
          label: {
            text: route.name,
            color: route.intersects ? '#EA4335' : '#34A853',
            fontSize: '12px',
            fontWeight: 'bold',
          },
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 0,
          },
        });

        markersRef.current.push(startMarker);
      }
    });

    // Add buffer zones
    bufferZones.forEach(buffer => {
      const circle = new google.maps.Circle({
        center: buffer.center,
        radius: buffer.radius,
        map: googleMapRef.current!,
        fillColor: buffer.fillColor || '#FBBC04',
        fillOpacity: 0.15,
        strokeColor: buffer.strokeColor || '#FBBC04',
        strokeOpacity: 0.6,
        strokeWeight: 2,
      });

      bufferCirclesRef.current.push(circle);

      // Add label marker for buffer zone
      const labelMarker = new google.maps.Marker({
        position: buffer.center,
        map: googleMapRef.current!,
        label: {
          text: buffer.name,
          color: buffer.strokeColor || '#FBBC04',
          fontSize: '11px',
          fontWeight: 'bold',
        },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 0,
        },
      });

      markersRef.current.push(labelMarker);
    });
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="w-full h-[500px] bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
        <div className="text-center p-6">
          <p className="text-red-600 dark:text-red-400 font-semibold mb-2">
            Google Maps API キーが設定されていません
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            .env.local に NEXT_PUBLIC_GOOGLE_MAPS_API_KEY を設定してください
          </p>
        </div>
      </div>
    );
  }

  return <div ref={mapRef} className="w-full h-[500px] rounded-lg shadow-lg" />;
}
