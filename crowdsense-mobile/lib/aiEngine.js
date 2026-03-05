import { historicalPatterns } from "./historicalData";

export class CrowdDensityEngine {
  constructor() {
    this.model = null;
    this.mockMode = true; // prototype default
  }

  async load() {
    try {
      // Prototype: keep mocked by default.
      // Real TFLite attempt (guarded) would live here.
      this.mockMode = true;
    } catch {
      this.mockMode = true;
    }
  }

  async predict(sensorInputs, hasLiveSensors = true) {
    const { wifiCount, btCount, gpsCluster, accelVariance } = sensorInputs;
    const hour = new Date().getHours();
    const dayOfWeek = new Date().getDay();

    if (!hasLiveSensors) {
      return this._historicalFallback(hour, dayOfWeek, sensorInputs.zoneId);
    }

    if (this.mockMode) {
      return this._mockLivePredict(sensorInputs, hour);
    }

    // Real TFLite inference would return a density and call _buildResult().
    return this._mockLivePredict(sensorInputs, hour);
  }

  _mockLivePredict({ wifiCount, btCount, gpsCluster, accelVariance }, hour) {
    const fused =
      (wifiCount / 80) * 0.4 +
      (btCount / 50) * 0.35 +
      gpsCluster * 0.15 +
      (1 - accelVariance / 3) * 0.1;

    const lunchBump = Math.exp(-0.5 * Math.pow((hour - 13) / 1.2, 2)) * 0.3;
    const density = Math.min(0.97, Math.max(0.05, fused + lunchBump + (Math.random() - 0.5) * 0.03));
    return this._buildResult(density, hour, "live");
  }

  _historicalFallback(hour, dayOfWeek, zoneId = "canteen") {
    const pattern = historicalPatterns?.[zoneId]?.[dayOfWeek]?.[hour] ?? 0.5;
    const density = Math.min(0.97, Math.max(0.05, pattern + (Math.random() - 0.5) * 0.05));
    return { ...this._buildResult(density, hour, "historical"), isHistorical: true };
  }

  _buildResult(density, hour, source = "live") {
    const status = density < 0.4 ? "safe" : density < 0.7 ? "warn" : "alert";
    return {
      density,
      status,
      source, // 'live' | 'historical'
      confidence: source === "live" ? 0.88 + Math.random() * 0.09 : 0.72,
      predictions: this._buildPredictions(density, hour),
      isHistorical: source === "historical",
    };
  }

  _buildPredictions(currentDensity, hour) {
    return [15, 30, 60].map((mins) => {
      const fh = hour + mins / 60;
      const futureLunch = Math.exp(-0.5 * Math.pow((fh - 13) / 1.2, 2));
      const d = Math.min(0.97, currentDensity * 0.45 + futureLunch * 0.55 + (Math.random() - 0.5) * 0.03);
      return {
        minutesAhead: mins,
        density: d,
        count: Math.round(d * 120),
        status: d < 0.4 ? "safe" : d < 0.7 ? "warn" : "alert",
      };
    });
  }
}

