/**
 * INITIAL_ROADS: Karachi Road Corridors Data
 * Contains 5 major Karachi road corridors with realistic coordinates (lat/lng),
 * initial safety & friction metrics, status, lighting, and hazard reports.
 */

export const INITIAL_ROADS = [
  {
    id: "univ-rd-nipa-ned",
    name: "University Road (NIPA to NED)",
    area: "Gulshan-e-Iqbal",
    safetyScore: 65,
    frictionScore: 75,
    status: "Moderate Traffic",
    hazard: "Road construction & scattered potholes near NED gate",
    lit: true,
    verifiedReports: 14,
    coords: [
      [24.9177, 67.0971], // NIPA Chowrangi
      [24.9220, 67.1035], // Federal B / Block 6 Link
      [24.9265, 67.1090], // Karachi University Main Gate
      [24.9317, 67.1143]  // NED University Gate
    ]
  },
  {
    id: "naya-nazimabad-access",
    name: "Naya Nazimabad Access Road (Sakhi Hassan)",
    area: "North Nazimabad / Sakhi Hassan",
    safetyScore: 45,
    frictionScore: 60,
    status: "Hazardous",
    hazard: "Poor lighting & localized street security concerns at night",
    lit: false,
    verifiedReports: 8,
    coords: [
      [24.9450, 67.0650], // Sakhi Hassan Chowrangi
      [24.9510, 67.0600], // Buffer Zone Link
      [24.9570, 67.0520], // Manghopir Road Cut
      [24.9620, 67.0450]  // Naya Nazimabad Main Gate
    ]
  },
  {
    id: "abul-hasan-isphahani",
    name: "Abul Hasan Isphahani Road (Scheme 33)",
    area: "Scheme 33 / Maskan",
    safetyScore: 70,
    frictionScore: 40,
    status: "Clear",
    hazard: "Water pipeline excavation work near Maskan cut",
    lit: true,
    verifiedReports: 19,
    coords: [
      [24.9320, 67.0910], // Maskan Chowrangi
      [24.9420, 67.0980], // Paradise Bakery Intersection
      [24.9510, 67.1070], // Abbas Town Link
      [24.9600, 67.1150]  // Scheme 33 Bypass Link
    ]
  },
  {
    id: "shahrah-e-faisal",
    name: "Shahrah-e-Faisal (Nursery to Karsaz)",
    area: "PECHS / Karsaz",
    safetyScore: 85,
    frictionScore: 80,
    status: "Heavy Traffic",
    hazard: "Rush-hour congestion & slowdown near Baloch Colony flyover",
    lit: true,
    verifiedReports: 32,
    coords: [
      [24.8690, 67.0620], // Nursery Bus Stop
      [24.8730, 67.0760], // Baloch Colony Flyover
      [24.8780, 67.0830], // PAF Museum Cut
      [24.8820, 67.0890]  // Karsaz Flyover
    ]
  },
  {
    id: "ma-jinnah-road",
    name: "M.A. Jinnah Road (Saddar)",
    area: "Saddar / Downtown",
    safetyScore: 55,
    frictionScore: 90,
    status: "Heavy Traffic",
    hazard: "Encroachments & commercial loading bottlenecks near Capri Cinema",
    lit: true,
    verifiedReports: 25,
    coords: [
      [24.8650, 67.0220], // Capri Cinema / Plaza
      [24.8600, 67.0150], // Saddar Dawakhana / Preedy St
      [24.8560, 67.0090], // Light House Market
      [24.8530, 67.0040]  // Merewether Clock Tower
    ]
  }
];

export default INITIAL_ROADS;
