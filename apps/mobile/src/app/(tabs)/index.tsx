import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { RunningAlert } from '@/components/home/RunningAlert';
import { Tank } from '@/components/home/Tank';
import { AppText, Button, Card, ConnectionBanner, DemoBadge, Icon, ListRow, Notice, Screen } from '@/components/ui';
import { DEMO_SAVED_MONTH, DEMO_WEEK_CHANGE_PCT } from '@/lib/demo-data';
import { billRupees, dropsToday, fmt, formatTime, lastSevenDays, streakUnderBudget, tdsVerdict } from '@/lib/derive';
import type { ValveState } from '@/lib/hub/types';
import { useApp } from '@/lib/store';
import { colors } from '@/theme';

const TDS_INK = { green: colors.greenText, amber: colors.amberText, red: colors.redText } as const;

const VALVE_WORDS: Record<ValveState, string> = {
  open: 'water on',
  closing: 'valve moving',
  opening: 'valve moving',
  closed: 'water off',
  fault: 'valve stuck',
};

function PulseDot() {
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduce) o.set(withRepeat(withTiming(0.35, { duration: 800 }), -1, true));
  }, [reduce, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.aqua }, style]} />;
}

export default function HomeScreen() {
  const { hub, settings, isDemo, alertLog, setHubSettings } = useApp();
  const unresolved = alertLog.filter((e) => e.resolvedAt === null).length;
  const supply = isDemo ? alertLog.find((e) => e.kind === 'supply' && e.resolvedAt === null) : undefined;

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="h1">Home</AppText>
        <AppText variant="small" color={colors.inkMuted}>
          {`${settings.household.people} people · ${settings.taps.length} taps · ${hub ? VALVE_WORDS[hub.valve] : 'connecting'}`}
        </AppText>
      </View>
      <Pressable
        onPress={() => router.push('/alerts')}
        accessibilityRole="button"
        accessibilityLabel={unresolved ? `Alerts, ${unresolved} new` : 'Alerts'}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: pressed ? colors.tintSoft : colors.card,
          alignItems: 'center',
          justifyContent: 'center',
        })}
      >
        <Icon name="bell" size={22} />
        {unresolved ? (
          <View
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              minWidth: 16,
              height: 16,
              paddingHorizontal: 4,
              borderRadius: 8,
              backgroundColor: colors.red,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText variant="tinyStrong" color="#FFFFFF" style={{ fontSize: 10, lineHeight: 12 }}>
              {String(unresolved)}
            </AppText>
          </View>
        ) : null}
      </Pressable>
    </View>
  );

  if (!hub) {
    return (
      <Screen inTabs>
        {header}
        <DemoBadge />
        <ConnectionBanner />
        <Card style={{ alignItems: 'center', paddingVertical: 40 }} gap={12}>
          <ActivityIndicator color={colors.ocean} />
          <AppText variant="body" color={colors.inkMuted}>
            Connecting to the valve box…
          </AppText>
        </Card>
      </Screen>
    );
  }

  const week = lastSevenDays(hub);
  const weekTotal = week.reduce((s, d) => s + d.litres, 0);
  const streak = streakUnderBudget(hub.history, hub.budget);
  const tds = tdsVerdict(hub.tds);
  const rate = settings.household.ratePerKl;
  const closed = hub.valve === 'closed' || hub.valve === 'fault';

  return (
    <Screen inTabs>
      {header}
      <DemoBadge />
      <ConnectionBanner />

      {hub.alert ? <RunningAlert /> : null}
      {hub.night ? (
        <Pressable onPress={() => router.push('/alerts')} accessibilityRole="button" accessibilityLabel={`Possible leak at night. ${hub.night}`}>
          <Notice tone="warning" icon="moon" title="Possible leak at night">
            {hub.night}
          </Notice>
        </Pressable>
      ) : null}
      {!hub.alert && !hub.night && supply ? (
        <Pressable
          onPress={() => router.push('/alerts')}
          accessibilityRole="button"
          accessibilityLabel={`Water supply started at ${formatTime(supply.at)}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.tint }}
        >
          <Icon name="supply" size={20} color={colors.ocean} />
          <AppText variant="small" color={colors.tintInk} style={{ flex: 1 }}>
            <AppText variant="smallStrong" color={colors.tintInk}>
              Water supply started
            </AppText>
            {` at ${formatTime(supply.at)}`}
          </AppText>
          <Icon name="chevronRight" size={16} color={colors.ocean} strokeWidth={2} />
        </Pressable>
      ) : null}

      <Tank used={hub.today} budget={hub.budget} running={hub.running} />

      <Card padding={0}>
        <Pressable
          onPress={() => router.push('/taps')}
          accessibilityRole="button"
          accessibilityLabel={hub.running ? `Water running, ${hub.flow.toFixed(1)} litres a minute` : 'No water running'}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
            backgroundColor: pressed ? colors.tintSoft : 'transparent',
          })}
        >
          {hub.running ? <PulseDot /> : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#94A3B8' }} />}
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="bodyStrong">{hub.running ? `Water running${isDemo ? ' at Tap 3 · Kitchen' : ''}` : 'No water running'}</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {hub.running ? `${hub.flow.toFixed(1)} L/min${isDemo ? ' · running for 4 min' : ''}` : 'Every tap is off'}
            </AppText>
          </View>
          <Icon name="chevronRight" size={16} color={colors.inkMuted} strokeWidth={2} />
        </Pressable>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button flex label={closed ? 'Open water' : 'Close water'} icon="valve" onPress={() => router.push('/valve')} />
        <Button
          flex
          variant={hub.away ? 'away' : 'secondary'}
          selected={hub.away}
          icon="shieldCheck"
          label={hub.away ? 'Away mode on' : 'Away mode'}
          accessibilityHint="Closes the water if any runs while everyone is out"
          onPress={() => void setHubSettings({ away: !hub.away })}
        />
      </View>

      <Card padding={0}>
        <ListRow
          title="This week"
          hint={isDemo ? `${-DEMO_WEEK_CHANGE_PCT}% less than last` : undefined}
          hintColor={colors.greenText}
          value={`${fmt(weekTotal)} L`}
          href="/insights"
        />
        <ListRow
          title="Saved this month"
          hint={isDemo ? `${fmt(DEMO_SAVED_MONTH.litres)} L` : 'after your first month'}
          value={isDemo ? `₹${fmt(billRupees(DEMO_SAVED_MONTH.litres, rate ?? 50))}` : undefined}
          href="/insights"
        />
        <ListRow
          title="Water quality"
          hint={`${tds.label}${hub.temp !== null ? ` · ${Math.round(hub.temp)} °C` : ''}`}
          hintColor={TDS_INK[tds.state]}
          value={`${fmt(hub.tds)} ppm`}
          href="/valve"
          last
        />
      </Card>

      <Pressable
        onPress={() => router.push('/rewards')}
        accessibilityRole="button"
        accessibilityLabel={streak ? `${streak}-day streak under budget, ${dropsToday(streak)} Drops today` : 'Rewards'}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.greenBg }}
      >
        <Icon name="flame" size={20} color={colors.greenText} />
        <AppText variant="body" color={colors.greenInk} style={{ flex: 1 }}>
          {streak ? (
            <>
              <AppText variant="bodyStrong" color={colors.greenInk}>{`${streak}-day streak`}</AppText>
              {' under budget'}
            </>
          ) : (
            'Stay under budget today to start a streak'
          )}
        </AppText>
        <AppText variant="mono" color={colors.greenInk} style={{ fontSize: 13 }}>
          {`+${dropsToday(streak)} Drops`}
        </AppText>
      </Pressable>
    </Screen>
  );
}
