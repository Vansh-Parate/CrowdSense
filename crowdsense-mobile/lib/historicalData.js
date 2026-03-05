// Time-of-day averages per zone, per day of week
// Format: historicalPatterns[zoneId][dayOfWeek (0=Sun)][hour (0–23)] = density (0–1)
export const historicalPatterns = {
  canteen: {
    1: {
      7: 0.12,
      8: 0.18,
      9: 0.22,
      10: 0.25,
      11: 0.35,
      12: 0.65,
      13: 0.88,
      14: 0.72,
      15: 0.45,
      16: 0.38,
      17: 0.3,
      18: 0.2,
      19: 0.15,
    },
  },
  gate_a: { 1: { 8: 0.55, 9: 0.7, 16: 0.6, 17: 0.75 } },
  library: { 1: { 9: 0.3, 10: 0.45, 14: 0.6, 15: 0.55 } },
  auditorium: { 1: { 10: 0.15, 14: 0.4, 15: 0.65 } },
};

