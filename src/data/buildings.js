// UT Dallas campus center
export const CAMPUS_CENTER = { lat: 32.985, lng: -96.75 };

// Fallback building data with coordinates (used when Nebula API fails)
// Coordinates based on UT Dallas campus layout - main campus ~32.98°N, 96.75°W
export const FALLBACK_BUILDINGS = [
  { building: 'JO', lat: 32.9855, lng: -96.751, name: 'Erik Jonsson Academic Center', rooms: [
    { room: '2.102', capacity: 100 }, { room: '2.110', capacity: 50 }, { room: '2.302', capacity: 30 },
    { room: '2.308', capacity: 25 }, { room: '2.410', capacity: 20 }, { room: '2.512', capacity: 15 },
  ]},
  { building: 'ECSS', lat: 32.9842, lng: -96.7502, name: 'South Engineering and Computer Science', rooms: [
    { room: '2.201', capacity: 80 }, { room: '2.301', capacity: 40 }, { room: '2.415', capacity: 25 },
    { room: '3.001', capacity: 120 }, { room: '3.101', capacity: 30 },
  ]},
  { building: 'ECSN', lat: 32.986, lng: -96.7495, name: 'North Engineering and Computer Science', rooms: [
    { room: '2.100', capacity: 60 }, { room: '2.200', capacity: 35 }, { room: '2.300', capacity: 20 },
  ]},
  { building: 'SLC', lat: 32.9835, lng: -96.7515, name: 'Science Learning Center', rooms: [
    { room: '1.101', capacity: 100 }, { room: '1.102', capacity: 80 }, { room: '1.201', capacity: 50 },
    { room: '2.101', capacity: 40 }, { room: '2.201', capacity: 30 },
  ]},
  { building: 'MC', lat: 32.9865, lng: -96.752, name: 'Eugene McDermott Library', rooms: [
    { room: '1.101', capacity: 200 }, { room: '2.201', capacity: 50 }, { room: '2.301', capacity: 20 },
    { room: '3.101', capacity: 30 }, { room: '3.201', capacity: 15 },
  ]},
  { building: 'JSOM', lat: 32.9848, lng: -96.7485, name: 'School of Management', rooms: [
    { room: '1.101', capacity: 150 }, { room: '1.201', capacity: 60 }, { room: '2.101', capacity: 40 },
    { room: '2.202', capacity: 25 }, { room: '3.101', capacity: 30 },
  ]},
  { building: 'ATC', lat: 32.9828, lng: -96.749, name: 'Edith O\'Donnell Arts and Technology', rooms: [
    { room: '1.101', capacity: 80 }, { room: '1.201', capacity: 40 }, { room: '2.101', capacity: 30 },
  ]},
  { building: 'CB1', lat: 32.984, lng: -96.7525, name: 'Classroom Building 1', rooms: [
    { room: '1.101', capacity: 100 }, { room: '1.102', capacity: 80 }, { room: '1.201', capacity: 50 },
  ]},
  { building: 'CB2', lat: 32.9842, lng: -96.7528, name: 'Classroom Building 2', rooms: [
    { room: '1.101', capacity: 90 }, { room: '1.201', capacity: 60 }, { room: '2.101', capacity: 40 },
  ]},
  { building: 'CB3', lat: 32.9845, lng: -96.753, name: 'Classroom Building 3', rooms: [
    { room: '1.101', capacity: 70 }, { room: '1.201', capacity: 45 }, { room: '2.101', capacity: 35 },
  ]},
  { building: 'GR', lat: 32.9868, lng: -96.751, name: 'Cecil H. Green Hall', rooms: [
    { room: '2.402', capacity: 120 }, { room: '2.502', capacity: 60 }, { room: '3.102', capacity: 30 },
  ]},
  { building: 'BE', lat: 32.9848, lng: -96.7535, name: 'Lloyd V. Berkner Hall', rooms: [
    { room: '2.101', capacity: 250 }, { room: '2.201', capacity: 80 }, { room: '3.101', capacity: 40 },
  ]},
  { building: 'HH', lat: 32.9838, lng: -96.7518, name: 'Karl Hoblitzelle Hall', rooms: [
    { room: '1.101', capacity: 100 }, { room: '2.201', capacity: 50 }, { room: '2.301', capacity: 25 },
  ]},
  { building: 'FO', lat: 32.9872, lng: -96.7498, name: 'Founders Building', rooms: [
    { room: '1.101', capacity: 60 }, { room: '2.101', capacity: 40 }, { room: '2.201', capacity: 30 },
  ]},
  { building: 'SSB', lat: 32.9852, lng: -96.7532, name: 'Student Services Building', rooms: [
    { room: '1.101', capacity: 50 }, { room: '2.201', capacity: 30 }, { room: '3.101', capacity: 20 },
  ]},
];
