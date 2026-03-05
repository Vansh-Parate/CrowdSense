const ZONE_NODES = {
  canteen: { x: 35, y: 80 },
  gate_a: { x: 200, y: 270 },
  auditorium: { x: 295, y: 35 },
  library: { x: 305, y: 185 },
};

export function estimateWalkMinutes(from, to, speedMps = 1.2) {
  const dx = (to.x - from.x) * 1.6;
  const dy = (to.y - from.y) * 1.6;
  const distM = Math.sqrt(dx * dx + dy * dy);
  const seconds = distM / Math.max(0.5, speedMps);
  return Math.max(1, Math.round(seconds / 60));
}

export function bestAlternatives({ zones, fromXY, avoidZoneId, max = 3, speedMps }) {
  const from = fromXY ?? { x: 170, y: 220 };
  const ranked = zones
    .filter((z) => z.id !== avoidZoneId)
    .map((z) => {
      const node = ZONE_NODES[z.id] ?? { x: 240, y: 200 };
      const mins = estimateWalkMinutes(from, node, speedMps);
      return { zone: z, minutes: mins, toXY: node };
    })
    .sort((a, b) => a.zone.density - b.zone.density);
  return ranked.slice(0, max);
}

export function getZoneXY(zoneId) {
  return ZONE_NODES[zoneId] ?? null;
}

