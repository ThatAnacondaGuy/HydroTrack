import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { SetupHeader, SetupTitle, Stepper } from '@/components/setup/parts';
import { AppText, Button, Card, Icon, Screen } from '@/components/ui';
import type { WaterSource } from '@/lib/app-types';
import { fmt } from '@/lib/derive';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

const SOURCES: { id: WaterSource; label: string }[] = [
  { id: 'municipal', label: 'Municipal supply' },
  { id: 'borewell', label: 'Borewell' },
  { id: 'tanker', label: 'Tanker' },
  { id: 'society', label: 'Society tank' },
];

export default function SetupHomeScreen() {
  const { settings, updateSettings } = useApp();
  const h = settings.household;
  const [people, setPeople] = useState(h.people);
  const [sources, setSources] = useState<WaterSource[]>(h.sources);
  const [rate, setRate] = useState(h.ratePerKl === null ? '' : String(h.ratePerKl));

  const toggle = (id: WaterSource) => setSources((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const next = () => {
    const r = parseFloat(rate.replace(',', '.'));
    updateSettings({ household: { ...h, people, sources, ratePerKl: Number.isFinite(r) && r > 0 ? r : null } });
    router.push('/setup/hub');
  };

  return (
    <Screen
      header={<SetupHeader step={1} note="about 5 minutes in all" noBack />}
      footer={<Button label="Next: connect the valve box" iconRight="arrowRight" onPress={next} />}
    >
      <SetupTitle title="Your home" line="This sets a fair daily water budget. You can change all of it later." />

      <Card gap={12}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h2">People at home</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              Children count too
            </AppText>
          </View>
          <Stepper value={people} min={1} max={20} onChange={setPeople} label="People at home" />
        </View>
        <View style={{ height: 1, backgroundColor: colors.hairline }} />
        <AppText variant="small" color={colors.inkBody}>
          {'Daily budget '}
          <AppText variant="smallStrong" color={colors.ocean} style={{ fontFamily: fonts.mono600 }}>{`${fmt(people * 135)} L`}</AppText>
          {' · 135 L a person, the CPHEEO norm for cities'}
        </AppText>
      </Card>

      <Card gap={10}>
        <AppText variant="h2">Where does your water come from?</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SOURCES.map((s) => {
            const on = sources.includes(s.id);
            return (
              <Pressable
                key={s.id}
                onPress={() => toggle(s.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={s.label}
                style={{
                  height: 44,
                  paddingHorizontal: 14,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: on ? colors.sky : colors.fieldBorder,
                  backgroundColor: on ? colors.tint : colors.card,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {on ? <Icon name="check" size={14} color={colors.tintInk} strokeWidth={2.5} /> : null}
                <AppText variant="body" color={on ? colors.tintInk : colors.ink} style={{ fontFamily: fonts.body500 }}>
                  {s.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <AppText variant="caption" color={colors.inkMuted}>
          {sources.includes('municipal') ? 'We’ll tell you when the municipal supply starts.' : 'Pick all that apply.'}
        </AppText>
      </Card>

      <Card gap={8}>
        <AppText variant="h2">
          {'Water rate '}
          <AppText variant="body" color={colors.inkMuted}>
            (optional)
          </AppText>
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: 12, backgroundColor: colors.card }}>
          <AppText variant="body" color={colors.inkMuted}>
            ₹
          </AppText>
          <TextInput
            value={rate}
            onChangeText={setRate}
            keyboardType="decimal-pad"
            accessibilityLabel="Water rate in rupees per 1,000 litres"
            placeholder="50"
            placeholderTextColor={colors.placeholder}
            style={{ flex: 1, height: 44, fontFamily: fonts.mono600, fontSize: 16, color: colors.ink }}
          />
          <AppText variant="small" color={colors.inkMuted}>
            per 1,000 L
          </AppText>
        </View>
        <AppText variant="caption" color={colors.inkMuted}>
          From your water bill. Used for the monthly bill estimate.
        </AppText>
      </Card>
    </Screen>
  );
}
