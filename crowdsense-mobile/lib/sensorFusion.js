export function fuseSensors({ wifiDevices, btDevices, gpsAccuracy, accelVariance }) {
  const wifi = Math.min(1, wifiDevices / 80);
  const bt = Math.min(1, btDevices / 50);
  const gps = Math.max(0, 1 - gpsAccuracy / 30); // degraded accuracy = crowded
  const motion = Math.max(0, 1 - accelVariance / 3); // low variance = slow crowd shuffle
  return wifi * 0.4 + bt * 0.35 + gps * 0.15 + motion * 0.1;
}

export function mockSensorReadings(targetDensity = 0.72) {
  return {
    wifiDevices: Math.max(0, Math.round(targetDensity * 80 + (Math.random() - 0.5) * 8)),
    btDevices: Math.max(0, Math.round(targetDensity * 50 + (Math.random() - 0.5) * 6)),
    gpsAccuracy: Math.max(1, Math.round(5 + targetDensity * 25 + Math.random() * 5)),
    accelVariance: parseFloat(((1 - targetDensity) * 2.8 + Math.random() * 0.3).toFixed(2)),
  };
}

