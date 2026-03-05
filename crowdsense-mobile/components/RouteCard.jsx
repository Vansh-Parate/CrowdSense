import { Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";

import { statusColor } from "../lib/zones";

function Pill({ status, text }) {
  const cls = status === "safe" ? "pill-safe" : status === "warn" ? "pill-warn" : "pill-alert";
  return (
    <View className={cls}>
      <Text className={status === "safe" ? "text-safe" : status === "warn" ? "text-warn" : "text-alert"}>{text}</Text>
    </View>
  );
}

export function RouteCard({ zone, minutes = 3, isBest = false }) {
  const router = useRouter();
  const densityPct = Math.round((zone.density ?? 0.5) * 100);
  const sc = statusColor(zone.status ?? "warn");

  return (
    <View className="bg-surface border border-line rounded-[24px] p-5 overflow-hidden">
      {isBest && (
        <View className="absolute top-0 left-0 bg-indigo px-3 py-1 rounded-br-2xl rounded-tl-[22px]">
          <Text className="text-white text-[10px] font-bold">BEST OPTION</Text>
        </View>
      )}

      <View className="flex-row items-start justify-between mt-1">
        <View>
          <Text className="text-ink text-lg font-semibold">{zone.name}</Text>
          <Text className="text-ink-3 text-xs mt-0.5">{minutes} min walk</Text>
        </View>
        <View className="items-end">
          <Text className="text-4xl font-bold tabular-nums" style={{ color: sc }}>
            {densityPct}%
          </Text>
          <Text className="text-ink-4 text-xs -mt-1">density</Text>
        </View>
      </View>

      <View className="mt-4 mb-4 h-px bg-line" />

      <View className="flex-row items-center justify-between">
        <Pill
          status={zone.status ?? "warn"}
          text={`${zone.status === "safe" ? "Low" : zone.status === "warn" ? "Moderate" : "High"} · ${zone.count} of ${
            zone.capacity
          } people`}
        />
        <TouchableOpacity onPress={() => router.push(`/zones/${zone.id}`)} activeOpacity={0.8}>
          <Text className="text-indigo text-sm font-semibold">Get directions</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

