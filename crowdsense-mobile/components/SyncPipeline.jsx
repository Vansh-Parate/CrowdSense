import { useEffect } from "react";
import Svg, { Path, Rect, Text as SvgText } from "react-native-svg";
import Animated, { Easing, useAnimatedProps, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

const APath = Animated.createAnimatedComponent(Path);

export function SyncPipeline({ isOnline, width = 320, height = 130 }) {
  const dash = useSharedValue(0);

  useEffect(() => {
    if (!isOnline) return;
    dash.value = withRepeat(withTiming(-18, { duration: 800, easing: Easing.linear }), -1, false);
  }, [dash, isOnline]);

  const arrowProps = useAnimatedProps(() => ({ strokeDashoffset: dash.value }));

  const node = (x, y, label) => (
    <>
      <Rect x={x} y={y} width={76} height={34} rx={10} fill="#F5F4F1" stroke="#E8E6E1" />
      <SvgText x={x + 38} y={y + 22} fontSize={9} fill="#71717A" fontFamily="DMSans_600SemiBold" textAnchor="middle">
        {label}
      </SvgText>
    </>
  );

  const stroke = isOnline ? "#4F46E5" : "#D4D0C8";
  const dashArray = isOnline ? "6 4" : "3 6";

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {node(10, 46, "Phone sensors")}
      {node(92, 46, "AES-256")}
      {node(174, 46, "Local queue")}
      {node(256, 46, "Backend")}

      <APath
        animatedProps={isOnline ? arrowProps : undefined}
        d="M 86 63 L 92 63"
        stroke={stroke}
        strokeWidth={2}
        strokeDasharray={dashArray}
      />
      <APath
        animatedProps={isOnline ? arrowProps : undefined}
        d="M 168 63 L 174 63"
        stroke={stroke}
        strokeWidth={2}
        strokeDasharray={dashArray}
      />
      <APath
        animatedProps={isOnline ? arrowProps : undefined}
        d="M 250 63 L 256 63"
        stroke={stroke}
        strokeWidth={2}
        strokeDasharray={dashArray}
      />

      {/* Arrowheads */}
      <Path d="M 92 63 L 88 61 L 88 65 Z" fill={stroke} opacity={0.85} />
      <Path d="M 174 63 L 170 61 L 170 65 Z" fill={stroke} opacity={0.85} />
      <Path d="M 256 63 L 252 61 L 252 65 Z" fill={stroke} opacity={0.85} />
    </Svg>
  );
}

