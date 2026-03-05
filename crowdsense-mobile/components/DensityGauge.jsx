import { useEffect, useMemo } from "react";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";

import { statusColor } from "../lib/zones";

const APath = Animated.createAnimatedComponent(Path);

function polarToCartesian(cx, cy, r, angleDeg) {
  const a = (Math.PI / 180) * angleDeg;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export function DensityGauge({ density = 0.5, status = "warn", size = 200 }) {
  const r = 90;
  const cx = size / 2;
  const cy = size / 2 + 20;

  const start = 180;
  const end = 0;
  const arcPath = useMemo(() => describeArc(cx, cy, r, start, end), [cx, cy]);

  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(Math.max(0, Math.min(1, density)), { duration: 800, easing: Easing.out(Easing.cubic) });
  }, [density, progress]);

  // Approx path length for dash math: half circumference
  const halfCirc = Math.PI * r;
  const animatedProps = useAnimatedProps(() => {
    const dashOffset = halfCirc * (1 - progress.value);
    return { strokeDashoffset: dashOffset };
  });

  const color = statusColor(status);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <G>
        <Path d={arcPath} stroke="#EDECE8" strokeWidth={14} fill="none" strokeLinecap="round" />
        <APath
          animatedProps={animatedProps}
          d={arcPath}
          stroke={color}
          strokeWidth={14}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${halfCirc} ${halfCirc}`}
        />
        <Circle cx={cx} cy={cy} r={56} fill="#FFFFFF" opacity={0.0} />
        <SvgText
          x={cx}
          y={cy - 4}
          fontSize={36}
          fontFamily="DMSans_700Bold"
          fill={color}
          textAnchor="middle"
        >
          {`${Math.round(density * 100)}%`}
        </SvgText>
        <SvgText x={cx} y={cy + 22} fontSize={13} fontFamily="DMSans_400Regular" fill="#A1A1AA" textAnchor="middle">
          density
        </SvgText>
      </G>
    </Svg>
  );
}

