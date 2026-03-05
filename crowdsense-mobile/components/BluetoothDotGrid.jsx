import { useEffect } from "react";
import Svg, { Circle } from "react-native-svg";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";

const ACircle = Animated.createAnimatedComponent(Circle);

function Dot({ i, cx, cy, isOn, anim }) {
  const animatedProps = useAnimatedProps(() => {
    if (!isOn) return { opacity: 1 };
    const delay = i * 0.03;
    const o = Math.max(0, Math.min(1, (anim.value - delay) / 0.6));
    return { opacity: o };
  }, [anim, i, isOn]);

  return <ACircle animatedProps={animatedProps} cx={cx} cy={cy} r={5} fill={isOn ? "#4F46E5" : "#EDECE8"} />;
}

export function BluetoothDotGrid({ detected = 0, total = 35 }) {
  const cols = 7;
  const rows = 5;
  const size = 150;
  const pad = 10;
  const gapX = (size - pad * 2) / (cols - 1);
  const gapY = (size - pad * 2) / (rows - 1);

  const anim = useSharedValue(0);
  useEffect(() => {
    anim.value = 0;
    anim.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [anim, detected]);

  return (
    <Svg width="100%" height={size} viewBox={`0 0 ${size} ${size}`}>
      {Array.from({ length: total }).map((_, i) => {
        const x = pad + (i % cols) * gapX;
        const y = pad + Math.floor(i / cols) * gapY;
        const isOn = i < detected;
        return <Dot key={i} i={i} cx={x} cy={y} isOn={isOn} anim={anim} />;
      })}
    </Svg>
  );
}

