export const ZONES = [
  { id: "canteen", name: "Main Canteen", capacity: 120, x: 35, y: 80, w: 140, h: 100 },
  { id: "gate_a", name: "Gate A", capacity: 80, x: 200, y: 270, w: 100, h: 60 },
  { id: "auditorium", name: "Auditorium", capacity: 140, x: 295, y: 35, w: 150, h: 110 },
  { id: "library", name: "Library", capacity: 90, x: 305, y: 185, w: 130, h: 100 },
];

export function densityToStatus(density) {
  if (density < 0.4) return "safe";
  if (density < 0.7) return "warn";
  return "alert";
}

export function statusColor(status) {
  return status === "safe" ? "#059669" : status === "warn" ? "#D97706" : "#DC2626";
}

export function statusBgColor(status) {
  return status === "safe" ? "#ECFDF5" : status === "warn" ? "#FFFBEB" : "#FEF2F2";
}

