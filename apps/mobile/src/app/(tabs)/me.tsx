import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, TextInput, View } from 'react-native';

import { AppText, Button, Card, DemoBadge, Dot, Icon, ListRow, Notice, Screen, SectionTitle, SwitchRow } from '@/components/ui';
import type { AlertPrefs } from '@/lib/app-types';
import { fmt } from '@/lib/derive';
import type { DemoScenario } from '@/lib/hub/demo';
import { askForNotifications, notificationsAllowed, notify } from '@/lib/notify';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

const fieldStyle = {
  height: 44,
  borderWidth: 1,
  borderColor: colors.fieldBorder,
  borderRadius: 10,
  paddingHorizontal: 12,
  fontFamily: fonts.body500,
  fontSize: 15,
  color: colors.ink,
  backgroundColor: colors.card,
} as const;

function HomeEditor({ onDone }: { onDone: () => void }) {
  const { settings, updateSettings, setHubSettings } = useApp();
  const h = settings.household;
  const [name, setName] = useState(h.homeName);
  const [people, setPeople] = useState(h.people);
  const [rate, setRate] = useState(h.ratePerKl === null ? '' : String(h.ratePerKl));
  const save = () => {
    const r = parseFloat(rate.replace(',', '.'));
    updateSettings({ household: { ...h, homeName: name.trim() || 'My home', people, ratePerKl: Number.isFinite(r) && r > 0 ? r : null } });
    void setHubSettings({ budget: people * 135 });
    onDone();
  };
  return (
    <View style={{ padding: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: colors.hairline }}>
      <TextInput value={name} onChangeText={setName} accessibilityLabel="Home name" placeholder="My home" placeholderTextColor={colors.placeholder} style={fieldStyle} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <AppText variant="body" style={{ flex: 1 }}>
          People at home
        </AppText>
        <Pressable onPress={() => setPeople((p) => Math.max(1, p - 1))} accessibilityRole="button" accessibilityLabel="One fewer person" style={stepper}>
          <Icon name="minus" size={18} strokeWidth={2} />
        </Pressable>
        <AppText variant="mono" style={{ minWidth: 32, textAlign: 'center', fontSize: 18 }} accessibilityLiveRegion="polite">
          {String(people)}
        </AppText>
        <Pressable onPress={() => setPeople((p) => Math.min(20, p + 1))} accessibilityRole="button" accessibilityLabel="One more person" style={stepper}>
          <Icon name="plus" size={18} strokeWidth={2} />
        </Pressable>
      </View>
      <AppText variant="caption" color={colors.inkMuted}>{`Daily budget ${fmt(people * 135)} L · 135 L a person`}</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <AppText variant="body">₹</AppText>
        <TextInput
          value={rate}
          onChangeText={setRate}
          keyboardType="decimal-pad"
          accessibilityLabel="Water rate in rupees per 1,000 litres"
          placeholder="Rate"
          placeholderTextColor={colors.placeholder}
          style={[fieldStyle, { flex: 1, fontFamily: fonts.mono600 }]}
        />
        <AppText variant="small" color={colors.inkMuted}>
          per 1,000 L
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button flex size="sm" variant="secondary" label="Cancel" onPress={onDone} />
        <Button flex size="sm" label="Save" onPress={save} />
      </View>
    </View>
  );
}

const stepper = { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.fieldBorder, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' } as const;

const DEMO_ACTIONS: { id: DemoScenario; label: string }[] = [
  { id: 'tapLeftRunning', label: 'Leave a tap running' },
  { id: 'waterWhileAway', label: 'Water while away' },
  { id: 'nightLeak', label: 'Night leak' },
];

export default function MeScreen() {
  const { settings, updateSettings, isDemo, hub, status, testConnection, setConnection, runDemo, resetApp } = useApp();
  const [editing, setEditing] = useState(false);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tested, setTested] = useState(false);
  const [address, setAddress] = useState(settings.connection.baseUrl);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void notificationsAllowed().then((ok) => {
      if (alive) setAllowed(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const h = settings.household;
  const setAlert = (key: keyof AlertPrefs) => (v: boolean) => updateSettings({ alerts: { ...settings.alerts, [key]: v } });

  const connect = async () => {
    setConnecting(true);
    setConnectError(null);
    try {
      await testConnection(address);
      setConnection({ mode: 'hub', baseUrl: address.trim() });
    } catch (e) {
      setConnectError(e instanceof Error ? e.message : String(e));
    }
    setConnecting(false);
  };

  const confirmReset = () => {
    const go = () => void resetApp();
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Forget this home and set up again?')) go();
      return;
    }
    Alert.alert('Set up again?', 'This forgets your home, taps and alerts on this phone. The valve box keeps working.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Set up again', style: 'destructive', onPress: go },
    ]);
  };

  const boxStatus = isDemo ? 'Demo valve box' : status === 'online' ? 'Online · works without internet' : status === 'offline' ? 'Not reachable' : 'Connecting…';
  const boxDot = isDemo ? colors.purple : status === 'online' ? colors.green : colors.amber;

  return (
    <Screen inTabs>
      <AppText variant="h1">Me</AppText>
      <DemoBadge />

      <SectionTitle>Your home</SectionTitle>
      <Card padding={0}>
        {editing ? (
          <HomeEditor onDone={() => setEditing(false)} />
        ) : (
          <ListRow
            title={h.homeName}
            subtitle={`${h.people} people · ${fmt(h.people * 135)} L a day · ${h.ratePerKl === null ? 'no rate set' : `₹${h.ratePerKl} per 1,000 L`}`}
            onPress={() => setEditing(true)}
            accessibilityLabel={`${h.homeName}. Edit people and water rate`}
            minHeight={56}
          />
        )}
        <ListRow
          title={`Valve box ${hub?.lights.address || ''}`.trim()}
          left={<Dot color={boxDot} />}
          subtitle={boxStatus}
          onPress={() => router.push('/valve')}
          minHeight={56}
        />
        <ListRow title="Tap lights" subtitle={`${settings.taps.length} named`} onPress={() => router.push('/taps')} minHeight={56} last />
      </Card>

      <SectionTitle>Alerts on this phone</SectionTitle>
      <Card padding={0}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.hairline }}>
          <AppText variant="title" style={{ flex: 1 }}>
            Burst, left running, away
          </AppText>
          <Icon name="lock" size={14} color={colors.inkMuted} strokeWidth={2} />
          <AppText variant="captionStrong" color={colors.inkMuted}>
            Always on
          </AppText>
        </View>
        <SwitchRow title="Leaks and drips" value={settings.alerts.drips} onValueChange={setAlert('drips')} />
        <SwitchRow title="Water supply started" caption="Needs the pressure sensor (planned)" value={settings.alerts.supply} onValueChange={setAlert('supply')} />
        <SwitchRow title="75% of the daily budget" value={settings.alerts.budget} onValueChange={setAlert('budget')} />
        <SwitchRow title="Water quality (TDS)" value={settings.alerts.quality} onValueChange={setAlert('quality')} last />
      </Card>
      {Platform.OS === 'web' ? (
        <AppText variant="caption" color={colors.inkMuted}>
          Phone notifications work in the Android and iPhone app.
        </AppText>
      ) : allowed === false ? (
        <Button variant="secondary" size="md" icon="bell" label="Turn on phone notifications" onPress={() => void askForNotifications().then(setAllowed)} />
      ) : allowed ? (
        <Button
          variant="ghost"
          size="sm"
          label={tested ? 'Test sent' : 'Send a test notification'}
          onPress={() => {
            void notify('HydroTrack test', 'Notifications work on this phone.', 'quiet');
            setTested(true);
          }}
        />
      ) : null}

      <Card gap={10}>
        <AppText variant="h2">How alerts reach you</AppText>
        {[
          ['Urgent · sound and vibration', 'Burst pipe, tap left running, water while away'],
          ['Important · vibration only', 'Night leaks, drips, the daily budget, water quality'],
          ['Quiet · no sound', 'Water supply started'],
        ].map(([t, d]) => (
          <View key={t} style={{ gap: 1 }}>
            <AppText variant="smallStrong">{t}</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {d}
            </AppText>
          </View>
        ))}
        <AppText variant="caption" color={colors.inkBody}>
          Alerts reach you while the app is running. Alerts to a closed app need the HydroTrack service (planned).
        </AppText>
      </Card>

      <SectionTitle>Sharing</SectionTitle>
      <Card padding={0}>
        <SwitchRow
          title="Society leaderboard"
          caption={settings.sharing.leaderboard ? `Shown as ${settings.sharing.nickname || 'Your home'}, litres a person only` : 'Off: your home is hidden'}
          value={settings.sharing.leaderboard}
          onValueChange={(v) => updateSettings({ sharing: { ...settings.sharing, leaderboard: v } })}
        />
        {settings.sharing.leaderboard ? (
          <View style={{ paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.hairline }}>
            <TextInput
              value={settings.sharing.nickname}
              onChangeText={(nickname) => updateSettings({ sharing: { ...settings.sharing, nickname } })}
              accessibilityLabel="Nickname on the leaderboard"
              placeholder="Nickname"
              placeholderTextColor={colors.placeholder}
              maxLength={20}
              style={fieldStyle}
            />
          </View>
        ) : null}
        <SwitchRow title="Sync to the HydroTrack dashboard" caption="Coming with the HydroTrack service" value={false} onValueChange={() => undefined} disabled last />
      </Card>

      <SectionTitle>Connection</SectionTitle>
      <Card gap={10}>
        {isDemo ? (
          <>
            <AppText variant="body" color={colors.inkBody}>
              Using sample data. To use your valve box, type its address and connect while your phone is on the home Wi-Fi.
            </AppText>
            <TextInput
              value={address}
              onChangeText={setAddress}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              accessibilityLabel="Valve box address"
              placeholder="hydrotrack.local"
              placeholderTextColor={colors.placeholder}
              style={fieldStyle}
            />
            <Button size="md" label="Connect my valve box" loading={connecting} onPress={() => void connect()} />
            {connectError ? (
              <Notice tone="danger" title="Couldn’t connect">
                {`${connectError} If hydrotrack.local doesn’t work, type the IP address the box prints on its Serial Monitor.`}
              </Notice>
            ) : null}
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Dot color={boxDot} />
              <AppText variant="body" style={{ flex: 1 }}>{`${settings.connection.baseUrl} · ${status}`}</AppText>
            </View>
            <Button size="md" variant="secondary" label="Use demo mode instead" onPress={() => setConnection({ mode: 'demo', baseUrl: settings.connection.baseUrl })} />
          </>
        )}
      </Card>

      {isDemo ? (
        <>
          <SectionTitle>Demo tools</SectionTitle>
          <Card gap={10}>
            <AppText variant="small" color={colors.inkBody}>
              Each one plays out on the pretend valve box, so you see the real alerts, countdowns and notifications.
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {DEMO_ACTIONS.map((a) => (
                <Button key={a.id} size="sm" variant="secondary" label={a.label} onPress={() => void runDemo(a.id)} />
              ))}
              <Button
                size="sm"
                variant="secondary"
                label={hub?.running ? 'Stop the water' : 'Start the water'}
                onPress={() => void runDemo(hub?.running ? 'stopWater' : 'startWater')}
              />
              <Button size="sm" variant="ghost" icon="refresh" label="Reset the demo" onPress={() => void runDemo('reset')} />
            </View>
          </Card>
        </>
      ) : null}

      <Button variant="secondary" size="md" label="Set up again" onPress={confirmReset} style={{ marginTop: 8, borderColor: colors.redBorder }} />
      <AppText variant="caption" color={colors.inkMuted} align="center">
        HydroTrack · app version 1.0
      </AppText>
    </Screen>
  );
}
