import { StyleSheet, Text, View } from 'react-native';
import { radius } from './theme';

const PALETTE = ['#6C8CFF', '#F59E0B', '#10B981', '#EC4899', '#8B5CF6', '#06B6D4', '#F97316', '#84CC16'];

function hue(symbol: string) {
  let h = 0;
  for (let i = 0; i < symbol.length; i++) h = (h * 31 + symbol.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length]!;
}

/** Logo placeholder: we have no licensed logos, so a stable coloured monogram. */
export function SymbolAvatar({ symbol, size = 40 }: { symbol: string; size?: number }) {
  const color = hue(symbol);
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
