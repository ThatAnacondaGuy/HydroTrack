import { View } from 'react-native';

import { colors } from '@/theme';

import { AppText } from './AppText';

/** The setup progress bars and "Step 2 of 4". */
export function StepProgress({ step, total = 4, note }: { step: number; total?: number; note?: string }) {
  return (
    <View style={{ flex: 1, gap: 8 }} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: total, now: step }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? colors.ocean : colors.fieldBorder }} />
        ))}
      </View>
      <AppText variant="caption" color={colors.inkMuted}>
        {`Step ${step} of ${total}${note ? ` · ${note}` : ''}`}
      </AppText>
    </View>
  );
}
