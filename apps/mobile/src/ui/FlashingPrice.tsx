import { useEffect, useMemo, useState } from 'react';
import { Animated, type StyleProp, type TextStyle } from 'react-native';
import { formatPrice } from '@trading-app/core';
import { typography, useColors } from './theme';

/**
 * Price that briefly tints green/red when it ticks, the convention traders
 * expect. Animates color only (cheap; no layout work).
 */
export function FlashingPrice({ value, style }: { value: number; style?: StyleProp<TextStyle> }) {
  const colors = useColors();
  const [flash] = useState(() => new Animated.Value(0));
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState<1 | -1 | 0>(0);

  // Derive the tick direction during render (React's recommended pattern for "previous value").
  if (value !== previous) {
    setPrevious(value);
    setDirection(value > previous ? 1 : -1);
  }

  useEffect(() => {
    if (direction === 0) return;
    flash.setValue(1);
    const animation = Animated.timing(flash, { toValue: 0, duration: 700, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [value, direction, flash]);

  const color = useMemo(
    () =>
      flash.interpolate({
        inputRange: [0, 1],
        outputRange: [colors.text, direction >= 0 ? colors.up : colors.down],
      }),
    [flash, direction, colors],
  );

  return (
    <Animated.Text style={[typography.numeric, { color }, style]} accessibilityLiveRegion="polite">
      {formatPrice(value)}
    </Animated.Text>
  );
}
