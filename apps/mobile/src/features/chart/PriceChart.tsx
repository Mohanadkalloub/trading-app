import { useMemo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import type { HistoryPoint } from '@trading-app/shared';
import { useColors } from '@/ui/theme';
import { buildChartGeometry } from '@trading-app/core';

interface Props {
  points: readonly HistoryPoint[];
  color: string;
  height?: number;
  /** Dashed reference line, e.g. previous close on the 1D chart. */
  baseline?: number;
  /** Called with the touched point index while scrubbing, null when released. */
  onScrub?: (index: number | null) => void;
}

/**
 * Line + gradient area chart with touch scrubbing. Built on react-native-svg
 * (works in Expo Go and on web) rather than a heavy charting library:
 * the brief needs one chart type, and owning ~100 lines beats a dependency.
 */
export function PriceChart({ points, color, height = 240, baseline, onScrub }: Props) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  const geometry = useMemo(
    () => buildChartGeometry(points, width, height, { baseline, paddingRight: 10 }),
    [points, width, height, baseline],
  );

  // Plain responder props (no PanResponder/refs): each render gets fresh closures.
  const scrubTo = (x: number) => {
    if (!geometry) return;
    const index = geometry.indexAt(x);
    setActive(index);
    onScrub?.(index);
  };
  const release = () => {
    setActive(null);
    onScrub?.(null);
  };

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const activePoint = active !== null ? points[active] : undefined;
  const lastIndex = points.length - 1;

  return (
    <View
      style={{ height }}
      onLayout={onLayout}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => scrubTo(e.nativeEvent.locationX)}
      onResponderMove={(e) => scrubTo(e.nativeEvent.locationX)}
      onResponderRelease={release}
      onResponderTerminate={release}
      accessibilityRole="image"
      accessibilityLabel="Price chart. Touch and drag to inspect prices."
    >
      {geometry && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.28} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {baseline !== undefined && (
            <Line
              x1={0}
              x2={width}
              y1={geometry.y(baseline)}
              y2={geometry.y(baseline)}
              stroke={colors.textFaint}
              strokeDasharray="3 5"
              strokeWidth={1}
            />
          )}
          <Path d={geometry.area} fill="url(#fill)" />
          <Path d={geometry.line} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" />
          {activePoint ? (
            <>
              <Line
                x1={geometry.x(active!)}
                x2={geometry.x(active!)}
                y1={0}
                y2={height}
                stroke={colors.textMuted}
                strokeWidth={1}
              />
              <Circle cx={geometry.x(active!)} cy={geometry.y(activePoint.p)} r={5} fill={color} />
            </>
          ) : (
            <>
              <Circle
                cx={geometry.x(lastIndex)}
                cy={geometry.y(points[lastIndex]!.p)}
                r={8}
                fill={color}
                opacity={0.25}
              />
              <Circle cx={geometry.x(lastIndex)} cy={geometry.y(points[lastIndex]!.p)} r={4} fill={color} />
            </>
          )}
        </Svg>
      )}
    </View>
  );
}
