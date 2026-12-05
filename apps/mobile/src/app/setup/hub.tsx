import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { BoxRing, SetupHeader, SetupTitle } from '@/components/setup/parts';
import { AppText, Button, Card, Notice, Screen } from '@/components/ui';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

type Phase = 'idle' | 'connecting' | 'connected' | 'demo' | 'failed';

export default function SetupHubScreen() {
  const { settings, testConnection, setConnection } = useApp();
  const [address, setAddress] = useState(settings.connection.baseUrl || 'hydrotrack.local');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [boxId, setBoxId] = useState('');

  const connect = async () => {
    setPhase('connecting');
    try {
      const st = await testConnection(address);
      setBoxId(st.lights.address);
      setConnection({ mode: 'hub', baseUrl: address.trim() });
      setPhase('connected');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setPhase('failed');
    }
  };

  const useDemo = () => {
    setConnection({ mode: 'demo', baseUrl: address.trim() || 'hydrotrack.local' });
    setPhase('demo');
  };

  const status =
    phase === 'connected'
      ? { title: `Connected · valve box ${boxId}`, caption: 'The ring now glows dim white' }
      : phase === 'demo'
        ? { title: 'Using sample data', caption: 'Connect your valve box later in Me' }
        : phase === 'connecting'
          ? { title: 'Looking for the valve box…', caption: 'This takes a few seconds' }
          : { title: 'Waiting for the valve box', caption: 'Ring spinning cyan · ready to connect' };

  return (
    <Screen
      header={<SetupHeader step={2} />}
      footer={
        <Button
          label="Next: name your taps"
          iconRight="arrowRight"
          disabled={phase !== 'connected' && phase !== 'demo'}
          onPress={() => router.push('/setup/taps')}
        />
      }
    >
      <SetupTitle title="Connect the valve box" line="Plug it in near the main pipe. When its ring spins cyan, it’s ready." />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }} accessibilityLiveRegion="polite">
        <BoxRing connected={phase === 'connected'} />
        <View style={{ flex: 1, gap: 3 }}>
          <AppText variant="title" style={{ fontSize: 16 }}>
            {status.title}
          </AppText>
          <AppText variant="small" color={colors.inkMuted}>
            {status.caption}
          </AppText>
        </View>
      </Card>

      <Card gap={8}>
        <AppText variant="h2">Valve box address</AppText>
        <TextInput
          value={address}
          onChangeText={(v) => {
            setAddress(v);
            if (phase === 'failed') setPhase('idle');
          }}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          accessibilityLabel="Valve box address"
          placeholder="hydrotrack.local"
          placeholderTextColor={colors.placeholder}
          style={{ height: 48, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: 12, paddingHorizontal: 12, fontFamily: fonts.body500, fontSize: 15, color: colors.ink, backgroundColor: colors.card }}
        />
        <AppText variant="caption" color={colors.inkMuted}>
          Your phone must be on the same Wi-Fi as the box.
        </AppText>
        <Button size="md" label={phase === 'connected' ? 'Connected' : 'Connect'} loading={phase === 'connecting'} disabled={phase === 'connected'} onPress={() => void connect()} />
      </Card>

      {phase === 'failed' ? (
        <Notice tone="danger" title="Couldn’t reach the valve box">
          {`${error} If hydrotrack.local doesn’t work, type the IP address the box prints on its Serial Monitor.`}
        </Notice>
      ) : null}

      <Notice>
        The box joins your Wi-Fi using the name and password in its secrets.h file (see its README). Setting Wi-Fi from the app is planned.
      </Notice>

      <Button variant="ghost" size="md" label="Try the app with sample data" onPress={useDemo} />
    </Screen>
  );
}
