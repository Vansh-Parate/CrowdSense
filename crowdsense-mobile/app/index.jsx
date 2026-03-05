import { useMemo, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { HistoricalBadge } from "../components/HistoricalBadge";
import { OfflineBadge } from "../components/OfflineBadge";
import { ProactiveAlert } from "../components/ProactiveAlert";
import { ZoneMapSVG } from "../components/ZoneMapSVG";
import { useOfflineAI } from "../hooks/useOfflineAI";
import { useSensors } from "../hooks/useSensors";
import { useZones } from "../hooks/useZones";
import { ZONES, densityToStatus, statusColor } from "../lib/zones";

function pillClass(status) {
  return status === "safe" ? "pill-safe" : status === "warn" ? "pill-warn" : "pill-alert";
}

export default function HomeScreen() {
  const { zones, cachedAgeMin, isOnline } = useZones();
  const [selectedZoneId, setSelectedZoneId] = useState("canteen");

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? zones[0],
    [selectedZoneId, zones]
  );

  const sensors = useSensors({ zoneId: selectedZone?.id, targetDensity: selectedZone?.density ?? 0.72 });
  const { result } = useOfflineAI({ zoneId: selectedZone?.id, sensors: { ...sensors, hasLiveSensors: sensors.hasLiveSensors } });

  const density = result?.density ?? selectedZone?.density ?? 0.55;
  const status = result?.status ?? selectedZone?.status ?? "warn";
  const sc = statusColor(status);
  const count = Math.round(density * (selectedZone?.capacity ?? 120));

  const rising = selectedZone?.trend === "rising" || (result?.predictions?.[0]?.density ?? density) < (result?.predictions?.[1]?.density ?? density);
  const showAlert = density > 0.65 || rising;

  // Always show all 4 zones on map: merge with canonical ZONES, and keep selected zone in sync with AI output.
  const mapZones = useMemo(() => {
    const byId = new Map(zones.map((z) => [z.id, z]));
    return ZONES.map((z) => {
      const from = byId.get(z.id);
      let d = from?.density ?? 0.5;
      let c = from?.count ?? Math.round(d * z.capacity);
      if (z.id === selectedZoneId) {
        d = density;
        c = count;
      }
      return {
        ...z,
        ...from,
        density: d,
        count: c,
        status: densityToStatus(d),
      };
    });
  }, [zones, density, count, selectedZoneId]);

  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const expandedH = Math.round(screenH * 0.7);
  const collapsedH = 240 + insets.bottom;
  const travel = Math.max(1, expandedH - collapsedH);

  // 0 = collapsed (short), 1 = expanded (tall)
  const sheetProgress = useSharedValue(0);

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      const next = sheetProgress.value - e.changeY / travel;
      sheetProgress.value = Math.max(0, Math.min(1, next));
    })
    .onEnd(() => {
      const snap = sheetProgress.value > 0.5 ? 1 : 0;
      sheetProgress.value = withSpring(snap, { damping: 18, stiffness: 140 });
    });

  const sheetStyle = useAnimatedStyle(() => {
    const h = collapsedH + (expandedH - collapsedH) * sheetProgress.value;
    return { height: h };
  });

  const fadeExpanded = useAnimatedStyle(() => {
    const o = interpolate(sheetProgress.value, [0, 1], [0, 1], Extrapolation.CLAMP);
    return { opacity: o };
  });

  const collapseSheet = () => {
    sheetProgress.value = withSpring(0, { damping: 18, stiffness: 140 });
  };

  return (
    <View className="flex-1 bg-canvas">
      {/* Full-screen map: all 4 zones, tappable buildings (no wrapper so building onPress works) */}
      <View className="absolute inset-0" pointerEvents="box-none">
        <ZoneMapSVG
          zones={mapZones}
          selectedZoneId={selectedZoneId}
          onSelectZone={setSelectedZoneId}
          campusTranslateY={-95}
          campusScale={1.08}
        />
      </View>

      {/* Top status bar */}
      <View
        className="absolute left-0 right-0 border-b border-line px-5 py-3"
        style={{ paddingTop: insets.top + 8, backgroundColor: "rgba(255,255,255,0.85)" }}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-ink text-base font-semibold">CrowdSense</Text>
            {isOnline ? (
              <Text className="text-ink-4 text-xs mt-0.5">VESIT Campus · Live</Text>
            ) : (
              <Text className="text-warn text-xs mt-0.5">
                Offline · Cached {cachedAgeMin ?? "—"} min ago
              </Text>
            )}
          </View>
          <OfflineBadge isOnline={isOnline} />
        </View>
      </View>

      {/* Bottom sheet */}
      <GestureDetector gesture={pan}>
        <Animated.View
          className="absolute left-0 right-0 bottom-0 bg-surface rounded-t-[28px] border border-line shadow-lg"
          style={[{ paddingBottom: insets.bottom }, sheetStyle]}
        >
          <View className="items-center py-2">
            <View className="w-10 h-1 bg-line-strong rounded-full" />
          </View>

          <View className="px-5 flex-row items-center justify-between">
            <View>
              <Text className="eyebrow">You are near</Text>
              <Text className="text-ink text-2xl font-bold tracking-tight mt-0.5">{selectedZone?.name ?? "Zone"}</Text>
            </View>
            <HistoricalBadge visible={!!result?.isHistorical} />
          </View>

          <View className="px-5 mt-3 flex-row items-center gap-5">
            <Text className="text-5xl font-bold tabular-nums" style={{ color: sc }}>
              {Math.round(density * 100)}%
            </Text>
            <View className="w-px h-10 bg-line mx-1" />
            <View className="flex-1">
              <Text className="text-ink-2 text-sm font-semibold">
                {count} of {selectedZone?.capacity ?? 120} people
              </Text>
              {rising ? (
                <Text className="text-warn text-xs mt-1">↑ Rising · Peak in 13 min</Text>
              ) : (
                <Text className="text-ink-3 text-xs mt-1">→ Stable</Text>
              )}
            </View>
          </View>

          <View className="px-5 mt-4">{showAlert ? <ProactiveAlert minutesToPeak={13} zoneName={selectedZone?.name} /> : null}</View>

          {/* Zone chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-5 mt-4">
            {mapZones.map((z) => {
              const active = z.id === selectedZoneId;
              const dot = statusColor(z.status ?? "warn");
              return (
                <TouchableOpacity
                  key={z.id}
                  onPress={() => setSelectedZoneId(z.id)}
                  activeOpacity={0.85}
                  className={
                    active
                      ? "bg-indigo-soft border border-indigo-mid rounded-2xl px-4 py-2.5 mr-3"
                      : "bg-surface-2 rounded-2xl px-4 py-2.5 mr-3"
                  }
                >
                  <View className="flex-row items-center gap-2">
                    <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dot }} />
                    <Text className={active ? "text-indigo text-xs font-semibold" : "text-ink text-xs font-semibold"}>
                      {z.name}
                    </Text>
                  </View>
                  <Text className="text-ink-3 text-xs mt-1">{Math.round((z.density ?? 0.5) * 100)}%</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Expanded content */}
          <Animated.View style={fadeExpanded} className="px-5 mt-6">
            <Text className="eyebrow">Next 60 minutes</Text>
            <View className="mt-3">
              {(result?.predictions ?? [])
                .map((p) => ({
                  label: `in ${p.minutesAhead} min`,
                  count: p.count,
                  status: p.status,
                }))
                .map((row) => (
                  <View key={row.label} className="flex-row items-center justify-between py-3 border-b border-line">
                    <Text className="text-ink-3 text-sm">{row.label}</Text>
                    <Text className="text-ink text-base font-bold tabular-nums">{row.count} people</Text>
                    <View className={pillClass(row.status)}>
                      <Text className={row.status === "safe" ? "text-safe" : row.status === "warn" ? "text-warn" : "text-alert"}>
                        {row.status === "safe" ? "Low" : row.status === "warn" ? "Moderate" : "High"}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>

            {result?.isHistorical ? (
              <View className="bg-surface-2 rounded-2xl p-4 mt-4">
                <Text className="text-ink-3 text-xs">Historical estimate · No live sensor data</Text>
                <Text className="text-ink-3 text-xs mt-1">Based on typical Mondays at this hour from on-device patterns.</Text>
              </View>
            ) : (
              <Text className="text-ink-4 text-xs text-center mt-4">Predicted by on-device AI · Sensors active</Text>
            )}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

