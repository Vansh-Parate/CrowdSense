import { useEffect, useMemo } from "react";
import Svg, { Line, Rect } from "react-native-svg";
import Animated, { Easing, useAnimatedProps, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

const ADot = Animated.createAnimatedComponent(Rect);

function Dot({ p, drift, fill }) {
  const animatedProps = useAnimatedProps(() => {
    const ox = (p.id % 2 === 0 ? 1 : -1) * 2 * drift.value;
    const oy = (p.id % 3 === 0 ? 1 : -1) * 2 * drift.value;
    return { x: p.x + ox, y: p.y + oy };
  }, [drift, p.id, p.x, p.y]);

  return <ADot animatedProps={animatedProps} width={6} height={6} rx={3} fill={fill} opacity={0.7} />;
}

function randn() {
  // Box–Muller
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

export function GPSScatterPlot({ density = 0.72, width = 320, height = 90 }) {
  const n = Math.max(6, Math.round(density * 40));
  const points = useMemo(() => {
    const cx = width / 2;
    const cy = height / 2;
    const spread = 10 + (1 - density) * 18;
    return Array.from({ length: n }).map((_, i) => ({
      id: i,
      x: cx + randn() * spread,
      y: cy + randn() * spread,
    }));
  }, [density, height, n, width]);

  const drift = useSharedValue(0);
  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [drift]);

  const fill = density > 0.6 ? "#D97706" : "#059669";

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Rect x={0} y={0} width={width} height={height} rx={12} fill="#F5F4F1" />
      <Line x1={width / 2} y1={10} x2={width / 2} y2={height - 10} stroke="#D4D0C8" strokeWidth={1} />
      <Line x1={10} y1={height / 2} x2={width - 10} y2={height / 2} stroke="#D4D0C8" strokeWidth={1} />
      {points.map((p) => (
        <Dot key={p.id} p={p} drift={drift} fill={fill} />
      ))}
    </Svg>
  );
}

