// Merged buildings: source code -> target code (e.g. JSOM and SOM are the same building)
export const mergedBuildings = {
  JSOM: 'SOM',
};

// Buildings to exclude from the map (API errors, off-campus, offices, labs, locked)
export const excludedBuildings = [
  // API errors
  '',
  'See',
  'ONLINE',
  // At UT Southwestern
  'CBH',
  'CD1',
  'CD2',
  // Collin County
  'CCTC',
  // All offices
  'SSB',
  // All labs
  'ML1',
  'BE',
  // Locked
  'RHNW',
  'RHSW',
  'RHW',
  // Merged (exclude source codes; rooms appear under target)
  ...Object.keys(mergedBuildings),
];

// Rooms to exclude (unknown location, labs, locked, conference rooms, etc.)
// Format: "BUILDING room" (e.g. "ECSN 3.108") or full room name (e.g. "SSA Green Room")
export const excludedRooms = [
  // Cannot find where this room is
  'SSA Green Room',
  // Labs on map
  'ECSN 3.108',
  'ECSN 3.110',
  'ECSN 3.112',
  'ECSN 3.114',
  'ECSN 3.118',
  'ECSN 3.120',
  'ECSW 1.150B',
  'ECSW 2.315',
  'ECSW 2.335',
  'ECSW 3.315',
  'ECSW 3.325',
  'ECSW 3.335',
  'ECSW 4.315',
  'ECSW 4.335',
  'GR 3.206',
  'GR 3.402A',
  'GR 3.402B',
  'GR 3.602',
  'JO 1.206',
  'JO 1.216',
  // Not labs on map but checked and are locked labs
  'ECSN 2.316',
  'SCI 1.119',
  'SCI 1.129',
  'SCI 1.139',
  'SCI 1.159',
  'SCI 1.169',
  'SCI 1.179',
  'SCI 1.188',
  'SCI 2.220',
  'SLC 1.205',
  'SLC 1.206',
  'SLC 1.211',
  'SLC 1.214',
  'SLC 2.206',
  'SLC 2.207',
  'SLC 2.215',
  'SLC 2.216',
  'SLC 3.202',
  'SLC 3.203',
  'SLC 3.210',
  'SLC 3.215',
  'SLC 3.216',
  // Locked
  'JO 4.504',
  // Conference rooms
  'ECSS 2.507',
  'ECSS 3.910',
  'ECSW 3.375',
  'FO 3.704A',
  // Mock trial room
  'FO 2.608',
];

const excludedRoomsSet = new Set(excludedRooms.map((r) => r.trim().toLowerCase()));
const excludedBuildingsSet = new Set(
  excludedBuildings.map((b) => (b || '').trim().toUpperCase())
);

/**
 * Check if a room should be excluded.
 * Matches "BUILDING room" (e.g. "ECSN 3.108") or exact room name.
 */
function isRoomExcluded(buildingCode, roomId) {
  const key = `${buildingCode} ${roomId}`.trim().toLowerCase();
  const roomOnly = (roomId || '').trim().toLowerCase();
  return excludedRoomsSet.has(key) || excludedRoomsSet.has(roomOnly);
}

/**
 * Apply building/room exclusions and merge buildings (e.g. JSOM -> SOM).
 * Returns normalized buildings ready for display.
 */
export function applyExclusionsAndMerges(buildings) {
  if (!Array.isArray(buildings)) return [];

  const merged = new Map(); // target building code -> merged building object

  for (const b of buildings) {
    const code = (b.building || '').trim().toUpperCase();
    if (!code) continue;
    // Skip excluded buildings, but process merge sources (e.g. JSOM) to merge into target
    if (excludedBuildingsSet.has(code) && !mergedBuildings[code]) continue;

    const targetCode = mergedBuildings[code] || code;

    const filteredRooms = (b.rooms || []).filter(
      (r) => !isRoomExcluded(code, r.room)
    );
    if (filteredRooms.length === 0) continue;

    const buildingEntry = {
      ...b,
      building: targetCode,
      rooms: filteredRooms,
    };

    if (merged.has(targetCode)) {
      const existing = merged.get(targetCode);
      existing.rooms = [...(existing.rooms || []), ...filteredRooms];
    } else {
      merged.set(targetCode, buildingEntry);
    }
  }

  return Array.from(merged.values());
}
