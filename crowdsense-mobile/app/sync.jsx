import { useEffect } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { SyncPipeline } from "../components/SyncPipeline";
import { useConnectivity } from "../hooks/useConnectivity";
import { useSensors } from "../hooks/useSensors";
import { useSync } from "../hooks/useSync";
import { useDemo } from "../lib/demoContext";

function fmtTime(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function SyncScreen() {
  const { isOnline } = useConnectivity();
  const sensors = useSensors({ zoneId: "canteen", targetDensity: 0.72 });
  const { queue, lastSyncAt, backendUrl, syncNow } = useSync({ sensors, zoneId: "canteen" });
  const { demoMode, startDemoSequence, stopDemoSequence, sensorsEnabled, setSensorsEnabled } = useDemo();

  const ring = useSharedValue(1);
  useEffect(() => {
    ring.value = withRepeat(withTiming(1.2, { duration: 2000, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [ring]);
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: ring.value }] }));

  return (
    <ScrollView className="flex-1 bg-canvas px-5 pt-6" contentContainerStyle={{ paddingBottom: 28 }}>
      <Text className="text-ink text-3xl font-bold tracking-tight">Data Sync</Text>
      <Text className="text-ink-3 text-sm mt-1">Encrypted · Automatic · Private</Text>

      <View className="mt-6 bg-surface border border-line rounded-[24px] p-7 items-center">
        <View className="items-center justify-center">
          <Animated.View
            className="absolute w-28 h-28 rounded-full"
            style={[
              ringStyle,
              { borderWidth: 2, borderColor: isOnline ? "rgba(5,150,105,0.3)" : "rgba(212,208,200,0.6)" },
            ]}
          />
          <View className={isOnline ? "w-20 h-20 bg-safe-bg rounded-full items-center justify-center" : "w-20 h-20 bg-surface-2 rounded-full items-center justify-center"}>
            <Text className={isOnline ? "text-safe text-3xl font-bold" : "text-ink-4 text-3xl font-bold"}>{isOnline ? "✓" : "◌"}</Text>
          </View>
        </View>

        <Text className="text-ink text-xl font-bold mt-5 text-center">{isOnline ? "Connected" : "Offline Mode"}</Text>
        <Text className="text-xs text-center mt-1" style={{ fontFamily: "DMMono_400Regular", color: "#A1A1AA" }}>
          {backendUrl.replace("http://", "")}
        </Text>
        {isOnline ? (
          <Text className="text-ink-3 text-xs text-center mt-0.5">Last sync: {lastSyncAt ? "just now" : "—"}</Text>
        ) : (
          <>
            <Text className="text-warn text-xs text-center mt-0.5">Collecting data locally</Text>
            <Text className="text-ink-3 text-xs text-center mt-0.5">Will sync automatically when connected</Text>
          </>
        )}

        {isOnline ? (
          <TouchableOpacity onPress={() => syncNow().catch(() => {})} activeOpacity={0.8} className="mt-4 bg-indigo rounded-[14px] px-4 py-2">
            <Text className="text-white text-sm font-semibold">Sync now</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View className="mt-6 bg-surface border border-line rounded-[24px] p-6">
        <Text className="eyebrow">Data pipeline</Text>
        <View className="mt-4">
          <SyncPipeline isOnline={isOnline} />
        </View>
        <Text className="text-right text-xs mt-2" style={{ fontFamily: "DMMono_400Regular", color: isOnline ? "#A1A1AA" : "#D97706" }}>
          {isOnline ? "4.3 KB ready to upload" : `${queue.length} readings queued`}
        </Text>
      </View>

      <View className="mt-5 bg-surface border border-line rounded-[24px] overflow-hidden">
        <Text className="eyebrow px-5 pt-5">Upload queue</Text>
        {(queue.length ? queue : [
          { id: 1, filename: "sensor_batch_047.enc", size: "2.4 KB", status: isOnline ? "synced" : "queued" },
          { id: 2, filename: "location_cluster_1300.enc", size: "1.1 KB", status: isOnline ? "synced" : "queued" },
          { id: 3, filename: "density_log_today.enc", size: "0.8 KB", status: "synced" },
        ]).slice(0,3).map((q, idx, arr) => (
          <View key={q.id} className={`px-5 py-4 flex-row items-center justify-between ${idx === arr.length - 1 ? "" : "border-b border-line"}`}>
            <Text className="text-ink-3 text-xs" style={{ fontFamily: "DMMono_400Regular" }}>
              {q.filename}
            </Text>
            <View className="flex-row items-center gap-3">
              <Text className="text-ink-4 text-xs" style={{ fontFamily: "DMMono_400Regular" }}>
                {q.size}
              </Text>
              <View className={q.status === "synced" ? "pill-safe" : "pill-warn"}>
                <Text className={q.status === "synced" ? "text-safe" : "text-warn"}>
                  {q.status === "synced" ? "Synced" : "Queued"}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>

      <View className="mt-5 bg-surface border border-line rounded-[24px] p-6">
        <Text className="eyebrow">AI model</Text>
        <View className="mt-3 border-b border-line pb-3 flex-row justify-between">
          <Text className="text-sm text-ink" style={{ fontFamily: "DMMono_500Medium" }}>
            crowd_lite_v2.tflite
          </Text>
          <Text className="text-xs text-ink-4" style={{ fontFamily: "DMMono_400Regular" }}>
            1.8 MB
          </Text>
        </View>
        {[
          ["Version", "2.1.0 · updated 2h ago"],
          ["Trained on", "Sensors + CCTV heatmaps"],
          ["Accuracy", "94.2%"],
        ].map(([k, v], i) => (
          <View key={k} className={`flex-row justify-between ${i < 2 ? "border-b border-line py-3" : "pt-3"}`}>
            <Text className="text-xs text-ink-4">{k}</Text>
            <Text className="text-xs text-ink" style={{ fontFamily: "DMMono_400Regular" }}>
              {v}
            </Text>
          </View>
        ))}
      </View>

      <View className="mt-5 bg-indigo-soft rounded-[24px] p-6 mb-10">
        <Text className="eyebrow" style={{ color: "#4F46E5" }}>
          Your privacy
        </Text>
        <Text className="text-ink-2 text-sm leading-6 mt-2">
          All sensor data is encrypted with AES-256 on your device before it is ever stored or uploaded. No raw location coordinates, camera data, or personal identifiers are transmitted.
        </Text>
        <View className="mt-4 gap-3">
          {[
            "No camera data collected or used in real-time",
            "Location hashed to a 50m grid cell — exact coordinates never leave the device",
            "All stored data auto-deleted after 48 hours",
          ].map((t) => (
            <View key={t} className="flex-row items-start gap-3">
              <Text className="text-indigo font-bold mt-0.5">–</Text>
              <Text className="text-ink-2 text-sm flex-1">{t}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className="flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => (demoMode ? stopDemoSequence() : startDemoSequence())}
          activeOpacity={0.8}
          className="bg-surface border border-line rounded-full px-4 py-2"
        >
          <Text className="text-ink text-sm font-semibold">{demoMode ? "Demo: ON" : "Demo"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSensorsEnabled(!sensorsEnabled)}
          activeOpacity={0.8}
          className="bg-surface border border-line rounded-full px-4 py-2"
        >
          <Text className="text-ink text-sm font-semibold">{sensorsEnabled ? "Sensors: ON" : "Sensors: OFF"}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

