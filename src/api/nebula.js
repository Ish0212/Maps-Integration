const NEBULA_BASE = 'https://api.utdnebula.com';
const NEBULA_API_KEY = import.meta.env.VITE_NEBULA_API_KEY ?? 'AIzaSyB2zQIwK0gowd-Pkum4SHVzRVK7-PrwlUY';

const nebulaHeaders = {
  'x-api-key': NEBULA_API_KEY,
};

/**
 * Fetch all schedulable rooms from Nebula API
 * Returns BuildingRooms[]: { building, lat, lng, rooms: [{ room, capacity }] }
 */
export async function fetchRooms() {
  const res = await fetch(`${NEBULA_BASE}/rooms`, { headers: nebulaHeaders });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'API authentication required' : `API error: ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : (data.data ?? data.response ?? []);
}

/**
 * Fetch events for a date to compute room availability
 * Combine astra, calendar, mazevo for full picture
 */
export async function fetchEventsForDate(date) {
  const iso = typeof date === 'string' ? date : date.toISOString().slice(0, 10);
  const [astraRes, calendarRes, mazevoRes] = await Promise.allSettled([
    fetch(`${NEBULA_BASE}/astra/${iso}`, { headers: nebulaHeaders }),
    fetch(`${NEBULA_BASE}/calendar/${iso}`, { headers: nebulaHeaders }),
    fetch(`${NEBULA_BASE}/mazevo/${iso}`, { headers: nebulaHeaders }),
  ]);

  const events = { astra: [], calendar: [], mazevo: [] };
  if (astraRes.status === 'fulfilled' && astraRes.value.ok) {
    const d = await astraRes.value.json();
    events.astra = Array.isArray(d) ? d : (d.data ?? d.response ?? []);
  }
  if (calendarRes.status === 'fulfilled' && calendarRes.value.ok) {
    const d = await calendarRes.value.json();
    events.calendar = Array.isArray(d) ? d : (d.data ?? d.response ?? []);
  }
  if (mazevoRes.status === 'fulfilled' && mazevoRes.value.ok) {
    const d = await mazevoRes.value.json();
    events.mazevo = Array.isArray(d) ? d : (d.data ?? d.response ?? []);
  }
  return events;
}
