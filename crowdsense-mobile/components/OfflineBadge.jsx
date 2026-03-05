import { Text, View } from "react-native";

export function OfflineBadge({ isOnline }) {
  if (isOnline) {
    return (
      <View className="pill-safe flex-row items-center gap-1">
        <Text className="text-safe text-[10px] font-bold">●</Text>
        <Text className="text-safe text-[12px] font-semibold">Live</Text>
      </View>
    );
  }

  return (
    <View className="pill-muted flex-row items-center gap-1">
      <Text className="text-ink-3 text-[10px] font-bold">◌</Text>
      <Text className="text-ink-3 text-[12px] font-semibold">Offline</Text>
    </View>
  );
}

