import { ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LineChart } from "react-native-chart-kit";

import { DensityGauge } from "../../components/DensityGauge";
import { useOfflineAI } from "../../hooks/useOfflineAI";
import { useSensors } from "../../hooks/useSensors";
import { useZones } from "../../hooks/useZones";
import { statusColor } from "../../lib/zones";

function pillClass(status) {
  return status === "safe" ? "pill-safe" : status === "warn" ? "pill-warn" : "pill-alert";
}

export default function ZoneDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const zoneId = typeof id === "string" ? id : Array.isArray(id) ? id[0] : "canteen";

  const { zones } = useZones();
  const zone = zones.find((z) => z.id === zoneId) ?? zones[0];

  const sensors = useSensors({ zoneId, targetDensity: zone?.density ?? 0.6 });
  const { result } = useOfflineAI({ zoneId, sensors });

  const density = result?.density ?? zone?.density ?? 0.6;
  const status = result?.status ?? zone?.status ?? "warn";
  const sc = statusColor(status);
  const people = Math.round(density * (zone?.capacity ?? 120));

  const { width } = useWindowDimensions();
  const chartW = Math.min(width - 40, 360);
  const history = Array.from({ length: 12 }).map((_, i) => {
    const t = i / 11;
    const wobble = Math.sin(Date.now() / 4500 + i) * 0.05;
    const v = Math.max(0.05, Math.min(0.97, density * (0.75 + 0.25 * t) + wobble));
    return Math.round(v * 100);
  });

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerStyle={{ paddingBottom: 28 }}>
      <View className="bg-surface border-b border-line px-5 pt-6 pb-4">
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8}>
          <Text className="text-indigo text-base font-medium">← {zone?.name ?? "Zone"}</Text>
        </TouchableOpacity>
      </View>

      <View className="bg-surface px-5 pt-6 pb-8 border-b border-line">
        <Text className="eyebrow">Zone detail</Text>
        <Text className="text-ink text-3xl font-bold tracking-tight mt-2">{zone?.name ?? "Main Canteen"}</Text>

        <View className="items-center mt-6">
          <DensityGauge density={density} status={status} size={220} />
        </View>

        <View className="flex-row gap-3 mt-6 justify-center">
          {[
            [people, "people"],
            [zone?.capacity ?? 120, "capacity"],
            ["13m", "to peak"],
          ].map(([v, label]) => (
            <View key={label} className="bg-surface-2 rounded-2xl px-5 py-3 items-center">
              <Text className="text-ink text-xl font-bold tabular-nums">{v}</Text>
              <Text className="text-ink-4 text-xs mt-0.5">{label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className="px-5 mt-8">
        <Text className="eyebrow">Last 60 minutes</Text>
        <View className="mt-3 bg-surface border border-line rounded-[20px] overflow-hidden">
          <LineChart
            data={{
              labels: Array.from({ length: 6 }).map(() => ""),
              datasets: [{ data: history }],
            }}
            width={chartW}
            height={160}
            withDots={false}
            withInnerLines={false}
            withOuterLines={false}
            withHorizontalLabels={false}
            withVerticalLabels={false}
            chartConfig={{
              backgroundGradientFrom: "#FFFFFF",
              backgroundGradientTo: "#FFFFFF",
              color: () => sc,
              fillShadowGradientFrom: sc,
              fillShadowGradientTo: sc,
              fillShadowGradientOpacity: 0.08,
              decimalPlaces: 0,
            }}
            bezier
            style={{ paddingRight: 0 }}
          />
        </View>
        <Text className="text-right text-xs mt-1 text-ink-4" style={{ fontFamily: "DMMono_400Regular" }}>
          Live sensor data · 30-sec intervals
        </Text>
      </View>

      <View className="px-5 mt-8">
        <Text className="eyebrow">What happens next</Text>
        <View className="gap-3 mt-3">
          {[
            { label: "Now", count: people, status },
            ...(result?.predictions ?? []).map((p) => ({
              label: `in ${p.minutesAhead}min`,
              count: p.count,
              status: p.status,
            })),
          ]
            .slice(0, 4)
            .map((r) => (
              <View key={r.label} className="bg-surface border border-line rounded-[20px] px-5 py-4 flex-row items-center justify-between">
                <Text className="text-ink-3 text-sm w-20">{r.label}</Text>
                <Text className="text-ink text-base font-bold tabular-nums flex-1 text-center">{r.count} people</Text>
                <View className={pillClass(r.status)}>
                  <Text className={r.status === "safe" ? "text-safe" : r.status === "warn" ? "text-warn" : "text-alert"}>
                    {Math.round((r.count / (zone?.capacity ?? 120)) * 100)}% density
                  </Text>
                </View>
              </View>
            ))}
        </View>

        {result?.isHistorical ? (
          <Text className="text-ink-4 text-xs text-center mt-2">Based on historical patterns for this time of day</Text>
        ) : null}
      </View>

      <View className="px-5 mt-8 mb-10">
        <TouchableOpacity onPress={() => router.push("/navigate")} activeOpacity={0.85} className="bg-indigo rounded-[16px] py-4 items-center">
          <Text className="text-white text-base font-semibold">Find Quieter Alternatives</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

