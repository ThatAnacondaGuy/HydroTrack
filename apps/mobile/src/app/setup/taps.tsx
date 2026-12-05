import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { SetupHeader, SetupTitle } from '@/components/setup/parts';
import { AppText, Button, Card, Notice, Screen } from '@/components/ui';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

const MAX_TAPS = 12;

export default function SetupTapsScreen() {
  const { settings, updateSettings } = useApp();
  const [names, setNames] = useState<string[]>(settings.taps.map((t) => t.name));

  const next = () => {
    updateSettings({ taps: names.map((n, i) => ({ num: i + 1, name: n.trim() || `Tap ${i + 1}` })) });
    router.push('/setup/pair');
  };
  const last = names[names.length - 1] ?? '';

  return (
    <Screen header={<SetupHeader step={3} />} footer={<Button label="Next: pair the lights" iconRight="arrowRight" onPress={next} />}>
      <SetupTitle title="Name your taps" line="Each tap light has a number on its sticker. Say where each one is, so alerts can say “Tap 3 · Kitchen”." />

      <Card padding={0}>
        {names.map((n, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.hairline }}>
            <View style={{ width: 56, height: 30, borderRadius: 8, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="mono" color={colors.tintInk} style={{ fontSize: 13 }}>{`Tap ${i + 1}`}</AppText>
            </View>
            <TextInput
              value={n}
              onChangeText={(v) => setNames((all) => all.map((x, j) => (j === i ? v : x)))}
              placeholder="Where is it?"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel={`Tap ${i + 1} name`}
              style={{ flex: 1, height: 44, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: 10, paddingHorizontal: 12, fontFamily: fonts.body500, fontSize: 15, color: colors.ink }}
            />
          </View>
        ))}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, padding: 4 }}>
          {names.length < MAX_TAPS ? <Button variant="ghost" size="sm" icon="plus" label="Add a tap" onPress={() => setNames((a) => [...a, ''])} /> : null}
          {names.length > 1 && !last.trim() ? (
            <Button variant="ghost" size="sm" icon="minus" label={`Remove tap ${names.length}`} onPress={() => setNames((a) => a.slice(0, -1))} />
          ) : null}
        </View>
      </Card>

      <Notice>Toilets and the washing machine don’t need a tap light. The valve box counts their water at the main pipe.</Notice>
    </Screen>
  );
}
