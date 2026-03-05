import { useEffect, useMemo } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSpring } from "react-native-reanimated";

function Bar({ idx, baseHeight, jitter, isOn }) {
  const animated = useAnimatedStyle(() => {
    const wobble = (idx % 2 === 0 ? 1 : -1) * 4 * jitter.value;
    return { height: baseHeight + wobble };
  }, [baseHeight, idx, jitter]);

  return (
    <Animated.View style={[{ width: 28, borderRadius: 6 }, animated]} className={isOn ? "bg-indigo" : "bg-surface-3"} />
  );
}

export function SensorSignalBars({ count = 0, maxCount = 80 }) {
  const bars = useMemo(() => [8, 14, 20, 28, 36, 44, 36, 28], []);
  const filled = Math.max(0, Math.min(bars.length, Math.round((count / maxCount) * bars.length)));

  const jitter = useSharedValue(0);
  useEffect(() => {
    jitter.value = withRepeat(withSpring(1, { damping: 9, stiffness: 80 }), -1, true);
  }, [jitter]);

  return (
    <View className="flex-row gap-1.5">
      {bars.map((h, idx) => (
        <Bar key={idx} idx={idx} baseHeight={h} jitter={jitter} isOn={idx < filled} />
      ))}
    </View>
  );
}

