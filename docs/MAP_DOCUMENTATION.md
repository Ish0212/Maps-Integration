# Map Documentation: Leaflet & Nebula Labs Rooms Integration

This document provides a comprehensive explanation of how the Nestly UT Dallas Study Spot Finder map works, including the Leaflet integration and Nebula Labs rooms API integration.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Dependencies & Setup](#2-dependencies--setup)
3. [Data Flow: From Nebula API to Map](#3-data-flow-from-nebula-api-to-map)
4. [Nebula Labs API Integration](#4-nebula-labs-api-integration)
5. [Leaflet Map Component (`MapView`)](#5-leaflet-map-component-mapview)
6. [Markers and Icons](#6-markers-and-icons)
7. [Filtering and Map Display](#7-filtering-and-map-display)
8. [Geolocation and User Position](#8-geolocation-and-user-position)
9. [Geographic Utilities](#9-geographic-utilities)
10. [Fallback Data](#10-fallback-data)
11. [Complete Code Reference Index](#11-complete-code-reference-index)

---

## 1. Architecture Overview

The map system consists of these components:

| Component | File | Purpose |
|-----------|------|---------|
| **App** | `src/App.jsx` | Orchestrates data fetching, filtering, and state; renders `MapView` and `FilterPanel` |
| **MapView** | `src/components/MapView.jsx` | Leaflet map instance, markers, popups, and user location |
| **FilterPanel** | `src/components/FilterPanel.jsx` | UI for filtering buildings and rooms |
| **Nebula API** | `src/api/nebula.js` | Fetches room data from UTD Nebula API |
| **Buildings data** | `src/data/buildings.js` | Fallback buildings and campus center coordinates |
| **Geo utilities** | `src/utils/geo.js` | Distance calculations (Haversine) and formatting |

Data flows: **Nebula API** → **App** (state) → **FilterPanel** (user input) → **applyFilters()** → **filtered buildings** → **MapView** (markers).

---

## 2. Dependencies & Setup

### Leaflet

Leaflet (v1.9.4) is used for rendering the interactive map.

**Package** (`package.json`):

```json
"leaflet": "^1.9.4"
```

**CSS** (`index.html`, lines 12):

```html
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
```

**Import** (`src/components/MapView.jsx`, line 2):

```jsx
import L from 'leaflet';
```

---

## 3. Data Flow: From Nebula API to Map

High-level flow:

1. **Initial load** – `App.jsx` calls `fetchRooms()` from `nebula.js`.
2. **Fallback** – If the API fails, `FALLBACK_BUILDINGS` from `buildings.js` is used.
3. **Availability** – `computeAvailability()` simulates room availability (until real events API is used).
4. **Filtering** – User filters (building, availability, capacity, distance) are applied via `applyFilters()`.
5. **Display** – `filteredBuildings` is passed to `MapView`, which updates markers.

Relevant code in `src/App.jsx`:

```72:99:src/App.jsx
export default function App() {
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // ...
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRooms();  // Nebula API
      const normalized = Array.isArray(data) ? data : [];
      const withAvailability = computeAvailability(normalized);
      setBuildings(withAvailability);
    } catch (err) {
      setError(err.message);
      const fallback = computeAvailability(
        FALLBACK_BUILDINGS.map((b) => ({ ...b, name: b.name || b.building }))
      );
      setBuildings(fallback);
    } finally {
      setLoading(false);
    }
  }, []);
```

---

## 4. Nebula Labs API Integration

### API Configuration

File: `src/api/nebula.js`

```1:6:src/api/nebula.js
const NEBULA_BASE = 'https://api.utdnebula.com';
const NEBULA_API_KEY = import.meta.env.VITE_NEBULA_API_KEY ?? 'AIzaSyB2zQIwK0gowd-Pkum4SHVzRVK7-PrwlUY';

const nebulaHeaders = {
  'x-api-key': NEBULA_API_KEY,
};
```

- Base URL: `https://api.utdnebula.com`
- API key from `VITE_NEBULA_API_KEY` or hardcoded fallback
- Requests use `x-api-key` header

### `fetchRooms()`

Fetches all schedulable rooms.

```12:19:src/api/nebula.js
export async function fetchRooms() {
  const res = await fetch(`${NEBULA_BASE}/rooms`, { headers: nebulaHeaders });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'API authentication required' : `API error: ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : (data.data ?? data.response ?? []);
}
```

**Return format:** array of building objects:

```ts
{
  building: string;    // e.g., "JO", "ECSS"
  lat: number;
  lng: number;
  name?: string;
  rooms: Array<{
    room: string;      // e.g., "2.102"
    capacity: number;
    available?: boolean;  // added by computeAvailability
    distance?: string;   // added by applyFilters
  }>;
}
```

### `fetchEventsForDate()` (Future Use)

For computing real room availability from Astra, Calendar, and Mazevo.

```24:46:src/api/nebula.js
export async function fetchEventsForDate(date) {
  const iso = typeof date === 'string' ? date : date.toISOString().slice(0, 10);
  const [astraRes, calendarRes, mazevoRes] = await Promise.allSettled([
    fetch(`${NEBULA_BASE}/astra/${iso}`, { headers: nebulaHeaders }),
    fetch(`${NEBULA_BASE}/calendar/${iso}`, { headers: nebulaHeaders }),
    fetch(`${NEBULA_BASE}/mazevo/${iso}`, { headers: nebulaHeaders }),
  ]);
  // ... parses and returns { astra: [], calendar: [], mazevo: [] }
  return events;
}
```

This is not yet used for availability; `computeAvailability()` in `App.jsx` simulates it with `Math.random() > 0.4`.

---

## 5. Leaflet Map Component (`MapView`)

File: `src/components/MapView.jsx`

### Props

| Prop | Type | Description |
|------|------|-------------|
| `buildings` | `Array` | Filtered buildings to show as markers |
| `userLocation` | `{ lat, lng } \| null` | User’s position |
| `selectedRoom` | `any` | Reserved for future use |
| `onRoomSelect` | `Function` | Reserved for future use |
| `onMapReady` | `Function` | Callback when the map is ready |

### Map Initialization

```74:99:src/components/MapView.jsx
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
```

- Uses a `div` ref (`mapRef.current`) as the map container
- `L.map()` creates the Leaflet map
- Center: `CAMPUS_CENTER` = `[32.985, -96.75]` (UT Dallas campus)
- Zoom: `16`
- **Campus bounds** – `setMaxBounds(CAMPUS_BOUNDS)` restricts panning to the UT Dallas campus area; the map “bounces back” if users try to pan outside
- **Zoom limits** – `setMinZoom(15)` and `setMaxZoom(19)` prevent zooming out to show the rest of the world or zooming in too far
- OSM tile layer for map tiles
- Cleanup on unmount: `map.remove()`

### Campus Bounds

The map is constrained to a rectangular region covering the main UT Dallas campus:

```4:12:src/components/MapView.jsx
const CAMPUS_CENTER = [32.985, -96.75];

// Bounds to restrict map to UT Dallas campus only (prevents panning outside)
const CAMPUS_BOUNDS = L.latLngBounds(
  [32.98, -96.755],   // SW corner
  [32.992, -96.745]   // NE corner
);
```

- **Southwest corner**: `[32.98, -96.755]`
- **Northeast corner**: `[32.992, -96.745]`

Users cannot pan or zoom outside this region; the map view stays focused on campus.

### DOM Structure

```144:154:src/components/MapView.jsx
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
```

`mapRef` is attached to the inner div; Leaflet renders the map inside it.

---

## 6. Markers and Icons

### Default Icon Fix (Webpack/Vite)

```6:12:src/components/MapView.jsx
// Fix default marker icon in Webpack/Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});
```

This ensures Leaflet icons load under bundlers that do not handle its default paths correctly.

### Custom Circle Icons

```14:28:src/components/MapView.jsx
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
```

Icons used:

| Constant | Color | Usage |
|----------|-------|-------|
| `OPEN_ICON` | `#22c55e` (green) | Buildings with ≥1 open room |
| `OCCUPIED_ICON` | `#ef4444` (red) | Buildings with no open rooms |
| `USER_ICON` | `#3b82f6` (blue) | User location |

### User Location Marker

```97:116:src/components/MapView.jsx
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
```

- Added when `userLocation` is available
- Uses `USER_ICON`
- Tooltip: "Your location"
- Cleans up on change or unmount

### Building Markers

```118:143:src/components/MapView.jsx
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
```

- Clears previous markers before adding new ones
- Icon: green if any open room, red otherwise
- Tooltip: building code and open/total rooms
- Popup: content from `buildPopupContent(b)`

### Popup Content

```30:58:src/components/MapView.jsx
function buildPopupContent(building) {
  const rooms = building.rooms || [];
  const openRooms = rooms.filter((r) => r.available !== false);
  const roomList = rooms
    .slice(0, 8)
    .map((r) => {
      const status = r.available === false ? 'Occupied' : 'Open';
      const statusBg = r.available === false ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)';
      const statusColor = r.available === false ? '#dc2626' : '#16a34a';
      return `
        <div style="...">
          <span>${r.room}</span> (cap: ${r.capacity || '—'})
          <span style="...">${status}</span>
          ${r.distance ? `<span>${r.distance}</span>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <div style="...">
      <h3>${building.building} - ${building.name || building.building}</h3>
      <p>${openRooms.length} open / ${rooms.length} rooms</p>
      <div>${roomList}</div>
      ${rooms.length > 8 ? `<p>+${rooms.length - 8} more rooms</p>` : ''}
    </div>
  `;
}
```

- Shows building name and room summary
- Up to 8 rooms with room code, capacity, status, and distance
- “+N more rooms” if there are more than 8

---

## 7. Filtering and Map Display

### Filter State

`src/App.jsx`:

```8:13:src/App.jsx
const DEFAULT_FILTERS = {
  building: '',
  availability: '',
  minCapacity: null,
  maxDistance: null,
};
```

### `applyFilters()` Logic

`src/App.jsx`, lines 26–70:

1. **Building** – keep only buildings whose `building` matches `filters.building` (if set).
2. **Min capacity** – keep only rooms with `capacity >= filters.minCapacity`.
3. **Availability** – keep only open rooms (`availability === 'open'`) or only occupied (`availability === 'occupied'`).
4. **Distance** – use `distanceMeters()` and `CAMPUS_CENTER` (or `userLocation`) to compute distance; exclude buildings farther than `filters.maxDistance`.
5. **Sort** – sort buildings by distance.

```26:70:src/App.jsx
function applyFilters(buildings, filters, userLocation) {
  let out = buildings;

  if (filters.building) {
    out = out.filter((b) => b.building === filters.building);
  }

  if (filters.minCapacity != null && filters.minCapacity > 0) {
    out = out.map((b) => ({
      ...b,
      rooms: (b.rooms || []).filter((r) => (r.capacity || 0) >= filters.minCapacity),
    })).filter((b) => b.rooms.length > 0);
  }

  if (filters.availability === 'open') {
    out = out.map((b) => ({ ...b, rooms: (b.rooms || []).filter((r) => r.available !== false) })).filter((b) => b.rooms.length > 0);
  } else if (filters.availability === 'occupied') {
    out = out.map((b) => ({ ...b, rooms: (b.rooms || []).filter((r) => r.available === false) })).filter((b) => b.rooms.length > 0);
  }

  const ulat = userLocation?.lat ?? CAMPUS_CENTER.lat;
  const ulng = userLocation?.lng ?? CAMPUS_CENTER.lng;

  out = out.map((b) => {
    const dist = distanceMeters(ulat, ulng, b.lat, b.lng);
    if (filters.maxDistance != null && filters.maxDistance > 0 && dist > filters.maxDistance) {
      return null;
    }
    const roomsWithDist = (b.rooms || []).map((r) => ({
      ...r,
      distance: formatDistance(distanceMeters(ulat, ulng, b.lat, b.lng)),
    }));
    return { ...b, distance: dist, rooms: roomsWithDist };
  }).filter(Boolean);

  out.sort((a, b) => a.distance - b.distance);
  return out;
}
```

Filtered buildings are passed to `MapView`:

```193:198:src/App.jsx
<MapView
  buildings={filteredBuildings}
  userLocation={userLocation}
  selectedRoom={null}
  onRoomSelect={handleRoomSelect}
  onMapReady={handleMapReady}
/>
```

Only buildings in `filteredBuildings` get markers on the map.

### FilterPanel

`src/components/FilterPanel.jsx` – UI for:

- Building (dropdown)
- Availability (All / Open / Occupied)
- Min capacity (number input)
- Max distance in meters (number input)

Filters update via `onFiltersChange`; the parent updates `filters`, runs `applyFilters`, and passes `filteredBuildings` to `MapView`.

---

## 8. Geolocation and User Position

`src/App.jsx`:

```105:122:src/App.jsx
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation not supported');
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationError(null);
      },
      (err) => {
        setLocationError(err.message);
        setUserLocation(null);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);
```

- Uses `watchPosition` to track location continuously
- Options: `enableHighAccuracy`, `timeout: 10000`, `maximumAge: 60000`
- Cleans up with `clearWatch` on unmount

`userLocation` is used:

1. In `MapView` for the blue user marker
2. In `applyFilters` as the origin for distance (otherwise `CAMPUS_CENTER`)

---

## 9. Geographic Utilities

File: `src/utils/geo.js`

### Haversine Distance

```4:14:src/utils/geo.js
export function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
```

Returns great-circle distance in meters between two WGS84 coordinates.

### `formatDistance()`

```20:23:src/utils/geo.js
export function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}
```

Used in popups and the results sidebar.

---

## 10. Fallback Data

File: `src/data/buildings.js`

If the Nebula API fails, `FALLBACK_BUILDINGS` is used:

```1:58:src/data/buildings.js
// UT Dallas campus center
export const CAMPUS_CENTER = { lat: 32.985, lng: -96.75 };

// Fallback building data with coordinates (used when Nebula API fails)
export const FALLBACK_BUILDINGS = [
  { building: 'JO', lat: 32.9855, lng: -96.751, name: 'Erik Jonsson Academic Center', rooms: [...] },
  { building: 'ECSS', lat: 32.9842, lng: -96.7502, name: 'South Engineering and Computer Science', rooms: [...] },
  // ... more buildings (ECSN, SLC, MC, JSOM, ATC, CB1, CB2, CB3, GR, BE, HH, FO, SSB)
];
```

- `CAMPUS_CENTER` – default map center and distance origin when `userLocation` is null
- `FALLBACK_BUILDINGS` – 15 buildings with coordinates and room data, used when `fetchRooms()` throws

---

## 11. Complete Code Reference Index

| Concept | File | Line(s) |
|---------|------|---------|
| Map initialization | `src/components/MapView.jsx` | 78–100 |
| Campus bounds & zoom limits | `src/components/MapView.jsx` | 4–12, 81–84 |
| Tile layer (OSM) | `src/components/MapView.jsx` | 86–89 |
| Marker icons | `src/components/MapView.jsx` | 6–28 |
| Building markers | `src/components/MapView.jsx` | 118–143 |
| User marker | `src/components/MapView.jsx` | 97–116 |
| Popup content | `src/components/MapView.jsx` | 30–58 |
| Nebula `fetchRooms` | `src/api/nebula.js` | 12–19 |
| Nebula `fetchEventsForDate` | `src/api/nebula.js` | 24–46 |
| Filter logic | `src/App.jsx` | 26–70 |
| Availability simulation | `src/App.jsx` | 15–24 |
| Data fetch & fallback | `src/App.jsx` | 82–99 |
| Geolocation | `src/App.jsx` | 105–122 |
| Haversine distance | `src/utils/geo.js` | 4–14 |
| Format distance | `src/utils/geo.js` | 20–23 |
| Campus center & fallback | `src/data/buildings.js` | 1–58 |
| Map container CSS | `src/App.css` | 51–71 |
| Leaflet CSS | `index.html` | 12 |

---

## Summary

- **Leaflet** powers the map: OSM tiles, markers, tooltips, and popups. The map is constrained to the UT Dallas campus via `setMaxBounds` and zoom limits (15–19).
- **Nebula Labs API** provides room data via `fetchRooms()`; `fetchEventsForDate()` is prepared for future availability.
- **`MapView`** initializes the map, manages user and building markers, and builds popup content.
- **`App`** fetches data, handles filters, geolocation, and passes filtered buildings to `MapView`.
- **`applyFilters()`** drives which buildings (and thus markers) are shown.
- **`geo.js`** provides distance calculations and formatting.
- **`buildings.js`** supplies fallback data and the campus center when the API fails or location is unavailable.
