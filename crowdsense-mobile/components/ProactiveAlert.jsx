import { Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";

export function ProactiveAlert({ minutesToPeak = 13, zoneName = "Main Canteen" }) {
  const router = useRouter();
  return (
    <View className="bg-warn-bg rounded-[20px] px-4 py-4 border border-warn/15">
      <View className="flex-row items-start gap-3">
        <View className="w-10 h-10 rounded-full bg-warn items-center justify-center">
          <Text className="text-white text-xl font-bold">!</Text>
        </View>
        <View className="flex-1">
          <Text className="text-ink text-sm font-bold">Heads up</Text>
          <Text className="text-ink-2 text-sm leading-5 mt-0.5">
            {zoneName} will be packed in about {minutesToPeak} minutes.
          </Text>
          <TouchableOpacity onPress={() => router.push("/navigate")} activeOpacity={0.8}>
            <Text className="text-indigo text-sm font-semibold mt-2">Find quieter routes →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

