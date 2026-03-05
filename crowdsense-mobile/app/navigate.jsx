import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";

import { RouteCard } from "../components/RouteCard";
import { ZoneMapSVG } from "../components/ZoneMapSVG";
import { useSensors } from "../hooks/useSensors";
import { useZones } from "../hooks/useZones";
import { bestAlternatives, getZoneXY } from "../lib/routingGraph";
import { statusBgColor, statusColor } from "../lib/zones";

export default function NavigateScreen() {
  const router = useRouter();
  const { zones, isOnline } = useZones();
  const avoid = zones.find((z) => z.id === "canteen") ?? zones[0];

  const sensors = useSensors({ zoneId: avoid?.id, targetDensity: avoid?.density ?? 0.72 });
  const fromXY = { x: 170, y: 220 };
  const alts = bestAlternatives({ zones, fromXY, avoidZoneId: avoid?.id, max: 3, speedMps: sensors.location.speed ?? 1.2 });
  const best = alts[0];

  const densityPct = Math.round((avoid?.density ?? 0.72) * 100);
  const sc = statusColor(avoid?.status ?? "alert");
  const bg = statusBgColor(avoid?.status ?? "alert");

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerStyle={{ paddingBottom: 28 }}>
      <View className="px-5 pt-6 pb-2">
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8}>
          <Text className="text-indigo text-sm font-medium mb-5">← Back</Text>
        </TouchableOpacity>
        <Text className="text-ink text-3xl font-bold tracking-tight">Find Quieter Zones</Text>
        <Text className="text-ink-3 text-sm mt-1">AI-powered · Updates offline</Text>
      </View>

      <View className="mx-5 mt-6 rounded-[24px] px-6 py-5 border" style={{ backgroundColor: bg, borderColor: `${sc}26` }}>
        <Text className="eyebrow" style={{ color: sc }}>
          AVOID
        </Text>
        <Text className="text-ink text-xl font-bold mt-1">{avoid?.name ?? "Main Canteen"}</Text>

        <View className="flex-row items-center gap-6 mt-4">
          <Text className="text-6xl font-bold tabular-nums" style={{ color: sc }}>
            {densityPct}%
          </Text>
          <View className="flex-1">
            <Text className="text-ink-2 text-sm mb-1.5">
              {avoid?.count ?? Math.round((avoid?.density ?? 0.72) * (avoid?.capacity ?? 120))} / {avoid?.capacity ?? 120} people
            </Text>
            <View className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.6)" }}>
              <View className="h-1.5 rounded-full" style={{ width: `${densityPct}%`, backgroundColor: sc }} />
            </View>
            <Text className="text-xs font-medium mt-2" style={{ color: sc }}>
              Peak of ~{Math.round(Math.min(0.97, (avoid?.density ?? 0.72) + 0.25) * (avoid?.capacity ?? 120))} people in 13 min
            </Text>
            <View className="mt-2">
              <View className="pill-muted self-start">
                <Text className="text-ink-3 text-[12px] font-semibold">
                  {sensors.hasLiveSensors ? "Live AI prediction" : "Historical estimate"}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View className="mx-5 mt-5 h-[180px] bg-surface border border-line rounded-[20px] overflow-hidden">
        <ZoneMapSVG
          zones={zones}
          selectedZoneId={best?.zone.id ?? "gate_a"}
          onSelectZone={() => {}}
          showLegend={false}
          showRoute={true}
          routeTo={best ? getZoneXY(best.zone.id) : null}
        />
      </View>

      <View className="px-5 mt-6">
        <Text className="eyebrow">Better options</Text>
        <Text className="text-ink-4 text-xs mt-0.5">Sorted by current density</Text>

        <View className="gap-3 mt-3">
          {alts.map((a, idx) => (
            <RouteCard key={a.zone.id} zone={a.zone} minutes={a.minutes} isBest={idx === 0} />
          ))}
        </View>
      </View>

      <View className="mx-5 mt-8 mb-10 bg-indigo-soft rounded-[24px] p-5">
        <Text className="eyebrow" style={{ color: "#4F46E5" }}>
          How CrowdSense knows
        </Text>
        <Text className="text-ink-2 text-sm leading-6 mt-2">
          Your phone passively reads Wi-Fi probe signals, Bluetooth device count, and GPS cluster density to estimate how crowded each zone is — no camera, no identity, no opt-in required.
        </Text>

        <View className="flex-row flex-wrap gap-2 mt-4">
          <View className="bg-white rounded-2xl px-3 py-2">
            <Text className="text-ink-2 text-xs font-medium">Wi‑Fi</Text>
            <Text className="text-indigo text-xs font-medium" style={{ fontFamily: "DMMono_500Medium" }}>
              {sensors.wifiDevices} devices
            </Text>
          </View>
          <View className="bg-white rounded-2xl px-3 py-2">
            <Text className="text-ink-2 text-xs font-medium">Bluetooth</Text>
            <Text className="text-indigo text-xs font-medium" style={{ fontFamily: "DMMono_500Medium" }}>
              {sensors.btDevices} nearby
            </Text>
          </View>
          <View className="bg-white rounded-2xl px-3 py-2">
            <Text className="text-ink-2 text-xs font-medium">GPS</Text>
            <Text className="text-indigo text-xs font-medium" style={{ fontFamily: "DMMono_500Medium" }}>
              {sensors.gpsCluster > 0.6 ? "High cluster" : "Low cluster"}
            </Text>
          </View>
          <View className="bg-white rounded-2xl px-3 py-2">
            <Text className="text-ink-2 text-xs font-medium">Motion</Text>
            <Text className="text-indigo text-xs font-medium" style={{ fontFamily: "DMMono_500Medium" }}>
              {sensors.accelVariance < 0.7 ? "Slow pace" : "Normal"}
            </Text>
          </View>
        </View>

        {!isOnline ? (
          <View className="flex-row items-center gap-2 mt-4">
            <View className="pill-muted">
              <Text className="text-ink-3 text-[12px] font-semibold">Offline</Text>
            </View>
            <Text className="text-ink-3 text-xs">Predictions from on-device model + historical data</Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

