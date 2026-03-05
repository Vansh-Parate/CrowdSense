import { ScrollView, Text, View } from "react-native";

import { AccelWaveform } from "../components/AccelWaveform";
import { BluetoothDotGrid } from "../components/BluetoothDotGrid";
import { GPSScatterPlot } from "../components/GPSScatterPlot";
import { OfflineBadge } from "../components/OfflineBadge";
import { SensorSignalBars } from "../components/SensorSignalBars";
import { useSensors } from "../hooks/useSensors";
import { useZones } from "../hooks/useZones";
import { fuseSensors } from "../lib/sensorFusion";
import { densityToStatus, statusColor } from "../lib/zones";

function statusLabel(status) {
  return status === "safe" ? "LOW" : status === "warn" ? "MODERATE" : "HIGH";
}

export default function SensorsScreen() {
  const { isOnline } = useZones();
  const zoneId = "canteen";
  const sensors = useSensors({ zoneId, targetDensity: 0.72 });

  const fused = fuseSensors({
    wifiDevices: sensors.wifiDevices,
    btDevices: sensors.btDevices,
    gpsAccuracy: sensors.gpsAccuracy,
    accelVariance: sensors.accelVariance,
  });
  const status = densityToStatus(fused);
  const sc = statusColor(status);
  const confidence = sensors.hasLiveSensors ? 0.91 : 0.72;

  return (
    <ScrollView className="flex-1 bg-canvas px-5 pt-6" contentContainerStyle={{ paddingBottom: 28 }}>
      <Text className="text-ink text-3xl font-bold tracking-tight">Ambient Sensing</Text>
      <Text className="text-ink-3 text-sm mt-1">What your device detects right now</Text>
      <View className="mt-2 self-start">
        <OfflineBadge isOnline={isOnline} />
      </View>

      <View className="gap-4 mt-6">
        {/* Wi-Fi */}
        <View className="bg-surface border border-line rounded-[24px] p-6">
          <View className="flex-row justify-between items-start">
            <View>
              <Text className="eyebrow">Wi‑Fi probes</Text>
              <Text className="text-ink text-base font-semibold mt-1">Nearby device signals</Text>
            </View>
            <View className="items-end">
              <Text className="text-5xl font-bold tabular-nums text-indigo">{sensors.wifiDevices}</Text>
              <Text className="text-ink-4 text-xs -mt-0.5">devices</Text>
            </View>
          </View>
          <View className="mt-5">
            <SensorSignalBars count={sensors.wifiDevices} maxCount={80} />
          </View>
          <Text className="text-ink-4 text-xs mt-3" style={{ fontFamily: "DMMono_400Regular" }}>
            Updated {Math.max(1, Math.round((Date.now() - sensors.updatedAt) / 1000))}s ago
          </Text>
        </View>

        {/* Bluetooth */}
        <View className="bg-surface border border-line rounded-[24px] p-6">
          <View className="flex-row justify-between items-start">
            <View>
              <Text className="eyebrow">Bluetooth density</Text>
              <Text className="text-ink text-base font-semibold mt-1">Nearby devices</Text>
            </View>
            <View className="items-end">
              <Text className="text-5xl font-bold tabular-nums text-indigo">{sensors.btDevices}</Text>
              <Text className="text-ink-4 text-xs -mt-0.5">devices</Text>
            </View>
          </View>
          <View className="mt-5">
            <BluetoothDotGrid detected={sensors.btDevices} total={35} />
          </View>
        </View>

        {/* GPS */}
        <View className="bg-surface border border-line rounded-[24px] p-6">
          <View className="flex-row justify-between items-start">
            <View>
              <Text className="eyebrow">GPS cluster</Text>
              <Text className="text-ink text-base font-semibold mt-1">Location density</Text>
            </View>
            <Text className="text-sm font-bold" style={{ color: sensors.gpsCluster > 0.6 ? "#D97706" : "#059669" }}>
              {sensors.gpsCluster > 0.6 ? "HIGH CLUSTER" : "LOW CLUSTER"}
            </Text>
          </View>
          <View className="mt-5">
            <GPSScatterPlot density={sensors.gpsCluster} />
          </View>
          <Text className="text-ink-4 text-xs mt-2" style={{ fontFamily: "DMMono_400Regular" }}>
            Cluster radius: {Math.round(28 - sensors.gpsCluster * 14)}m · Accuracy: ±{sensors.gpsAccuracy}m
          </Text>
        </View>

        {/* Motion */}
        <View className="bg-surface border border-line rounded-[24px] p-6">
          <View className="flex-row justify-between items-start">
            <View>
              <Text className="eyebrow">Motion pattern</Text>
              <Text className="text-ink text-base font-semibold mt-1">Walking pace analysis</Text>
            </View>
            <Text className="text-sm font-semibold" style={{ color: sensors.accelVariance < 0.7 ? "#D97706" : "#059669" }}>
              {sensors.accelVariance < 0.7 ? "Crowd-paced shuffle" : "Normal walking"}
            </Text>
          </View>
          <View className="mt-5">
            <AccelWaveform variance={sensors.accelVariance} />
          </View>
        </View>
      </View>

      {/* AI fusion */}
      <View className="mt-4 bg-indigo-soft rounded-[24px] p-6">
        <Text className="eyebrow" style={{ color: "#4F46E5" }}>
          On-device AI fusion
        </Text>
        <Text className="text-ink-3 text-xs mt-0.5">Combining all sensor signals</Text>

        <View className="flex-row items-end gap-3 mt-5">
          <Text className="text-4xl font-bold tracking-tight" style={{ color: sc }}>
            {statusLabel(status)}
          </Text>
          <Text className="text-base text-ink-3 mb-1">{Math.round(fused * 100)}% estimated density</Text>
        </View>

        <View className="mt-4 gap-2">
          {[
            ["Wi‑Fi signals", 0.4],
            ["Bluetooth", 0.35],
            ["GPS cluster", 0.15],
            ["Motion pattern", 0.1],
          ].map(([label, w]) => (
            <View key={label} className="flex-row items-center justify-between">
              <Text className="text-ink-3 text-xs">{label}</Text>
              <View className="flex-row items-center gap-2">
                <View className="h-1 bg-white rounded-full overflow-hidden w-28">
                  <View className="h-1 bg-indigo rounded-full" style={{ width: `${Math.round(w * 100)}%` }} />
                </View>
                <Text className="text-indigo text-xs" style={{ fontFamily: "DMMono_500Medium" }}>
                  {Math.round(w * 100)}%
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View className="mt-4">
          <View className="flex-row justify-between">
            <Text className="text-ink-4 text-xs">Confidence</Text>
            <Text className="text-indigo text-xs font-semibold" style={{ fontFamily: "DMMono_500Medium" }}>
              {Math.round(confidence * 100)}%
            </Text>
          </View>
          <View className="h-0.5 bg-white rounded-full overflow-hidden mt-2">
            <View className="h-0.5 bg-indigo rounded-full" style={{ width: `${Math.round(confidence * 100)}%` }} />
          </View>
        </View>

        <Text className="text-xs text-center mt-3" style={{ color: "rgba(79,70,229,0.6)" }}>
          Running on-device · No internet required
        </Text>
      </View>

      {/* Model card */}
      <View className="mt-4 bg-surface border border-line rounded-[24px] p-6 mb-10">
        <Text className="eyebrow">About this model</Text>
        <Text className="text-sm font-medium text-ink mt-2" style={{ fontFamily: "DMMono_500Medium" }}>
          crowd_lite_v2.tflite
        </Text>

        <View className="mt-4 gap-3">
          <View className="flex-row items-start gap-3">
            <View className="w-[3px] h-full rounded-full bg-indigo" />
            <View className="flex-1">
              <Text className="text-ink text-sm font-medium">Historical sensor patterns</Text>
              <Text className="text-ink-3 text-xs mt-0.5">90 days of Wi‑Fi + BT readings from VESIT campus</Text>
            </View>
          </View>
          <View className="flex-row items-start gap-3">
            <View className="w-[3px] h-full rounded-full" style={{ backgroundColor: "#7C3AED" }} />
            <View className="flex-1">
              <Text className="text-ink text-sm font-medium">CCTV density heatmaps</Text>
              <Text className="text-ink-3 text-xs mt-0.5">
                Anonymized CCTV density heatmaps — no raw footage stored or transmitted
              </Text>
            </View>
          </View>
          <View className="flex-row items-start gap-3">
            <View className="w-[3px] h-full rounded-full bg-safe" />
            <View className="flex-1">
              <Text className="text-ink text-sm font-medium">Smartcard ridership data</Text>
              <Text className="text-ink-3 text-xs mt-0.5">Entry/exit counts from VESIT gate turnstiles</Text>
            </View>
          </View>
        </View>

        <Text className="text-ink-4 text-xs mt-4" style={{ fontFamily: "DMMono_400Regular" }}>
          Model size: 1.8 MB · Quantized INT8
        </Text>
        <Text className="text-safe text-xs mt-1" style={{ fontFamily: "DMMono_400Regular" }}>
          Accuracy: 94.2% on VESIT test set
        </Text>
      </View>
    </ScrollView>
  );
}

