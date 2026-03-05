import { useEffect } from "react";
import { Easing, useSharedValue, withTiming } from "react-native-reanimated";

export function useCountUp(value, { duration = 450 } = {}) {
  const v = useSharedValue(value ?? 0);

  useEffect(() => {
    v.value = withTiming(value ?? 0, { duration, easing: Easing.out(Easing.cubic) });
  }, [duration, value, v]);

  return v;
}

