import { StyleSheet, Text, View } from 'react-native';
import { symbolColor } from '@trading-app/core';
import { radius } from './theme';

/** Logo placeholder: we have no licensed logos, so a stable coloured monogram. */
export function SymbolAvatar({ symbol, size = 40 }: { symbol: string; size?: number }) {
  const color = symbolColor(symbol);
  return (
    <View
      style={[styles.avatar, { width: size, height: size, backgroundColor: `${color}26` }]}
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.text, { color, fontSize: size * 0.32 }]}>{symbol.slice(0, 4)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '700' },
});
