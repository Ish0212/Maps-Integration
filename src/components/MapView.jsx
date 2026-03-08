import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

const CAMPUS_CENTER = [32.985, -96.75];

// Bounds to restrict map to UT Dallas campus only (prevents panning outside)
const CAMPUS_BOUNDS = L.latLngBounds(
  [32.98, -96.755],   // SW corner
  [32.992, -96.745]   // NE corner
);

// Fix default marker icon in Webpack/Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function createCircleIcon(color) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<span style="
      width: 16px; height: 16px; border-radius: 50%;
      background: ${color}; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);
      display: block; margin-left: -8px; margin-top: -8px;
    "></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

const OPEN_ICON = createCircleIcon('#22c55e');
const OCCUPIED_ICON = createCircleIcon('#ef4444');
const USER_ICON = createCircleIcon('#3b82f6');

function buildPopupContent(building) {
  const rooms = building.rooms || [];
  const openRooms = rooms.filter((r) => r.available !== false);
  const roomList = rooms
    .slice(0, 8)
    .map((r) => {
      const id = `${building.building}-${r.room}`;
      const status = r.available === false ? 'Occupied' : 'Open';
      const statusBg = r.available === false ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)';
      const statusColor = r.available === false ? '#dc2626' : '#16a34a';
      return `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <span style="color:#2563eb;font-weight:500;">${r.room}</span> (cap: ${r.capacity || '—'})
          <span style="font-size:11px;padding:2px 6px;border-radius:4px;background:${statusBg};color:${statusColor};font-weight:500;">${status}</span>
          ${r.distance ? `<span style="font-size:11px;color:#94a3b8;">${r.distance}</span>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <div style="font-family:system-ui,sans-serif;padding:8px;min-width:220px;max-width:320px;color:#1e293b;font-size:14px;">
      <h3 style="font-size:15px;font-weight:600;margin:0 0 4px;color:#0f172a;">${building.building} - ${building.name || building.building}</h3>
      <p style="color:#64748b;font-size:13px;margin:0 0 8px;">${openRooms.length} open / ${rooms.length} rooms</p>
      <div>${roomList}</div>
      ${rooms.length > 8 ? `<p style="margin-top:6px;font-size:12px;color:#64748b;">+${rooms.length - 8} more rooms</p>` : ''}
    </div>
  `;
}

export default function MapView({
  buildings,
  userLocation,
  selectedRoom,
  onRoomSelect,
  onMapReady,
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const [mapError, setMapError] = useState(null);

  useEffect(() => {
    if (!mapRef.current) return;

    try {
      const map = L.map(mapRef.current).setView(CAMPUS_CENTER, 16);

      // Restrict map to campus: no panning outside, limited zoom
      map.setMaxBounds(CAMPUS_BOUNDS);
      map.setMinZoom(15);
      map.setMaxZoom(19);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      mapInstanceRef.current = map;
      onMapReady?.(map);
      setMapError(null);

      return () => {
        map.remove();
        mapInstanceRef.current = null;
      };
    } catch (err) {
      setMapError(err?.message || 'Failed to load map');
    }
  }, [onMapReady]);

  // User location marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userLocation) return;

    const latLng = [userLocation.lat, userLocation.lng];
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }
    const marker = L.marker(latLng, { icon: USER_ICON }).addTo(map);
    marker.bindTooltip('Your location', { permanent: false });
    userMarkerRef.current = marker;

    return () => {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
    };
  }, [userLocation]);

  // Building markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !buildings.length) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    buildings.forEach((b) => {
      const roomCount = (b.rooms || []).length;
      const openCount = (b.rooms || []).filter((r) => r.available !== false).length;
      const isOpen = openCount > 0;
      const icon = isOpen ? OPEN_ICON : OCCUPIED_ICON;

      const marker = L.marker([b.lat, b.lng], { icon }).addTo(map);
      marker.bindTooltip(`${b.building}: ${openCount} open / ${roomCount} rooms`, { permanent: false });
      marker.bindPopup(buildPopupContent(b), { maxWidth: 320 });

      markersRef.current.push(marker);
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [buildings, onRoomSelect]);

  return (
    <div className="map-wrapper">
      <div ref={mapRef} className="map-container" aria-label="UT Dallas campus map" />
      {mapError && (
        <div className="map-error" role="alert">
          {mapError}
        </div>
      )}
    </div>
  );
}
