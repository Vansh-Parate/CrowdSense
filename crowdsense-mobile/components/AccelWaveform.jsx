import { useEffect, useMemo, useState } from "react";
import Svg, { Polyline, Rect } from "react-native-svg";

function buildPoints(values, width, height, pad) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.001, max - min);
  return values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (width - pad * 2);
      const y = pad + (1 - (v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function AccelWaveform({ variance = 0.6, width = 320, height = 70 }) {
  const [vals, setVals] = useState(() => Array.from({ length: 20 }).map(() => 0.5));

  useEffect(() => {
    const t = setInterval(() => {
      setVals((prev) => {
        const last = prev[prev.length - 1];
        const amp = Math.max(0.08, Math.min(0.35, variance * 0.18));
        const next = Math.max(0, Math.min(1, last + (Math.random() - 0.5) * amp));
        return [...prev.slice(1), next];
      });
    }, 650);
    return () => clearInterval(t);
  }, [variance]);

  const pad = 10;
  const points = useMemo(() => buildPoints(vals, width, height, pad), [height, pad, vals, width]);
  const stroke = variance < 0.5 ? "#D97706" : "#059669";

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Rect x={0} y={0} width={width} height={height} rx={12} fill="#F5F4F1" />
      <Polyline points={points} fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

