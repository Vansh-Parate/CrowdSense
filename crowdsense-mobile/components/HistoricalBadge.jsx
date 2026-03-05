import { Text, View } from "react-native";

export function HistoricalBadge({ visible }) {
  if (!visible) return null;
  return (
    <View className="pill-muted">
      <Text className="text-ink-3 text-[12px] font-semibold">Historical est.</Text>
    </View>
  );
}

