import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { colors } from '@/theme';

export interface Bar {
  label: string;
  litres: number;
  color: string;
  strong?: boolean;
}

const H = 112;

/** Rounded bars with labels, an optional dashed budget line, all in plain Views. */
export function BarChart({ bars, max, budget }: { bars: Bar[]; max: number; budget?: { litres: number; label: string } }) {
  const scale = (l: number) => (Math.max(0, l) / Math.max(1, max)) * (H - 8);
  const gap = bars.length > 8 ? 4 : 10;
  const lineY = budget ? scale(budget.litres) : 0;
  return (
    <View>
      <View style={{ height: H }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', gap }}>
          {bars.map((b) => (
            <View
              key={b.label}
              accessible
              accessibilityLabel={`${b.label}: ${Math.round(b.litres)} litres`}
              style={{
                flex: 1,
                height: Math.max(4, scale(b.litres)),
                borderTopLeftRadius: 6,
                borderTopRightRadius: 6,
                borderBottomLeftRadius: 3,
                borderBottomRightRadius: 3,
                backgroundColor: b.litres > 0 ? b.color : colors.track,
              }}
            />
          ))}
        </View>
        {budget ? (
          <>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: lineY, flexDirection: 'row', gap: 4, overflow: 'hidden' }}>
              {Array.from({ length: 70 }, (_, i) => (
                <View key={i} style={{ width: 6, height: 2, backgroundColor: colors.inkMuted }} />
              ))}
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: lineY + 3, backgroundColor: colors.card, paddingHorizontal: 4 }}>
              <AppText variant="tiny" color={colors.inkBody}>
                {budget.label}
              </AppText>
            </View>
          </>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap, marginTop: 6 }}>
        {bars.map((b) => (
          <AppText key={b.label} variant={b.strong ? 'tinyStrong' : 'tiny'} color={b.strong ? colors.ocean : colors.inkMuted} align="center" style={{ flex: 1 }} numberOfLines={1}>
            {b.label}
          </AppText>
        ))}
      </View>
    </View>
  );
}

export function Legend() {
  const items: [string, string][] = [
    ['Under 75%', '#15803D'],
    ['75–100%', colors.amber],
    ['Over budget', colors.redDeep],
  ];
  return (
    <View style={{ flexDirection: 'row', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
      {items.map(([label, c]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: c }} />
          <AppText variant="tiny" color={colors.inkMuted}>
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export const BAR_COLOUR = { green: '#15803D', amber: colors.amber, red: colors.redDeep } as const;
