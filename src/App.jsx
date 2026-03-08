import { useState, useEffect, useCallback } from 'react';
import MapView from './components/MapView';
import FilterPanel from './components/FilterPanel';
import { fetchRooms } from './api/nebula';
import { FALLBACK_BUILDINGS, CAMPUS_CENTER } from './data/buildings';
import { applyExclusionsAndMerges } from './data/filters';
import { distanceMeters, formatDistance } from './utils/geo';

const DEFAULT_FILTERS = {
  building: '',
  availability: '',
  minCapacity: null,
  maxDistance: null,
};

function computeAvailability(buildings) {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  return buildings.map((b) => ({
    ...b,
    rooms: (b.rooms || []).map((r) => ({
      ...r,
      available: Math.random() > 0.4, // Simulate until real events API works
    })),
  }));
}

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
    out = out.map((b) => ({
      ...b,
      rooms: (b.rooms || []).filter((r) => r.available !== false),
    })).filter((b) => b.rooms.length > 0);
  } else if (filters.availability === 'occupied') {
    out = out.map((b) => ({
      ...b,
      rooms: (b.rooms || []).filter((r) => r.available === false),
    })).filter((b) => b.rooms.length > 0);
  }

  // Add distances and sort by distance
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

export default function App() {
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterExpanded, setFilterExpanded] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRooms();
      const normalized = Array.isArray(data) ? data : [];
      const filtered = applyExclusionsAndMerges(normalized);
      const withAvailability = computeAvailability(filtered);
      setBuildings(withAvailability);
    } catch (err) {
      setError(err.message);
      const fallbackRaw = FALLBACK_BUILDINGS.map((b) => ({ ...b, name: b.name || b.building }));
      const fallback = computeAvailability(applyExclusionsAndMerges(fallbackRaw));
      setBuildings(fallback);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const loc = userLocation ?? CAMPUS_CENTER;
  const filteredBuildings = applyFilters(buildings, filters, userLocation);
  const buildingNames = [...new Set(buildings.map((b) => b.building))].sort();

  const handleMapReady = useCallback((map) => {
    setMapReady(true);
  }, []);

  const handleRoomSelect = useCallback((room, building) => {
    // Could open a detail modal or sidebar
  }, []);

  return (
    <div className="app">
      <header className="header" role="banner">
        <h1 className="header-title">Nestly</h1>
        <p className="header-subtitle">UT Dallas Study Spot Finder</p>
      </header>

      <div className="dashboard">
        <aside className="sidebar">
          <FilterPanel
            isExpanded={filterExpanded}
            onToggle={() => setFilterExpanded((x) => !x)}
            filters={filters}
            onFiltersChange={setFilters}
            buildingNames={buildingNames}
            resultCount={filteredBuildings.length}
          />

          {loading && (
            <div className="status status-loading" role="status" aria-live="polite">
              Loading room data…
            </div>
          )}
          {error && !loading && (
            <div className="status status-error" role="alert">
              {error} — showing sample data.
            </div>
          )}
          {locationError && (
            <div className="status status-warn" role="status">
              Location unavailable. Using campus center.
            </div>
          )}

          <div className="legend" aria-label="Map legend">
            <span className="legend-item"><span className="legend-dot green" /> Open</span>
            <span className="legend-item"><span className="legend-dot red" /> Occupied</span>
            <span className="legend-item"><span className="legend-dot blue" /> You</span>
          </div>

          <section className="results-preview" aria-label="Study spots">
            <h2 className="results-title">Study spots by distance</h2>
            <ul className="results-list">
              {filteredBuildings.slice(0, 10).map((b) => (
                <li key={b.building} className="result-item">
                  <span className="result-building">{b.building}</span>
                  <span className="result-meta">
                    {formatDistance(b.distance)} · {(b.rooms || []).filter((r) => r.available !== false).length} open
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <main className="map-area">
          <MapView
            buildings={filteredBuildings}
            userLocation={userLocation}
            selectedRoom={null}
            onRoomSelect={handleRoomSelect}
            onMapReady={handleMapReady}
          />
        </main>
      </div>
    </div>
  );
}
