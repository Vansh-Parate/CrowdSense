import { useEffect } from "react";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { statusColor } from "../lib/zones";

const ARect = Animated.createAnimatedComponent(Rect);
const ACircle = Animated.createAnimatedComponent(Circle);

function ZoneBuilding({ zone, density, status, isSelected, onPress }) {
  const stripeW = useSharedValue(0);
  const glow = useSharedValue(0.15);

  useEffect(() => {
    stripeW.value = withSpring(zone.w * Math.max(0.06, Math.min(1, density)), { damping: 18, stiffness: 140 });
  }, [density, stripeW, zone.w]);

  useEffect(() => {
    if (status === "warn" || status === "alert") {
      glow.value = withRepeat(withTiming(0.55, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1, true);
    } else {
      glow.value = withTiming(0, { duration: 250 });
    }
  }, [glow, status]);

  const stripeProps = useAnimatedProps(() => ({ width: stripeW.value }));
  const glowProps = useAnimatedProps(() => ({ opacity: glow.value }));

  const sc = statusColor(status);
  const clipId = `clip_${zone.id}`;

  return (
    <G onPress={onPress}>
      {/* shadow */}
      <Rect x={zone.x + 3} y={zone.y + 3} width={zone.w} height={zone.h} rx={10} fill="#00000008" />
      {/* body */}
      <Rect x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx={8} fill="#FFFFFF" stroke="#D4D0C8" strokeWidth={1} />

      <Defs>
        <ClipPath id={clipId}>
          <Rect x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx={8} />
        </ClipPath>
      </Defs>

      {/* density flood tint */}
      <Rect
        x={zone.x}
        y={zone.y}
        width={zone.w}
        height={zone.h}
        clipPath={`url(#${clipId})`}
        fill={sc}
        fillOpacity={Math.max(0.03, Math.min(0.25, density * 0.25))}
      />

      {/* status stripe */}
      <ARect
        animatedProps={stripeProps}
        x={zone.x}
        y={zone.y + zone.h - 4}
        height={4}
        rx={2}
        fill={sc}
      />

      {/* glow ring for warn/alert */}
      {(status === "warn" || status === "alert") && (
        <ARect
          animatedProps={glowProps}
          x={zone.x - 5}
          y={zone.y - 5}
          width={zone.w + 10}
          height={zone.h + 10}
          rx={10}
          fill="none"
          stroke={sc}
          strokeWidth={1.5}
        />
      )}

      {/* label + count */}
      <SvgText x={zone.x + 10} y={zone.y + 22} fontSize={10} fill="#71717A" fontFamily="DMSans_400Regular">
        {zone.name}
      </SvgText>
      <SvgText x={zone.x + 10} y={zone.y + 48} fontSize={15} fontWeight={700} fill="#18181B" fontFamily="DMSans_700Bold">
        {Math.round((zone.count ?? 0) / 1).toString()}
      </SvgText>

      {isSelected && (
        <Rect x={zone.x - 3} y={zone.y - 3} width={zone.w + 6} height={zone.h + 6} rx={10} fill="none" stroke="#4F46E5" strokeWidth={2} />
      )}
    </G>
  );
}

export function ZoneMapSVG({
  zones,
  selectedZoneId,
  onSelectZone,
  user = { x: 170, y: 220, heading: 20 },
  showLegend = true,
  routeTo = null, // { x, y }
  showRoute = false,
  campusTranslateY = -40,
  campusScale = 1,
}) {
  const pulseR = useSharedValue(7);
  const pulseO = useSharedValue(1);

  useEffect(() => {
    pulseR.value = withRepeat(withTiming(22, { duration: 2000, easing: Easing.out(Easing.quad) }), -1, false);
    pulseO.value = withRepeat(withTiming(0, { duration: 2000, easing: Easing.out(Easing.quad) }), -1, false);
  }, [pulseO, pulseR]);

  const pulseCircleProps = useAnimatedProps(() => ({ r: pulseR.value, opacity: pulseO.value }));

  const headingArc = (() => {
    const a = ((user.heading ?? 20) - 90) * (Math.PI / 180);
    const cx = user.x;
    const cy = user.y;
    const r = 14;
    const start = { x: cx + Math.cos(a - 0.4) * r, y: cy + Math.sin(a - 0.4) * r };
    const end = { x: cx + Math.cos(a + 0.4) * r, y: cy + Math.sin(a + 0.4) * r };
    return `M ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y}`;
  })();

  return (
    <Svg width="100%" height="100%" viewBox="0 0 480 360">
      {/* Shift campus up slightly so more of it sits under the header on Home. */}
      <G transform={`translate(0,${campusTranslateY}) scale(${campusScale})`}>
        {/* Layer 1 — ground */}
        <Rect x="0" y="0" width="480" height="360" fill="#F5F4F1" />
        {Array.from({ length: 9 }).map((_, i) => (
          <Line key={`r${i}`} x1={40 + i * 50} y1={0} x2={40 + i * 50} y2={360} stroke="#E8E6E1" strokeWidth={1} />
        ))}
        {Array.from({ length: 7 }).map((_, i) => (
          <Line key={`c${i}`} x1={0} y1={30 + i * 50} x2={480} y2={30 + i * 50} stroke="#E8E6E1" strokeWidth={1} />
        ))}
        <Circle cx={40} cy={320} r={22} fill="#D1FAE5" opacity={0.5} />
        <Circle cx={450} cy={60} r={18} fill="#D1FAE5" opacity={0.5} />
        <Circle cx={430} cy={320} r={26} fill="#D1FAE5" opacity={0.5} />
        <Rect x={360} y={290} width={110} height={55} fill="none" stroke="#E8E6E1" strokeWidth={0.5} strokeDasharray="3 2" rx={8} />

        {/* Layer 2 — buildings */}
        {zones.map((z) => (
          <ZoneBuilding
            key={z.id}
            zone={z}
            density={z.density ?? 0.5}
            status={z.status ?? "warn"}
            isSelected={z.id === selectedZoneId}
            onPress={() => onSelectZone?.(z.id)}
          />
        ))}

        {/* Layer 4 — routing overlay */}
        {showRoute && routeTo && (
          <Path
            d={`M ${user.x} ${user.y} L ${routeTo.x} ${routeTo.y}`}
            stroke="#4F46E5"
            strokeWidth={2}
            strokeDasharray="6 4"
            fill="none"
          />
        )}

        {/* Layer 3 — user */}
        <Circle cx={user.x} cy={user.y} r={7} fill="#4F46E5" />
        <Path d={headingArc} stroke="#4F46E5" strokeWidth={2} fill="none" />
        <ACircle animatedProps={pulseCircleProps} cx={user.x} cy={user.y} stroke="#4F46E5" fill="none" strokeWidth={1} />
        <SvgText x={user.x - 7} y={user.y + 20} fontSize={9} fill="#4F46E5" fontFamily="DMSans_600SemiBold">
          You
        </SvgText>
      </G>

      {/* Layer 5 — legend (kept anchored near bottom-right) */}
      {showLegend && (
        <G>
          <Rect x={338} y={275} width={130} height={70} rx={14} fill="#FFFFFFCC" stroke="#E8E6E1" />
          <Rect x={350} y={292} width={8} height={8} fill="#059669" rx={2} />
          <SvgText x={364} y={300} fontSize={9} fill="#A1A1AA" fontFamily="DMSans_400Regular">
            Low density
          </SvgText>
          <Rect x={350} y={310} width={8} height={8} fill="#D97706" rx={2} />
          <SvgText x={364} y={318} fontSize={9} fill="#A1A1AA" fontFamily="DMSans_400Regular">
            Moderate
          </SvgText>
          <Rect x={350} y={328} width={8} height={8} fill="#DC2626" rx={2} />
          <SvgText x={364} y={336} fontSize={9} fill="#A1A1AA" fontFamily="DMSans_400Regular">
            High density
          </SvgText>
        </G>
      )}
    </Svg>
  );
}

